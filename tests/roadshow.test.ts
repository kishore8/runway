// The roadshow (lib/engine/roadshow.ts): rooms that ask about this company, a book of orders made by what they were told, a price, and
// a first day that follows from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as R from '../lib/engine/roadshow.ts';
import { Action } from '../lib/game/action-schema.ts';
import { priceBook } from '../lib/client/roadshow-screen.ts';
const X = E as any, T0 = 1_800_000_000_000;
const books: R.Books = { co: 'Works', U: 'users', money: (n) => '₹' + n, profitable: 11, margin: 0.3, growth: 0.06, growthYear: 0.8, churn: 2, disc: 0, owes: 0, top: null, seats: 4, quarrel: '', fired: 0, hype: 80, rival: '', rivalCheaper: false, cities: 3, own: 40, pulled: null };
const keys = (x: Partial<R.Books>, last: string[] = []) => R.roadshow({ ...books, ...x }, last).map((q) => q.k);

test('each room asks about what this company shows', () => {
  assert.ok(keys({ top: { n: 'Big Co', share: 0.4 } }).includes('rs_top')); assert.ok(keys({ quarrel: 'Jay and Kavya' }).includes('rs_quarrel')); assert.ok(keys({ seats: 0 }).includes('rs_alone')); assert.ok(keys({ churn: 8 }).includes('rs_leave')); assert.ok(keys({ growth: -0.05 }).includes('rs_flat')); assert.ok(keys({ pulled: 7 }).includes('rs_again'));
  const qs = R.roadshow(books); assert.equal(qs.length, 3); assert.equal(new Set(qs.map((q) => q.room)).size, 3); for (const q of qs) { assert.deepEqual(q.a.map((a) => a[2]), ['plan', 'promise', 'bold']); assert.doesNotMatch(q.q + q.a.join(), /undefined|NaN/); }
  const first = keys({ churn: 8, seats: 0, top: { n: 'B', share: 0.4 } }); assert.notDeepEqual(keys({ churn: 8, seats: 0, top: { n: 'B', share: 0.4 } }, first), first, 'the second time they ask something else');
});
test('a room that heard something bold says yes and may not come, least of all at a high price', () => {
  const firm = R.orders(1.3, [{ room: 'pension', d: 8 }, { room: 'fund', d: 8 }, { room: 'street', d: 8 }]), soft = R.orders(1.3, [{ room: 'pension', d: 8 }, { room: 'fund', d: 8, said: 1 }, { room: 'street', d: 8 }]);
  for (const p of [0, 1, 2] as R.Price[]) { assert.ok(Math.abs(R.asked(firm, p) - R.came(firm, p)) < 1e-9); assert.ok(R.came(soft, p) < R.asked(soft, p)); }
  assert.ok(R.came(soft, 0) / R.asked(soft, 0) > R.came(soft, 2) / R.asked(soft, 2)); assert.ok(Math.abs(R.asked(firm, 1) - 1.3) < 1e-9);
});
test('the first day follows the orders, and the market moves it by a few points', () => {
  assert.ok(R.firstDay(1.6, 0) > R.firstDay(1.1, 0)); assert.ok(R.firstDay(1.2, 1) - R.firstDay(1.2, -1) <= 16); assert.ok(R.firstDay(1, -1) < 0);
});

function ready(hype = 90): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Works', city: 'Hyderabad', sector: 'saas', year: 2026, seed: 19, now: T0, demo: true, lvl: 4 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, goal: 4, cash: 5e9, users: 1e7, hype, nextEvent: 1e9, nextRaid: 1e9, boardAt: 1e9, crunchAt: 1e9, hold: 1, pcd: 0 });
  s.b.find((b: any) => b.t === 'hq').lvl = 6; ['post', 'gst', 'esi', 'epf', 'annual', 'tm'].forEach((id) => (s.reg[id] = { ok: 1, at: 1 }));
  s.b.push({ t: 'farm', lvl: 7, i: 45, s: 0, up: 0 }); s.clim = { k: 'normal', n: 0, until: 999, tw: 1 }; s.fin = { ...(s.fin || {}), months: Array.from({ length: 12 }, () => ({ rev: 5000, net: 1000 })) };
  return s;
}
const send = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const play = (kind: string) => { let s = send(ready(), { type: 'pitch' }).state as any; assert.equal(s.pending?.k, 'pitch'); assert.ok(s.pending.qs.every((q: any) => q.who && q.a.length >= 3)); while (s.pending?.k === 'pitch') { const as = s.pending.qs[s.pending.step].a, i = as.findIndex((a: any) => a[2] === kind); s = send(s, { type: 'pa', i: Math.max(0, i) }).state; } return s; };
test('a whole roadshow: three rooms, a book, a price, and a listing', () => {
  const s = play('promise'); assert.equal(s.pending.k, 'term'); X.bindView(s); const v = X.bookInfo(); assert.equal(v.orders.length, 3); assert.ok(v.prices[0].value < v.prices[1].value && v.prices[1].value < v.prices[2].value && v.prices[0].asked > v.prices[2].asked);
  const h = priceBook(v, 1, 'Works', 60, { esc: String, money: (n) => '₹' + Math.round(n) }); assert.match(h, /Signed/); assert.doesNotMatch(h, /undefined|NaN/);
  const at = (p: number) => send(s, { type: 'term', p: 10, v: p }).state as any, lo = at(0), mid = at(1);
  assert.ok(lo.listed && mid.listed); assert.ok(lo.cash < mid.cash, 'a lower price brings less'); assert.ok(lo.pop > mid.pop, 'and a better first day');
  assert.ok(send(s, { type: 'term', p: 10, v: 4 }).error); assert.equal(send(s, { type: 'walk' }).state.pending, null);
  assert.deepEqual(send(s, { type: 'term', p: 10 }).state.pop, mid.pop, 'an older page that sends no price lists at the middle');
});
test('the rooms talk to each other: a second promise is worth less, and something bold that lands travels further', () => {
  assert.ok(R.moved('promise', 12, 0) > R.moved('promise', 12, 1) && R.moved('promise', 12, 1) > R.moved('promise', 12, 2)); assert.ok(R.moved('bold', 18, 0) > 18); assert.equal(R.moved('bold', -13, 0), -13); assert.equal(R.moved('plan', 9, 2), 9);
});
