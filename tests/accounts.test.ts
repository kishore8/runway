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

test('the founder report card grades six areas and lists real first steps', () => {
  const r = play(51, 'lazy', 'skincare', 'Pune', 2026, 'in');
  E.bindView(r.state);
  const rc: any = (E as any).reportInfo();
  assert.ok(rc, 'a report card exists after a game');
  assert.equal(rc.areas.length, 6);
  for (const a of rc.areas) { assert.match(a.g, /^[ABCD]$/); assert.ok(a.did && a.pro); assert.ok(!/undefined|NaN/.test(a.did + a.pro)); }
  assert.ok(rc.steps.length >= 3 && rc.steps.every((x: any) => x.n), 'real registration steps');
});
