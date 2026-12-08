// Founder skill model: six areas learned from how decisions turn out; practice for the weakest.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { areaOf, learn, extremes } from '../lib/engine/skills.ts';
import { practiceWeight, featuresOf } from '../lib/engine2/brain/index.ts';
const T0 = 1_800_000_000_000;

test('decisions land in the right area', () => {
  assert.equal(areaOf('hire', 'Hired a engineer'), 'hiring');
  assert.equal(areaOf('term', 'Seed round: take it'), 'fundraising');
  assert.equal(areaOf('levers', 'Raise marketing to ₹50k'), 'sales');
  assert.equal(areaOf('ev', 'The team is burning out: Give everyone a week off'), 'people');
  assert.equal(areaOf('build', 'Built a Dark Store'), 'product');
});

test('good outcomes raise a skill, bad ones lower it, and surprises move it most', () => {
  let s = learn({}, 'cash', 1); assert.ok(s.cash!.v > 50);
  s = learn(s, 'cash', 0); s = learn(s, 'cash', 0); s = learn(s, 'cash', 0);
  assert.ok(s.cash!.v < 50, `${s.cash!.v}`);
  let t: any = {};
  for (let i = 0; i < 4; i++) { t = learn(t, 'sales', 0.1); t = learn(t, 'people', 0.95); }
  const x = extremes(t); assert.equal(x.weak, 'sales'); assert.equal(x.strong, 'people');
});

test('the brain gives the weakest area more practice, but not in a crisis', () => {
  assert.ok(practiceWeight('rival', ['rival', 'media'], featuresOf({ tension: 20 })) > 1);
  assert.equal(practiceWeight('rival', ['rival', 'media'], featuresOf({ tension: 80 })), 1);
  assert.equal(practiceWeight('outage', ['rival', 'media'], featuresOf({ tension: 20 })), 1);
});

test('the next skill game trains the weakest area', () => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 2, now: T0, demo: true } as any).state;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / 864e5), t: T0 };
  s.skl = { hiring: { v: 20, n: 5 }, sales: { v: 70, n: 5 }, cash: { v: 60, n: 5 } };
  E.bindView(s);
  const k: any = E.skillsInfo(); assert.equal(k.weak, 'hiring'); assert.equal(k.game, 'Hiring interview');
  assert.equal((E.playInfo(s, T0 + 1000) as any).skill.kind, 'hire');
});
