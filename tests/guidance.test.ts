// What a listed company promises (lib/engine/guidance.ts), buybacks, and upkeep in a big company.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../lib/engine/guidance.ts';
import * as SO from '../lib/engine/standing.ts';
import * as E from '../lib/engine/core.ts';

const total = (i: number, growth: number) => (1 + G.DAY[i].px) * (1 + G.resultsMove(growth, G.PROMISES[i])) - 1;
const best = (growth: number) => [0, 1, 2].sort((a, b) => total(b, growth) - total(a, growth))[0];
test('each promise is right for some company: slow, steady or fast', () => {
  assert.equal(best(0.04), 0);
  assert.equal(best(0.08), 1);
  assert.equal(best(0.18), 2);
});
test('a broken bold promise costs the most', () => {
  assert.ok(G.resultsMove(-0.02, 0.1) < G.resultsMove(-0.02, 0.06));
  assert.ok(G.resultsMove(-0.02, 0.06) < G.resultsMove(-0.02, 0.03));
});
const T0 = 1_800_000_000_000;
function listed() {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  Object.assign(s, { phase: 'hq', pending: null, cash: 9e9, goal: 4, listed: 1, shares: 1e8, ipoPx: 100, px: 100, pxHist: [100], own: 20, qtrAt: 1e9, nextMkt: 1e9, nextEvent: 1e9 });
  return s;
}
test('a second buyback has to wait, so tapping it cannot walk the price to a win', () => {
  let s = listed();
  const a = E.act(s, { type: 'buyback' }, T0 + 1000); s = a.state as any;
  assert.ok(!a.error && s.px > 100);
  const px = s.px, cash = s.cash, b = E.act(s, { type: 'buyback' }, T0 + 2000);
  assert.ok(b.error);
  assert.equal((b.state as any).px, px);
  assert.ok((b.state as any).cash > cash * 0.99);
  s.mi += G.BUYBACK_EVERY; s.miU = (s.miU || 0) + G.BUYBACK_EVERY;
  assert.ok(!E.act(s, { type: 'buyback' }, T0 + 3000).error);
});
test('several small jobs fit in a month, a big one stands alone', () => {
  assert.ok(SO.small(5e5, 1e9)); assert.ok(!SO.small(5e6, 1e9)); assert.ok(!SO.small(0, 1e9));
});
