import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const X = E as any;
test('no build takes longer than a month; small ones keep their short timers', () => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: 1_800_000_000_000 } as any).state; E.bindView(s);
  assert.deepEqual([1, 2, 3, 4].map(X.buildTime), [9, 24, 49, 84]);
  for (const l of [5, 6, 7]) assert.equal(X.buildTime(l), 120, `level ${l}`);
  s.pace = 2; E.bindView(s);
  assert.ok(X.buildTime(7) > 120, 'a slower pace the player chose still stretches it');
});
