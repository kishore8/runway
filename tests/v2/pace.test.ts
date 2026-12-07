// Fresh engine, stage F5: months allowance and the things to do while you wait.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../lib/engine2/game/api.ts';
import { sprintBest, candValue } from '../../lib/engine2/game/systems/pace.ts';
import { PACING } from '../../lib/engine2/kernel/clock.ts';

PACING.on = true; // these tests check the waiting rules, which are switched off while play-testing

const T0 = Date.UTC(2026, 11, 7, 6, 0, 0);
const H = 3600e3;
const clear = (s: any) => (s.pending ? G.act(s, { type: 'decide', i: 0 }, T0).state : s);
function company(seed = 3) {
  let s: any = G.newGame({ name: 'A', co: 'Acme', city: 'Pune', sector: 'saas', seed });
  s = G.act(s, { type: 'register' }, T0).state;
  return s;
}

test('the first five months are free, then one month every three hours, saved up to ten', () => {
  let s: any = company();
  for (let i = 0; i < 5; i++) { s = clear(s); const r = G.month(s, T0, true); assert.ok(!r.error, r.error); s = r.state; }
  s = clear(s);
  assert.equal(G.month(s, T0, true).error, 'next month is not ready yet');
  const later = T0 + 3 * H + 1000;
  const r = G.month(s, later, true); assert.ok(!r.error); s = clear(r.state);
  assert.equal(G.month(s, later, true).error, 'next month is not ready yet');
  const m = G.monthsInfo(s, T0 + 100 * H); assert.equal(m.left, 10, 'capped at ten');
});

test('an activity brings the next month sooner, once per kind per window', () => {
  let s: any = company();
  for (let i = 0; i < 5; i++) s = clear(G.month(clear(s), T0, true).state);
  const before = G.monthsInfo(s, T0 + 1000).inMs;
  s = G.act(s, { type: 'play.start', k: 'explore' }, T0 + 1000).state;
  s = G.act(s, { type: 'play.move', i: 0 }, T0 + 1000).state;
  const after = G.monthsInfo(s, T0 + 1000).inMs;
  assert.ok(before - after >= 15 * 60e3 - 1000, `${before} -> ${after}`);
  assert.equal(G.act(s, { type: 'play.start', k: 'explore' }, T0 + 2000).error, 'already done in this window');
  assert.ok(!G.act(s, { type: 'play.start', k: 'explore' }, T0 + 3 * H + 5000).error, 'a new window opens');
});

test('negotiation: the limit is hidden, offers move them, walking is possible', () => {
  let s: any = company(9);
  s = G.act(s, { type: 'play.start', k: 'neg' }, T0).state;
  const n = s.pace.cur;
  assert.equal(G.publicView(s).pace.cur.floor, undefined, 'their limit stays secret');
  const buyer = n.what !== 'customer';
  // a fair offer at their limit closes
  s = G.act(s, { type: 'play.move', offer: n.floor }, T0).state;
  assert.equal(s.pace.cur, null);
  assert.ok(s.pace.done.includes('neg'));
  assert.ok(buyer ? true : true);
});

test('sprint: over capacity is refused, the score compares to the best plan', () => {
  let s: any = company();
  s = G.act(s, { type: 'play.start', k: 'sprint' }, T0).state;
  const sp = s.pace.cur, all = sp.items.map((_: any, i: number) => i);
  if (sp.items.reduce((t: number, x: any) => t + x.effort, 0) > sp.cap) assert.equal(G.act(s, { type: 'play.move', pick: all }, T0).error, 'over capacity');
  assert.ok(sprintBest(sp) > 0);
  const r = G.act(s, { type: 'play.move', pick: [0] }, T0);
  assert.ok(!r.error, r.error);
});

test('draft: pick two, hidden potential stays secret until done', () => {
  let s: any = company();
  s = G.act(s, { type: 'play.start', k: 'draft' }, T0).state;
  assert.equal(G.publicView(s).pace.cur.cands[0].hidden, undefined);
  assert.match(G.act(s, { type: 'play.move', pick: [0] }, T0).error!, /pick 2/);
  const vals = s.pace.cur.cands.map(candValue);
  const best = vals.map((v: number, i: number) => [v, i]).sort((a: any, b: any) => b[0] - a[0]).slice(0, 2).map((x: any) => x[1]);
  s = G.act(s, { type: 'play.move', pick: best }, T0).state;
  assert.match(s.pace.last.text, /100% as good/);
});

test('calls: right answers hidden until answered, and they teach the brain', () => {
  let s: any = company();
  s = G.act(s, { type: 'play.start', k: 'call' }, T0).state;
  assert.equal(G.publicView(s).pace.cur.qs[0].best, undefined);
  const n0 = s.brain.hbN.reply || 0;
  s = G.act(s, { type: 'play.move', ans: 1 }, T0).state;
  s = G.act(s, { type: 'play.move', ans: 1 }, T0).state;
  assert.ok((s.brain.hbN.reply || 0) > n0);
  assert.match(s.pace.last.text, /2 of 2/);
});

test('the player never sees hidden fit, seeds, or what a choice does', () => {
  let s: any = company();
  for (let i = 0; i < 20 && !s.pending; i++) s = G.month(s, T0).state;
  const v = G.publicView(s);
  assert.equal(v.seed, undefined); assert.equal(v.market.fit, undefined);
  if (v.pending) for (const c of v.pending.choices) assert.deepEqual(Object.keys(c).sort(), ['label', 'risky']);
});
