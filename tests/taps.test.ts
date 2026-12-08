// Taps by kind are recorded and nudge the brain's habits: someone who watches money gets a higher money habit.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
test('taps are counted, checked for shape, and watching money raises the money habit', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  assert.equal(E.act(s, { type: 'taps', tc: [1, 2] } as any, T0).error, 'bad taps');
  const before = (s.hb && s.hb.buffer) ?? .5;
  for (let k = 0; k < 6; k++) s = E.act(s, { type: 'taps', tc: [8, 2, 1, 4, 0, 0, 1, 4] } as any, T0 + k).state;
  assert.equal(s.taps[0], 48);
  assert.ok(s.hb.buffer > before, `${s.hb.buffer} > ${before}`);
});
