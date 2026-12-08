// Stress-aware pacing: a founder in a rough patch gets fewer shocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { directorWeight, featuresOf } from '../lib/engine2/brain/index.ts';
const T0 = 1_800_000_000_000;

test('trouble weighs less when the founder is stressed', () => {
  const calm = directorWeight('outage', featuresOf({ tension: 40, stress: 0 }));
  const hard = directorWeight('outage', featuresOf({ tension: 40, stress: 85 }));
  assert.ok(hard < calm);
  assert.equal(directorWeight('media', featuresOf({ tension: 40, stress: 85 })), directorWeight('media', featuresOf({ tension: 40, stress: 0 })), 'good news is not damped');
});

test('stress reads cash panic and a run of bad calls', () => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  s.cash = 1000; s.users = 0; s.revj = Array.from({ length: 6 }, (_, i) => ({ mi: i, mark: 'blunder', t: 'x', k: 'ev' }));
  assert.ok(E.stressOf(s) >= 70, `cash panic plus six blunders is a rough patch (${E.stressOf(s)})`);
  s.cash = 5e9; s.users = 5000; s.revj = Array.from({ length: 6 }, (_, i) => ({ mi: i, mark: 'great', t: 'x', k: 'ev' }));
  assert.ok(E.stressOf(s) <= 10, 'a winning run with plenty of cash is calm');
});
