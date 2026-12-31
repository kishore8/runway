// The dark store's screen says what is happening and what each move changes, and nothing about which to make.
import test from 'node:test';
import assert from 'node:assert/strict';
import { storeLive } from '../lib/client/store-screen.ts';

const kit = { esc: (s: any) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), money: (n: number) => '₹' + n, fmt: (n: number) => String(n) };
const view = (over: any = {}) => ({
  day: 13, booked: 'Buy a small batch', demand: 141, dispatch: 108,
  now: { came: 56, served: 43, missed: 13, turned: 0, left: 49, bound: 'dispatch', orders: 141, riders: 135, outDay: null, outByDay: 26 },
  end: { came: 141, served: 92, missed: 49, turned: 0, left: 0 },
  moves: [
    { id: 'stock', n: 'Buy more stock today', d: 'A quarter more.', fee: 17056, morale: 0, done: false, lock: '' },
    { id: 'shift', n: 'Pay for extra shifts', d: 'Riders faster.', fee: 10496, morale: -2, done: false, lock: '' },
    { id: 'near', n: 'Serve the nearer streets only', d: 'Fewer orders.', fee: 0, morale: 0, done: false, lock: '' },
  ],
  ...over,
});

test('it shows the day, what was delivered, missed and left, what is holding the store back, and where the month ends', () => {
  const h = storeLive(view(), kit, 20);
  assert.match(h, /Day 13 of 30/); assert.match(h, /<b>43<\/b>delivered/); assert.match(h, /<b>13<\/b>missed/); assert.match(h, /<b>49<\/b>baskets left/);
  assert.match(h, /Riders are the limit: at this pace they carry about 135 a month, and 141 orders a month are coming\./, 'the pace now, after a move, not the pace as booked');
  assert.match(h, /The shelves will be empty around day 26\./);
  assert.match(h, /If nothing changes the month ends with 92 delivered, 49 missed and 0 left/);
  assert.match(h, /style="width:77%"/, '43 of 56 so far');
  assert.equal(storeLive(null, kit, 20), '');
});
test('each move is a button with its name, what it changes and what it costs, and sends the month it was looking at', () => {
  const h = storeLive(view(), kit, 20);
  assert.equal((h.match(/data-act="storeMove"/g) || []).length, 3);
  assert.match(h, /data-v="stock\|20"[^>]*><b>Buy more stock today<\/b><small>A quarter more\.<\/small><span>₹17056<\/span>/);
  assert.match(h, /data-v="shift\|20"[^>]*>.*<span>₹10496 · -2 morale<\/span>/);
  assert.match(h, /data-v="near\|20"[^>]*>.*<span>No cost<\/span>/);
  assert.ok(!/disabled/.test(h));
});
test('it does not say which move to make, and shows no forecast for a move', () => {
  const h = storeLive(view(), kit, 20).replace(/If nothing changes[^<]*/, '');
  assert.ok(!/recommend|best|should|we suggest|would deliver|would end|→/i.test(h), h);
  assert.equal((h.match(/delivered/g) || []).length, 2, 'the count so far and the bar’s label, and no third');
});
test('a move already made, or one the company cannot pay for, cannot be pressed and says why', () => {
  const v = view(); v.moves[0].done = true; v.moves[1].lock = 'Keep one month of expenses in reserve';
  const h = storeLive(v, kit, 20);
  assert.match(h, /data-v="stock\|20" disabled>.*?<span>Done this month<\/span>/);
  assert.match(h, /data-v="shift\|20" disabled>.*?<span>Keep one month of expenses in reserve<\/span>/);
  assert.ok(!/data-v="near\|20" disabled/.test(h));
});
test('empty shelves, a quiet store, and streets not served each have their own words; names are escaped', () => {
  const out = storeLive(view({ now: { came: 100, served: 60, missed: 40, turned: 0, left: 0, bound: 'stock', outDay: 15, outByDay: null } }), kit, 20);
  assert.match(out, /The shelves are empty\. Every order from here is missed\. They emptied on day 15\./);
  const quiet = storeLive(view({ now: { came: 30, served: 30, missed: 0, turned: 7, left: 170, bound: 'demand', outDay: null, outByDay: null } }), kit, 20);
  assert.match(quiet, /Every order that comes is being delivered\./); assert.match(quiet, /<b>7<\/b>not taken/); assert.ok(!/class="bad"/.test(quiet)); assert.match(quiet, /style="width:100%"/);
  assert.ok(!storeLive(view({ booked: '<img onerror=x>' }), kit, 20).includes('<img'));
  assert.match(storeLive(view({ now: { came: 0, served: 0, missed: 0, turned: 0, left: 92, bound: 'dispatch', outDay: null, outByDay: 26 } }), kit, 20), /style="width:0%"/);
});
