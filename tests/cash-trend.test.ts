import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const Cr = 1e7;
/* cash fell from ₹200Cr to ₹143Cr in three months, as in the game this was found in */
function company(months: any[]) {
  const { state: s } = E.newGame({ name: 'T', co: 'TestCo', city: 'Hyderabad', sector: 'agri', year: 2026, seed: 7, now: 1_800_000_000_000, country: 'in' } as any) as any;
  Object.assign(s, { phase: 'hq', pending: null, mi: 38, miU: 0, cash: 143 * Cr, users: 50000, cashH: [200, 180, 160, 143].map((c, i) => ({ mi: 34 + i, c: c * Cr })) });
  s.fin.months = months;
  E.bindView(s);
  return (E as any)._test.cashTrend();
}

test('a profitable company that spent on buildings is not told its cash is running out', () => {
  assert.equal(company(Array.from({ length: 12 }, () => ({ rev: 19 * Cr, net: -12 * Cr, oneoff: -19 * Cr }))), 99);
});

test('a company whose business loses money still is', () => {
  const m = company(Array.from({ length: 12 }, () => ({ rev: 5 * Cr, net: -19 * Cr, oneoff: 0 })));
  assert.ok(m > 7 && m < 8, String(m));
});
