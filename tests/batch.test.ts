import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

function campus() {
  let s: any = E.newGame({ name: 'T', co: 'T', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  s.cash = 5e8;
  for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, T0).state;
  for (const b of s.b) if (b.t === 'hq' && b.i < E.PLOT) b.lvl = 6;
  s.builders = 3;
  return s;
}

test('the instant guess for quick actions matches what the server does', () => {
  const s0 = campus();
  E.bindView(s0);
  const free = [...Array(E.PLOT).keys()].filter((i) => !s0.b.some((b: any) => b.i === i) && E.plotOpen(i));
  const actions = [{ type: 'build', i: free[0], t: 'lab' }, { type: 'build', i: free[1], t: 'farm' }, { type: 'hire', r: 'eng' }, { type: 'levers', price: 1.1, disc: 0, budget: 50000, mix: [40, 30, 30] }];
  const now = T0 + 1000;
  // the server applies them one by one with the real engine
  let server: any = s0;
  for (const a of actions) server = E.act(server, a, now).state;
  // the browser guesses them one by one
  let guess: any = (E as any).publicState(s0);
  for (const a of actions) { const p = (E as any).predictAct(guess, a, now); assert.ok(!p.error, a.type); assert.ok(p.changed, a.type + ' changed something'); guess = p.state; }
  assert.equal(guess.cash, server.cash, 'same cash');
  assert.deepEqual(guess.b.map((b: any) => [b.t, b.i, b.lvl]), server.b.map((b: any) => [b.t, b.i, b.lvl]), 'same buildings');
  assert.deepEqual(guess.pend.map((p: any) => p.r), server.pend.map((p: any) => p.r), 'same hires waiting');
  assert.equal(guess.lev.budget, server.lev.budget);
});

test('a guess that changes nothing is reported, so the browser does not send it', () => {
  const s0: any = campus(); s0.cash = 0; s0.builders = 1;
  const p = (E as any).predictAct((E as any).publicState(s0), { type: 'hire', r: 'cfo' }, T0 + 1000);
  assert.ok(p.error || !p.changed, 'hiring with no money changes nothing');
});

test('closing a popup counts as a change, so it is sent to the server', () => {
  let s: any = campus();
  s.pending = { k: 'evout', r: { t: 'Returns fall to 3%.', fx: {} }, e: { title: 'Returns' } };
  const p = (E as any).predictAct((E as any).publicState(s), { type: 'dismiss', t: 'evout' }, T0 + 1000);
  assert.ok(!p.error);
  assert.ok(p.changed, 'dismiss is detected as a change');
  assert.ok(!p.state.pending, 'the popup is gone in the guess');
  const server = E.act(s, { type: 'dismiss', t: 'evout' }, T0 + 1000).state;
  assert.ok(!server.pending || server.pending.k !== 'evout', 'and on the server');
});
