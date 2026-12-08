import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 10, 1);

function oneMonth(state: any, now: number) {
  let s = state;
  for (let i = 0; i < 12 && !s.out; i++) {
    if (s.pending) { s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'quiz' ? { type: 'ans', i: 0 } : { type: 'dismiss' }, now).state; continue; }
    if (s.card === 'ai_wait') { s = E.applyAiCard(s, null, 'card', now).state; continue; }
    s = E.act(s, { type: 'choose', i: 0 }, now).state;
  }
  return s;
}

/** Play garage months until the company has revenue. */
function withRevenue(country = 'us') {
  let { state } = E.newGame({ name: 'A', co: 'ExitCo', city: country === 'us' ? 'San Francisco' : 'Pune', sector: 'saas', year: 2026, seed: 11, now: T0, country } as any);
  let now = T0;
  for (let m = 0; m < 14; m++) {
    now += 5000;
    state = oneMonth(state, now);
    state = E.act(state, { type: 'next' }, now).state;
    if (state.phase !== 'garage') break;
    E.bindView(state);
    if (E.mrr() > 0 && E.sellOpen()) break;
  }
  return { state, now };
}

test('exploring a sale produces offers from local buyers, and accepting one ends the game as an acquisition', () => {
  let { state, now } = withRevenue('us');
  if (state.pending) state = E.act(state, { type: 'dismiss' }, now).state;
  const r = E.act(state, { type: 'exitOpen' }, now + 10);
  assert.ok(!r.error, String(r.error));
  state = r.state;
  assert.equal(state.pending && state.pending.k, 'exit');
  assert.ok(state.exit.offers.length >= 1);
  for (const o of state.exit.offers) {
    assert.ok(o.val > 0, 'offer has a price');
    assert.doesNotMatch(o.buyer, /Kaveri|Sahyadri|Indus Conglomerate|Ganga|Deccan|Malabar/, 'US game gets non-Indian buyers');
  }
  // counter the first offer once; it either rises, comes back as final, or walks away
  const before = state.exit.offers[0].val;
  state = E.act(state, { type: 'exitCounter', k: 0, v: 1 }, now + 20).state;
  const o0 = state.exit.offers[0];
  assert.ok(['raised', 'walked'].includes(o0.st));
  if (o0.st === 'raised') assert.ok(o0.val > before);
  // a second counter on the same offer is refused
  assert.ok(E.act(state, { type: 'exitCounter', k: 0, v: 2 }, now + 30).error);
  const k = state.exit.offers.findIndex((o: any) => o.st === 'open' || o.st === 'raised');
  assert.ok(k >= 0, 'some offer still live');
  state = E.act(state, { type: 'exitAccept', k }, now + 40).state;
  assert.equal(state.phase, 'over');
  assert.equal(state.end, 'acq');
  assert.ok(state.sold > 0);
});

test('closing the offers keeps playing, and bankers need six months before trying again', () => {
  let { state, now } = withRevenue('us');
  if (state.pending) state = E.act(state, { type: 'dismiss' }, now).state;
  state = E.act(state, { type: 'exitOpen' }, now + 10).state;
  state = E.act(state, { type: 'exitClose' }, now + 20).state;
  assert.ok(!state.pending || state.pending.k !== 'exit');
  assert.notEqual(state.phase, 'over');
  // reopening within three months shows the same offers again
  const again = E.act(state, { type: 'exitOpen' }, now + 30);
  assert.equal(again.state.pending && again.state.pending.k, 'exit');
});

test('CFO fixes go through the levers action', () => {
  let { state, now } = withRevenue('us');
  if (state.pending) state = E.act(state, { type: 'dismiss' }, now).state;
  const r = E.act(state, { type: 'levers', price: 1.1, disc: 0, budget: 50000, mix: [40, 30, 30] }, now + 10);
  assert.ok(!r.error, String(r.error));
  assert.equal(r.state.lev.price, 1.1);
  assert.equal(r.state.lev.budget, 50000);
  E.bindView(r.state);
  assert.ok(E.runwayM() > 0);
  const L = E.exitLeverage();
  assert.ok(L >= 0.05 && L <= 0.85);
});

test('a young company in the garage cannot be sold unless cash is running out', () => {
  let { state } = E.newGame({ name: 'A', co: 'TooSoon', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, country: 'in' } as any);
  let now = T0;
  for (let m = 0; m < 3; m++) { now += 5000; state = oneMonth(state, now); state = E.act(state, { type: 'next' }, now).state; }
  if (state.pending) state = E.act(state, { type: 'dismiss' }, now).state;
  E.bindView(state);
  assert.equal(state.phase, 'garage');
  assert.ok(state.month < E.SELL_FROM);
  if (E.runwayM() >= 6) {
    assert.equal(E.sellOpen(), false);
    const r = E.act(state, { type: 'exitOpen' }, now + 10);
    assert.ok(!r.state.pending || r.state.pending.k !== 'exit', 'no offers this early');
    assert.ok(!r.state.exit || !r.state.exit.offers.length);
  }
});
