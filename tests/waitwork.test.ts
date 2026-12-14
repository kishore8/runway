// While you wait: getting ready for what is coming, team chat, and calling your numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const T0 = 1_900_000_000_000;
function hqState() {
  let st: any = null;
  for (const seed of [21, 22, 23, 24]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 30, onStep: (s: any) => { if (!st && s.phase === 'hq' && (s.ppl || []).length >= 2 && s.mi >= 8) st = JSON.parse(JSON.stringify(s)); } });
    if (st) break;
  }
  assert.ok(st, 'a running company with a team');
  st.al = { d: 0, b: 0, t: T0 }; // the daily months, as live games have them
  return st;
}
const act = (s: any, a: any) => { const r: any = E.act(s, a, T0 + 1000); return r.state || s; };

test('getting ready: costs now, and the threat can be stopped or met better', () => {
  const s0 = hqState();
  s0.hook = { kind: 'threat', ev: 'outage', at: (s0.mi || 0) + 1, t: 'Coming up: your servers are near their limit (test).' };
  const w: any = E.waitInfo(s0, T0);
  assert.ok(w.prep && w.prep.opts.length === 3, 'two ways to get ready and "wait and see"');
  const none = act(JSON.parse(JSON.stringify(s0)), { type: 'prep', id: 'none' }), s1 = act(s0, { type: 'prep', id: 'servers' });
  assert.equal(s1.prep.k, 'servers');
  assert.ok(s1.cash < none.cash - 1000, `adding servers is paid for now (${none.cash} vs ${s1.cash})`);
  assert.equal((E.waitInfo(s1, T0) as any).prep.mine, 'servers');
  const again = act(s1, { type: 'prep', id: 'oncall' });
  assert.equal(again.prep.k, 'servers', 'one preparation per teaser');
  // when the month comes, a sure-fire preparation stops the trouble
  const s2 = JSON.parse(JSON.stringify(s1)); s2.prep.dodge = 1; s2.mi = s2.hook.at; s2.br = { tension: 30, last: '', streak: 0, at: -1 };
  assert.equal(E._test.beat(s2), 'breather');
  // and if it comes anyway, the risky calls in it are likelier to work
  const s3 = JSON.parse(JSON.stringify(s1)); s3.mi = s3.hook.at;
  const ev = { title: 'Your servers crash during peak hours', text: 'The site is down.', c: [{ l: 'Rebuild overnight', odds: .5, win: { t: 'ok' }, lose: { t: 'no' } }] };
  const base: any = E._test.odds(JSON.parse(JSON.stringify(s0)), ev, 0), prepped: any = E._test.odds(s3, ev, 0);
  assert.ok(prepped.p > base.p + .1, `odds go up (${base.p} -> ${prepped.p})`);
});

test('team chat: real people, one answer each, real results', () => {
  const s0 = hqState(), w: any = E.waitInfo(s0, T0);
  assert.ok(w.chat.length >= 1 && w.chat.length <= 2);
  const c = w.chat[0], s1 = act(s0, { type: 'chat', id: c.id, i: 0 });
  const w1: any = E.waitInfo(s1, T0), c1 = w1.chat.find((x: any) => x.id === c.id);
  assert.equal(c1.ans, 0);
  assert.ok(c1.say.length > 3, 'they reply');
  if (c.pid) assert.ok(s1.ppl.some((p: any) => p.id === c.pid), 'from someone on the team');
  const s2 = act(s1, { type: 'chat', id: c.id, i: 1 });
  assert.equal((E.waitInfo(s2, T0) as any).chat.find((x: any) => x.id === c.id).ans, 0, 'only one answer');
});

test('calling your numbers settles when the month closes', () => {
  const s0 = hqState(), s1 = act(s0, { type: 'call', i: 2 });
  assert.equal(s1.calls.pick, 2);
  assert.equal(s1.calls.at, (s0.mi || 0) + 1);
  const s2 = JSON.parse(JSON.stringify(s1)); s2.mi = s2.calls.at; s2.users = s2.users * 1.08; s2.calls.m = 'users'; s2.calls.base = s1.users;
  const s3: any = E._test.closeMonthCall(s2);
  assert.ok(s3.calls.res, 'settled');
  assert.equal(s3.calls.res.act, 2, 'an 8% rise is "up"');
  assert.equal(s3.calls.res.ok, true);
  assert.equal(s3.callStreak, 1);
});

test('quick games: the first round of each game in a window counts, later ones only set a best', () => {
  const s0 = hqState(), u0 = s0.users;
  const s1 = act(s0, { type: 'arcade', t: 'bugs', p: 90, pts: 400 });
  assert.ok(s1.users > u0, 'a good first round brings customers');
  assert.equal(s1.arc.best.bugs, 400);
  const u1 = s1.users, s2 = act(s1, { type: 'arcade', t: 'bugs', p: 100, pts: 900 });
  assert.ok(Math.abs(s2.users - u1) <= Math.max(2, u1 * .002), 'a second round pays nothing');
  assert.equal(s2.arc.best.bugs, 900, 'but a new best is kept');
  assert.ok((E.waitInfo(s2, T0) as any).arc.paid.bugs);
  const s3 = act(s2, { type: 'arcade', t: 'deals', p: 10, pts: 0 });
  assert.ok(s3.morale <= s2.morale, 'random tapping does not pay');
  const s4 = act(s3, { type: 'arcade', t: 'nope', p: 100, pts: 5000 });
  assert.ok(!s4.arc.best.nope);
});
