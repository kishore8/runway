import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import * as F from '../lib/engine/focus.ts';
import * as P from '../lib/engine/pulse.ts';
import * as U from '../lib/engine/mind/usual.ts';
import { play } from './sim.ts';
const E = E0 as any;
const fine = { runway: 99, thin: false, morale: 70, hype: 60, support: 1, full: 0.5 };

test('what matters most follows the company, and does not flicker', () => {
  assert.equal(F.pick(fine), 'growth');
  assert.equal(F.pick({ ...fine, thin: true }), 'cash');
  assert.equal(F.pick({ ...fine, morale: 25 }), 'team');
  assert.equal(F.pick({ ...fine, support: 0.3 }), 'service');
  assert.equal(F.pick({ ...fine, hype: 8 }), 'name');
  assert.equal(F.pick({ ...fine, full: 0.99 }), 'room');
  // a small change does not move it from what it was
  assert.equal(F.pick({ ...fine, morale: 45, support: 0.6 }, 'team'), 'team');
});

test('the same card has a different right answer for a different company', () => {
  const card = [{ fx: { cashPct: -12, usersPct: 9 } }, { fx: { cashPct: 4, hype: -2 } }, { fx: { morale: 8, cashPct: -3 } }];
  const best = (k: F.Focus) => [0, 1, 2].sort((a, b) => F.judge(k, b, card, 1e7) - F.judge(k, a, card, 1e7))[0];
  assert.equal(best('growth'), 0); assert.equal(best('cash'), 1); assert.equal(best('team'), 2);
  assert.equal(F.judge('name', 0, [{ fx: { cashPct: -5 } }, { fx: { cashPct: -1 } }], 1e7), 0, 'a card that has nothing to do with it counts for nothing');
});

test('form is slow to earn, slow to lose and has a ceiling', () => {
  let f = 0; for (let i = 0; i < 3; i++) f = F.learn(f, 1);
  assert.ok(f > 0.3 && f < 0.6, String(f));
  for (let i = 0; i < 40; i++) f = F.learn(f, 1);
  assert.ok(f <= 1 && F.pace(f) < 2.2 && F.keep(f) > 0.5);
  assert.ok(F.pace(-1) > 0.35, 'a bad run hurts but does not end the company by itself');
});

test('morale and hype settle instead of filling up', () => {
  const w = { people: 60, cafes: 3, gyms: 2, hr: 1, support: 1, school: 0 };
  const rest = P.moraleRest(w);
  assert.ok(rest > 50 && rest < 82);
  assert.ok(P.moraleRest({ ...w, support: 0.2 }) < rest, 'an overloaded support team pulls it down');
  assert.ok(P.moraleRest({ ...w, people: 900 }) < rest, 'so does size');
  let m = 100; for (let i = 0; i < 24; i++) m = P.moraleStep(m, rest, 120);
  assert.ok(Math.abs(m - rest) < 2);
  assert.ok(P.letDown(95, 50) > P.letDown(55, 50), 'hype the product cannot back loses customers');
});

test('the team takes over what you have answered twice, and only that', () => {
  const cs = [{ l: 'Send two people from HQ', fx: { morale: -3 } }, { l: 'Pay a recruiter (₹1.38L)', fx: { cash: -138000 } }];
  let h: any = U.learn(undefined, cs[1], 'Pune is short of people', 20);
  assert.equal(U.answer(h, cs, 22, 1e8), -1, 'once is not a habit');
  h = U.learn(h, cs[1], 'Surat is short of people', 26);
  assert.equal(U.answer(h, [cs[0], { l: 'Pay a recruiter (₹2.4L)', fx: { cash: -240000 } }], 30, 1e8), 1, 'the price may change');
  assert.equal(U.answer(h, cs, 30, 1e6), -1, 'a bill that is large for you comes to you');
  assert.equal(U.answer({ ...h, runs: U.THEIRS }, cs, 30, 1e8), -1, 'every so often it asks again');
  assert.equal(U.learn(undefined, { l: 'Sue them', odds: 0.4 }, 'x', 1), null, 'a gamble is always yours');
  assert.equal(U.shape('Pune is short of people'), U.shape('Navi Mumbai is short of people'));
});

test('in a real game: what matters is named, answers count, routine is handed over, and it can be taken back', () => {
  let handled = 0, named = 0, back = false;
  for (const seed of [61002, 61001]) {
    const r: any = play(seed, 'diligent', E.SECTORS[3].id, E.CITIES[seed % 6], 2026, 'in', undefined, { hold: true, site: 0, hire: 1, maxMi: 60, pick: (_c: any, al: number[]) => al[0] } as any);
    const s = r.state; E.bindView(s);
    if (s.phase !== 'hq') continue;
    const f = E.focusInfo(); assert.ok(f && f.n && f.why); named++;
    handled += (s.inbox || []).filter((m: any) => /^Your team handled this/.test(m.res || m.text || '')).length;
    const t = E.rulesInfo().find((x: any) => x.team);
    if (t) { const q = E.act(s, { type: 'rule', id: t.id }, s.ts + 1000); assert.ok(!q.error); E.bindView(q.state); assert.ok(!E.rulesInfo().some((x: any) => x.id === t.id)); back = true; }
  }
  assert.ok(named > 0); assert.ok(handled > 0, 'the team handled something'); assert.ok(back, 'a habit was taken back');
});
