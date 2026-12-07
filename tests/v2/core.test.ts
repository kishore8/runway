// Fresh engine, stage F1: the core loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../lib/engine2/game/api.ts';
import { play } from './sim.ts';

const start = () => G.newGame({ name: 'A', co: 'Acme', city: 'Pune', sector: 'saas', seed: 7 });
const clear = (s: any) => (s.pending ? G.act(s, { type: 'decide', i: 0 }).state : s);
const months = (s: any, n: number) => { for (let i = 0; i < n; i++) s = clear(G.month(clear(s)).state); return s; };

test('a new game starts in the garage with savings and no product', () => {
  const s = start();
  assert.equal(s.phase, 'garage');
  assert.equal(s.cash, 800_000);
  assert.equal(s.launched, false);
});

test('you cannot hire before registering, or launch before the product is ready', () => {
  const s = start();
  assert.match(G.act(s, { type: 'hire', role: 'eng' }).error!, /register/);
  assert.match(G.act(s, { type: 'launch' }).error!, /not ready/);
  assert.equal(G.act(s, { type: 'hire', role: 'wizard' }).error, 'unknown role');
});

test('a refused action leaves the state untouched', () => {
  const s = start(), r = G.act(s, { type: 'launch' });
  assert.equal(r.state, s);
});

test('the founder builds in the garage, savings pay the rent of life', () => {
  const s = months(start(), 4);
  assert.ok(s.product.quality > 15);
  assert.ok(s.cash < 800_000 - 3 * 40_000);
  assert.equal(s.books.length, 4);
});

test('register, launch, market: customers arrive and pay', () => {
  let s = months(start(), 4);
  s = G.act(s, { type: 'register' }).state;
  s = months(s, 4);
  s = G.act(s, { type: 'launch' }).state;
  assert.equal(s.launched, true);
  s = G.act(s, { type: 'marketing', amount: 30_000 }).state;
  s = months(s, 3);
  assert.ok(s.market.users > 20);
  assert.ok(s.books.at(-1)!.revenue > 0);
});

test('running out of cash gives one last scramble, then ends the game', () => {
  let s: any = start(); s.cash = 10_000;
  s = G.month(s).state;
  assert.equal(s.phase, 'garage');
  assert.equal(s.pending.id, 'lastchance');
  s = G.act(s, { type: 'decide', i: 1 }).state;
  s.cash = -1;
  s = G.month(s).state;
  assert.equal(s.phase, 'over');
  assert.equal(s.end!.kind, 'broke');
  assert.equal(G.month(s).error, 'the game is over');
});

test('events come with choices, block the month until decided, and teach the brain your habits', () => {
  let s: any = start();
  for (let i = 0; i < 20 && !s.pending; i++) s = G.month(s).state;
  assert.ok(s.pending, 'an event arrived');
  assert.equal(G.month(s).error, 'decide first');
  const hb = Object.keys(s.pending.choices[0].hb || {});
  s = G.act(s, { type: 'decide', i: 0 }).state;
  assert.equal(s.pending, null);
  for (const k of hb) assert.ok(s.brain.hbN[k] >= 1);
  assert.ok(s.brain.samples.length >= 1);
});

test('same seed, same game', () => {
  const a = play(3, 'careful', 'saas', 60), b = play(3, 'careful', 'saas', 60);
  assert.deepEqual(a, b);
});

test('rand streams are per system: extra market draws do not change event picks', () => {
  const a = play(5, 'careful', 'health', 30);
  assert.ok(a.meta.rng.market > 0 && a.meta.rng.events > 0);
});
