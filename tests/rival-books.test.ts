// An invented rival's own money (lib/engine/rival-books.ts). It is switched off for every company: these check that it
// is, and what it does in a company where a test has switched it on.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as B from '../lib/engine/rival-books.ts';
const T0 = 1_800_000_000_000;
const rival = (more: any = {}) => ({ n: 'Zap', price: 1, str: 0.5, q: 0.9, ...more });
const stay = (r: any, news = '', to: any = {}) => ({ rival: { ...r, ...to }, news });

test('it is off: no company has it unless it is switched on for that company', () => {
  assert.equal(B.ON, false); assert.equal(B.on({}), false); assert.equal(B.on(null), false); assert.equal(B.on({ rivalMoney: 1 }), true);
});
test('at a normal price an ordinary rival pays its way, and a deep discount lasts about half a year', () => {
  const run = (price: number, str: number) => { let r: any = rival({ price, str }); for (let m = 1; m <= 60; m++) { const x = B.month(r, stay(r), 'normal'); if (x.said) return m; r = x.rival; } return 99; };
  assert.equal(run(1, 0.5), 99); assert.equal(run(1, 0.76), 99);
  for (const str of [0.3, 0.5, 0.76]) { assert.ok(run(0.7, str) >= 5 && run(0.7, str) <= 8, `${str}: ${run(0.7, str)}`); assert.ok(run(0.85, str) > run(0.7, str)); }
});
test('short of money it cannot cut its price, puts an old cut back, and gets weaker', () => {
  const r = rival({ books: { cash: 2 } }), cut = B.month(r, stay(r, 'priceCut', { price: 0.9 }), 'normal');
  assert.deepEqual([cut.rival.price, cut.news, cut.said], [1, '', 'held']);
  const low = rival({ price: 0.8, books: { cash: 2.5 } }), x = B.month(low, stay(low), 'normal');
  assert.deepEqual([x.rival.price, x.rival.str, x.news, x.said], [0.9, 0.48, 'priceUp', 'short']);
  const rich = rival({ books: { cash: 9 } }); assert.equal(B.month(rich, stay(rich, 'priceCut', { price: 0.9 }), 'normal').rival.price, 0.9);
});
test('a round is money in the bank, more in a boom, and a small rival does not get one in a winter', () => {
  const r = rival({ books: { cash: 6 } }), up = { str: 0.58, q: 0.94 }, go = (c: B.Climate, x = r, to: any = up) => B.month(x, stay(x, 'raised', to), c);
  const own = B.earns(1, 0.58) - 1;
  assert.ok(Math.abs(go('normal').rival.books.cash - (6 + B.ROUND.normal + own)) < 0.01); assert.ok(go('boom').rival.books.cash > go('normal').rival.books.cash);
  const no = go('winter'); assert.deepEqual([no.rival.str, no.rival.q, no.news, no.said], [0.5, 0.9, '', 'refused']);
  const big = rival({ str: 0.7, books: { cash: 6 } }); assert.equal(go('winter', big, { str: 0.78 }).news, 'raised');
  const full = rival({ str: 0.95, books: { cash: 23.9 } }); assert.equal(go('boom', full).rival.books.cash, B.MOST);
});
test('out of money: rescued if somebody would fund it, else it shrinks to what it can pay for, and is never gone or below the floor', () => {
  const r = rival({ price: 0.7, str: 0.6, books: { cash: 0.2 } }), a = B.month(r, stay(r), 'normal'), b = B.month(r, stay(r), 'winter');
  assert.deepEqual([a.said, a.rival.str, a.rival.price, a.rival.books.cash], ['rescued', 0.55, 1, 6]); assert.deepEqual([b.said, b.rival.str, b.rival.price, b.rival.books.cash], ['shrunk', 0.3, 1, 3]);
  let w: any = rival({ price: 0.65, str: 0.12, q: 0.7, books: { cash: 0.1 } }); for (let i = 0; i < 200; i++) { w = B.month(w, stay(w), 'winter').rival; assert.ok(w.str >= 0.1 && w.q >= 0.7 && w.price > 0 && w.price <= 1 && Number.isFinite(w.books.cash), JSON.stringify(w)); }
});
test('what is said is what happened, once, and not what to do', () => {
  assert.match(B.says('short', 'Zap', { cash: 3.2 }), /short of money/); assert.equal(B.says('short', 'Zap', { cash: 2.9 }), '', 'not every month'); assert.equal(B.says('', 'Zap', undefined), ''); assert.equal(B.says('held', 'Zap', { cash: 1 }), '');
  for (const k of ['refused', 'short', 'rescued', 'shrunk'] as const) assert.doesNotMatch(B.says(k, 'Zap', { cash: 5 }), /should|now is|your chance/i);
});

function play(on: boolean, more: any = {}, months = 14) {
  let s: any = E.newGame({ name: 'K', co: 'Roast', sector: 'coffee', city: 'Hyderabad', year: 2026, seed: 7, now: T0, country: 'in', demo: true, lvl: 3 } as any).state, now = T0;
  s.rival = rival({ n: 'Zap', price: 0.7, str: 0.4, ...more }); if (on) s.rivalMoney = 1;
  const log: string[] = [], m0 = s.mi;
  for (let i = 0; i < 3000 && s.mi < m0 + months; i++) { Object.assign(s, { pending: null, pendingEv: null, inbox: [], endQ: [], nextEvent: 1e9 }); s.cash = Math.max(s.cash, 5e7); now += 5000; s = E.advance(s, now, 'live').state; for (const l of s.log || []) if (!log.includes(l.m)) log.push(l.m); }
  return { s, log };
}
test('in a real company: off, the rival has no books; on, it keeps them from month to month and through a save', () => {
  const off = play(false), on = play(true);
  assert.equal(off.s.rival.books, undefined); assert.ok(!off.log.some((l) => /short of money|ran out of money|tried to raise/.test(l)));
  assert.ok(on.s.rival.books && Number.isFinite(on.s.rival.books.cash)); assert.deepEqual(JSON.parse(JSON.stringify(on.s.rival.books)), on.s.rival.books);
});
