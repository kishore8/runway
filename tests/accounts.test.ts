import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

test('key customers appear with names that fit the business, and launches come from the business type', () => {
  let accts = 0, launches = 0, msgs = 0;
  for (const [seed, sector] of [[11, 'saas'], [12, 'skincare'], [13, 'health']] as const) {
    play(seed, 'diligent', sector, 'Bengaluru', 2026, 'in', undefined, {
      onStep: (s: any) => {
        accts = Math.max(accts, (s.accts || []).length);
        launches = Math.max(launches, (s.launched || []).length);
        msgs = Math.max(msgs, (s.inbox || []).filter((m: any) => m.acct).length);
        for (const a of s.accts || []) { assert.ok(a.sat >= 0 && a.sat <= 100); assert.ok(!/undefined|NaN/.test(a.n)); }
      },
    });
  }
  assert.ok(accts >= 2, 'companies gather key customers as they grow');
  assert.ok(launches >= 1, 'careful founders ship launches');
  assert.ok(msgs >= 1, 'key customers write to the founder');
});

test('launch lists differ by business type', () => {
  const ids = (sector: string) => {
    const g = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector, year: 2026, seed: 3, now: 1.8e12, country: 'in' } as any).state;
    g.phase = 'hq'; E.bindView(g);
    return ((E as any).launchInfo()?.list || []).map((x: any) => x.id).join(',');
  };
  assert.notEqual(ids('saas'), ids('skincare'));
  assert.notEqual(ids('health'), ids('food'));
});
