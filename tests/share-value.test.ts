import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { backing, lift, profitOf, MOST } from '../lib/engine/share-value.ts';

const Cr = 1e7;
const year = (net: number) => Array.from({ length: 12 }, () => ({ rev: 10 * Cr, net }));

test('a company worth less than its cash and profits is lifted, slowly', () => {
  // the case found in play: ₹300Cr in the bank, ₹125Cr of profit a year, valued at ₹177Cr
  const books = { cash: 300 * Cr, owed: 0, profit12: 125 * Cr };
  assert.equal(backing(books), 800 * Cr);
  assert.equal(lift(177 * Cr, books), MOST);
  // it never lifts a price that already covers what is behind it, and a small gap closes in small steps
  assert.equal(lift(900 * Cr, books), 0);
  assert.ok(lift(780 * Cr, books) < 0.01);
});

test('losses, debt and a short record do not hold a price up', () => {
  assert.equal(backing({ cash: 10 * Cr, owed: 30 * Cr, profit12: -50 * Cr }), 0);
  assert.equal(lift(50 * Cr, { cash: 20 * Cr, owed: 0, profit12: -50 * Cr }), 0);
  assert.equal(profitOf(year(Cr).slice(0, 11)), 0);
  assert.equal(profitOf(year(Cr)), 12 * Cr);
});

/* a listed company with the given cash, one second before its quarter is reported */
function listed(cash: number, px: number) {
  const now = 1_800_000_000_000;
  const { state: s } = E.newGame({ name: 'T', co: 'TestCo', city: 'Hyderabad', sector: 'coffee', year: 2026, seed: 7, now, country: 'in' } as any) as any;
  Object.assign(s, { phase: 'hq', pending: null, goal: 4, listed: 1, shares: 1e8, ipoPx: 20, px, mcap: px * 1e8, own: 40, cash, users: 50000, loans: [], beats: 0, weak: 0, qn: 3, guide: 0.06, mood: 0, pxHist: [px], miU: 0, mi: 60 });
  s.fin.months = year(5 * Cr);
  return { s, now };
}

test('taking the company private costs at least what is inside it', () => {
  const { s } = listed(300 * Cr, 10);
  E.bindView(s);
  // 60% of the shares are held by others: they are paid for cash and profits, not for the low price
  const cost = (E as any)._test.takePrivateCost();
  assert.ok(cost >= 0.6 * 300 * Cr, `${cost / Cr} crore`);
  const { s: dear } = listed(10 * Cr, 60);
  dear.fin.months = [];
  E.bindView(dear);
  assert.equal((E as any)._test.takePrivateCost(), Math.round(dear.px * dear.shares * 1.25 * 0.6));
});
