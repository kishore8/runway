// Difficulty that adjusts across games: normal for a first company, easier for a founder who keeps stalling early,
// harder for one who has reached an IPO.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
const g = (o: any) => E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, ...o } as any).state;
test('first company normal, stalled founder easier, IPO veteran harder', () => {
  E.bindView(g({ lvl: 1, runs: 0 })); assert.equal((E as any).ddaLevel(), 0);
  E.bindView(g({ lvl: 2, runs: 3, best: 0 })); const easy = (E as any).ddaLevel();
  E.bindView(g({ lvl: 7, runs: 6, best: 5 })); const hard = (E as any).ddaLevel();
  assert.ok(easy < 0 && hard > 0, JSON.stringify({ easy, hard }));
});
