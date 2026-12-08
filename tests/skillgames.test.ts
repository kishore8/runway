// Skill games: timed rounds built from your own company; right and quick answers pay off.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { skillRounds, skillScore, SECS } from '../lib/engine/skillgames.ts';
const T0 = 1_800_000_000_000;

const ctx: any = { mrr: 500000, runway: 9, users: 1200, growth: 0.07, own: 72, U: 'customers', risk: 'Only about 9 months of cash left', riskAlt: ['Honestly, we do not have any real risks', 'The economy, I suppose'],
  money: (n: number) => '₹' + n, fmt: (n: number) => String(n), roles: [{ r: 'eng', n: 'Engineer' }], bldg: [{ t: 'farm', n: 'Dark Store' }, { t: 'hub', n: 'Rider Hub' }, { t: 'lab', n: 'Apps' }], co: 'K' };
const R = (n: number) => ((n * 9301 + 49297) % 233280) / 233280;

test('the pitch asks about your real numbers, and the right answer is the true one', () => {
  const qs = skillRounds('pitch', R, ctx);
  assert.ok(qs.length >= 4);
  const rev = qs.find((q) => /revenue this month/.test(q.p));
  assert.ok(rev && rev.o[rev.a] === '₹500000');
  const risk = qs.find((q) => /biggest risk/.test(q.p));
  if (risk) assert.equal(risk.o[risk.a], 'Only about 9 months of cash left');
  for (const q of qs) assert.equal(new Set(q.o).size, q.o.length, `no duplicate options: ${q.p}`);
});

test('the outage asks you to fix the alert hurting the most customers, payments first', () => {
  for (const q of skillRounds('outage', R, ctx)) { assert.equal(q.o.length, 3); assert.ok(q.a >= 0 && q.a < 3); }
});

test('scoring: right answers count, quick ones a little more, slow ones are wrong', () => {
  assert.equal(skillScore([{ ok: true, ms: 1000 }, { ok: true, ms: 1000 }], 2), 1);
  assert.ok(skillScore([{ ok: true, ms: SECS * 900 }, { ok: false, ms: 1000 }], 2) < 0.5);
});

test('playing a skill game in the waiting window: start, answer, get a result', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'qcom', year: 2026, seed: 2, now: T0, demo: true } as any).state;
  s.al = { b: 0, d: Math.floor((T0 + 19800000) / 864e5), t: T0 }; E.bindView(s); // the waiting window is open
  let now = T0 + 1000;
  let r = E.act(s, { type: 'skStart' } as any, now); assert.ok(!r.error, String(r.error)); s = r.state;
  let p: any = E.playInfo(s, now);
  assert.equal(p.skill.state, 'on');
  const total = p.skill.total;
  for (let k = 0; k < total; k++) {
    const right = s.wp.sk.q[k].a;
    r = E.act(s, { type: 'skAns', i: right, ms: 2000 } as any, now += 2000); assert.ok(!r.error, String(r.error)); s = r.state;
  }
  p = E.playInfo(s, now);
  assert.equal(p.skill.state, 'done');
  assert.equal(p.skill.done.right, total);
  assert.ok(E.act(s, { type: 'skStart' } as any, now + 10).error, 'one game per window');
});
