// The dark store, live: a quick-commerce month played out on the clock, and the moves a founder can make in the
// middle of it (lib/engine/live-store.ts). A month nobody touches settles exactly as the monthly rule always has.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as Industry from '../lib/engine/industry.ts';
import { FEE, IDS, NEAR, SHIFT, SOON, STOCK, alarm, fee, refuse, run, settle, type Base, type Move } from '../lib/engine/live-store.ts';
import { Action } from '../lib/game/action-schema.ts';
const X = E as any;

const grid: Base[] = [];
for (const demand of [0, 40, 100, 130, 150]) for (const stock of [0, 30, 65, 100, 125, 200]) for (const through of [0, 55, 77, 100, 160]) grid.push({ n: 100, demand, stock, through });
const near0 = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test('a month nobody touches is the monthly rule: delivered is the least of the orders, the shelves and the riders', () => {
  for (const b of grid) {
    const r = run(b), least = Math.min(b.demand, b.stock, b.through), s = settle(b);
    assert.ok(near0(r.served, least), JSON.stringify(b));
    assert.ok(near0(r.missed, b.demand - least)); assert.ok(near0(r.left, b.stock - least)); assert.equal(r.turned, 0);
    assert.deepEqual(s, { demand: b.demand, served: least, missed: b.demand - least, excess: b.stock - least, turned: 0 });
    assert.deepEqual(settle(b, []), s); assert.deepEqual(settle(b, undefined), s);
  }
});
test('the settlement of a quick-commerce month with no move made is to the rupee what it was before this file existed', () => {
  /* the rule as it stood, written out again here */
  const old = (x: any, o: any, h: any) => {
    const n = o.volume, lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const carry0 = h && !(x.mi > h.month) ? h.carry : 0;
    const demand = Math.round(n * lim(o.season, 0.75, 1.5)), stock = carry0 + Math.round(n * (o.id === 'bulk' ? 1.25 : o.id === 'lean' ? 0.65 : 0));
    const through = Math.floor(n * (0.55 + 0.22 * (x.sites.farm || 0) + 0.18 * (x.staff.ops || 0) + 0.1 * (x.sites.hub || 0)));
    const served = Math.min(demand, stock, through), excess = stock - served, carry = Math.floor(excess * Math.min(0.9, 0.35 + 0.18 * (x.sites.wh || 0))), missed = demand - served;
    return { carry, sales: Math.round((o.value * served) / n), users: 0.48 * served - 0.22 * missed, debt: missed > demand * 0.3 ? 3 : -1, summary: `${served}/${demand} delivered on time · ${excess - carry} spoiled · ${carry} left` };
  };
  let n = 0;
  for (const id of ['lean', 'bulk', 'clear']) for (const season of [0.6, 0.9, 1, 1.3, 1.7]) for (const farm of [0, 1, 3]) for (const ops of [0, 2]) for (const wh of [0, 2]) for (const carry of [0, 40, 400]) {
    const x: any = { sector: 'qcom', mi: 20, users: 5000, revenue: 4e6, season, health: 80, free: 1e9, staff: { ops }, sites: { farm, wh, hub: 1 } };
    const o: any = { sector: 'qcom', id, label: id, fee: 1000, month: 20, volume: 200, value: 100000, season }, h = { carry, quality: 0, month: 20 };
    const was = old(x, o, h), is = Industry.forecast(x, o, h);
    assert.equal(is.carry, was.carry); assert.equal(is.sales, was.sales); assert.equal(is.debt, was.debt); assert.equal(is.summary, was.summary);
    assert.equal(is.users, Math.max(-Math.floor(x.users * 0.03), Math.min(Math.round(was.users), Math.floor(x.free))));
    n++;
  }
  assert.equal(n, 540);
});
test('every order is accounted for and nothing goes below nothing, whatever moves are made and whenever', () => {
  const sets: Move[][] = [[], [{ id: 'stock', t: 0.3 }], [{ id: 'shift', t: 0.5 }], [{ id: 'near', t: 0.1 }], [{ id: 'near', t: 0.6 }, { id: 'stock', t: 0.2 }, { id: 'shift', t: 0.9 }], [{ id: 'stock', t: 0 }, { id: 'shift', t: 0 }, { id: 'near', t: 0 }]];
  for (const b of grid) for (const m of sets) for (const until of [0, 0.25, 0.5, 1]) {
    const r = run(b, m, until);
    for (const k of ['came', 'served', 'missed', 'turned', 'left'] as const) assert.ok(r[k] >= -1e-9, `${k} ${JSON.stringify(b)}`);
    assert.ok(near0(r.came, r.served + r.missed + r.turned));
    const bought = m.some((x) => x.id === 'stock' && x.t < until) ? STOCK * b.n : 0;
    assert.ok(near0(r.left, b.stock + bought - r.served));
    assert.ok(near0(r.came, b.demand * until), 'the same orders come whatever the store does about them');
  }
});
test('each move helps where the store is held back by what it changes, and is wasted where it is not', () => {
  const short = { n: 100, demand: 120, stock: 60, through: 150 }, slow = { n: 100, demand: 120, stock: 200, through: 60 }, quiet = { n: 100, demand: 60, stock: 200, through: 150 };
  const end = (b: Base, id?: any, t = 0.25) => run(b, id ? [{ id, t }] : []);
  // the shelves are the limit
  assert.equal(end(short).bound, 'stock'); assert.ok(end(short).outAt! > 0.49 && end(short).outAt! < 0.51, 'out half-way through the month');
  assert.ok(end(short, 'stock').served > end(short).served + 20); assert.ok(near0(end(short, 'shift').served, end(short).served)); assert.ok(end(short, 'near').served <= end(short).served + 1e-9);
  // the riders are the limit
  assert.equal(end(slow).bound, 'dispatch');
  assert.ok(end(slow, 'shift').served > end(slow).served + 10); assert.ok(near0(end(slow, 'stock').served, end(slow).served)); assert.ok(end(slow, 'stock').left > end(slow).left, 'and more is left to spoil');
  assert.ok(end(slow, 'near').missed < end(slow).missed - 15, 'fewer people are let down'); assert.ok(end(slow, 'near').served > end(slow).served);
  // nothing is the limit: every order is delivered already
  assert.equal(end(quiet).bound, 'demand'); assert.equal(end(quiet).missed, 0);
  assert.ok(near0(end(quiet, 'stock').served, end(quiet).served)); assert.ok(near0(end(quiet, 'shift').served, end(quiet).served));
  assert.ok(end(quiet, 'near').served < end(quiet).served - 5, 'turning streets away only loses their orders');
});
test('a move made earlier does more than the same move made later, and one made after the month is over does nothing', () => {
  const slow = { n: 100, demand: 120, stock: 200, through: 60 };
  const at = (id: any, t: number) => run(slow, [{ id, t }]).served;
  assert.ok(at('shift', 0.1) > at('shift', 0.5) && at('shift', 0.5) > at('shift', 0.9));
  assert.ok(near0(at('shift', 0), slow.through * (1 + SHIFT)));
  assert.ok(near0(run(slow, [{ id: 'shift', t: 0.2 }], 0.5).riders, slow.through * (1 + SHIFT)) && near0(run(slow, [{ id: 'shift', t: 0.2 }], 0.1).riders, slow.through), 'the pace shown is the pace at that moment');
  assert.ok(near0(run(slow, [{ id: 'near', t: 0.2 }], 0.5).orders, slow.demand * (1 - NEAR)));
  assert.ok(near0(run(slow, [{ id: 'near', t: 0 }]).turned, slow.demand * NEAR));
  assert.ok(near0(at('shift', 1), run(slow).served));
  assert.equal(refuse('shift', [], 1), 'over'); assert.equal(refuse('shift', [{ id: 'shift', t: 0.2 }], 0.5), 'done'); assert.equal(refuse('stock', [{ id: 'shift', t: 0.2 }], 0.5), ''); assert.equal(refuse('bribe' as any, [], 0.5), 'unknown');
  assert.deepEqual(run(slow, [{ id: 'shift', t: 0.2 }, { id: 'shift', t: 0.3 }]), run(slow, [{ id: 'shift', t: 0.2 }]), 'each move counts once');
});
test('no move is the one to make every time: across stores, each of the four choices is best somewhere', () => {
  /* what a month is worth: what was sold, less what the move cost, less what unhappy and lost customers cost */
  const value = 100000, worth = (b: Base, m: Move[]) => { const s = settle(b, m); return (value * s.served) / b.n - m.reduce((a, x) => a + fee(x.id, value), 0) + 300 * (0.48 * s.served - 0.22 * s.missed) - 150 * Math.max(0, s.excess); };
  const best: Record<string, number> = { none: 0, stock: 0, shift: 0, near: 0 };
  for (const b of grid.filter((g) => g.demand > 0)) {
    const all: [string, number][] = [['none', worth(b, [])], ...IDS.map((id) => [id, worth(b, [{ id, t: 0.3 }])] as [string, number])];
    const top = Math.max(...all.map((a) => a[1]));
    for (const [k, v] of all) if (v >= top - 1e-6 && all.filter((a) => a[1] >= top - 1e-6).length === 1) best[k]++;
  }
  for (const k of Object.keys(best)) assert.ok(best[k] > 0, `${k} is never the best choice: ${JSON.stringify(best)}`);
  assert.equal(FEE.near, 0); assert.ok(fee('stock', value) > fee('shift', value));
});

/* ---- in a company ---- */
const T0 = 1_800_000_000_000;
function shop(sector = 'qcom'): any {
  const s: any = E.newGame({ name: 'Asha', co: 'Quick Basket', city: 'Hyderabad', sector, year: 2026, seed: 19, now: T0, demo: true } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  s.clock = Math.floor(s.clock / 120) * 120; // the first morning of the month
  return s;
}
const act = (s: any, a: any) => E.act(s, Action.parse(a), s.ts + 10);
const book = (s: any, id = 'lean') => { X.bindView(s); const p = X.industryInfo().options.find((o: any) => o.id === id); const r = act(s, { type: 'operate', id: p.id, i: p.month, budget: p.fee }); assert.equal(r.error, undefined); return r.state; };
const at = (s: any, part: number) => ({ ...structuredClone(s), clock: Math.floor(s.clock / 120) * 120 + Math.round(part * 120) });
const see = (s: any) => (X.bindView(s), X.storeInfo());

test('the store shows the month as it goes: nothing before a batch is booked, then the day, the shelves and what is holding it back', () => {
  const s = shop();
  assert.equal(see(s), null);
  const b = book(s, 'lean'), day1 = see(b), mid = see(at(b, 0.5)), late = see(at(b, 0.9));
  assert.equal(day1.day, 1); assert.equal(mid.day, 16); assert.equal(late.day, 28);
  assert.equal(day1.now.served, 0); assert.ok(mid.now.served > 0 && late.now.served >= mid.now.served);
  assert.ok(late.now.left <= mid.now.left && mid.now.left <= day1.now.left);
  assert.deepEqual(day1.end, mid.end, 'where the month ends does not change by watching it');
  assert.ok(['demand', 'dispatch', 'stock'].includes(mid.now.bound));
  assert.deepEqual(mid.moves.map((m: any) => m.id), ['stock', 'shift', 'near']);
  assert.ok(mid.moves.every((m: any) => m.n && m.d && !m.done && m.lock === ''));
  assert.equal(see(shop('coffee')), null, 'only the dark store, so far');
});
test('a move costs what it says, once, and the month ends on what was done', () => {
  const b = at(book(shop(), 'lean'), 0.3), info = see(b), cost = info.moves.find((m: any) => m.id === 'stock').fee;
  assert.ok(cost > 0);
  const r = act(b, { type: 'storeMove', id: 'stock', i: b.mi });
  assert.equal(r.error, undefined);
  /* the clock moves a little with every move, so compare with the move that costs no money, made at the same moment */
  const free0 = act(b, { type: 'storeMove', id: 'near', i: b.mi }).state;
  assert.equal(Math.round(free0.cash - r.state.cash), cost);
  assert.deepEqual(r.state.industry.order.live, [{ id: 'stock', t: 0.3 }]);
  const after = see(r.state);
  assert.ok(after.end.left + after.end.served > info.end.left + info.end.served, 'more baskets in the month');
  assert.equal(after.moves.find((m: any) => m.id === 'stock').done, true);
  const again = act(r.state, { type: 'storeMove', id: 'stock', i: b.mi });
  assert.ok(again.error); assert.deepEqual(again.state.industry.order.live, r.state.industry.order.live);
  const tired = act(b, { type: 'storeMove', id: 'shift', i: b.mi });
  assert.equal(tired.error, undefined); assert.ok(tired.state.morale < b.morale, 'extra shifts tire the team');
  const free = act(b, { type: 'storeMove', id: 'near', i: b.mi });
  assert.equal(free.error, undefined); assert.equal(see(b).moves.find((m: any) => m.id === 'near').fee, 0);
});
test('a move is refused with nothing booked, for another month, in another business, or without the money', () => {
  const s = shop();
  assert.ok(act(s, { type: 'storeMove', id: 'stock', i: s.mi }).error);
  const b = at(book(s), 0.4);
  assert.ok(act(b, { type: 'storeMove', id: 'stock', i: b.mi + 1 }).error);
  assert.ok(act(b, { type: 'storeMove', id: 'bribe', i: b.mi }).error);
  const poor = { ...structuredClone(b), cash: 10 };
  const r = act(poor, { type: 'storeMove', id: 'stock', i: b.mi });
  assert.ok(r.error); assert.equal(r.state.industry.order.live, undefined);
  assert.equal(act(poor, { type: 'storeMove', id: 'near', i: b.mi }).error, undefined, 'the move that costs no money can still be made');
  const coffee = shop('coffee');
  assert.ok(act(coffee, { type: 'storeMove', id: 'stock', i: coffee.mi }).error);
});
test('at the month’s end the store is settled on the month as it went', () => {
  const close = (s: any) => X.act({ ...s, pending: null }, { type: 'endMonth' }, s.ts + 1500).state;
  const b = at(book(shop(), 'lean'), 0.2);
  const plain = close(b), moved = close(act(b, { type: 'storeMove', id: 'stock', i: b.mi }).state);
  assert.ok(plain.industry.last && moved.industry.last && !moved.industry.order);
  const delivered = (s: any) => +/^(\d+)\//.exec(s.industry.last.summary)![1];
  X.bindView(b); const before = X.storeInfo();
  if (before.end.missed > 0 && before.now.bound !== 'dispatch') assert.ok(delivered(moved) > delivered(plain), `${moved.industry.last.summary} | ${plain.industry.last.summary}`);
  else assert.ok(delivered(moved) >= delivered(plain));
  assert.equal(delivered(plain), before.end.served, 'the store’s own forecast of the month is what it settles on');
});

/* ---- what shows from outside ---- */
test('the store shows a sign when its shelves are about to empty or have, and only while buying more is still open', () => {
  const b = { n: 100, demand: 120, stock: 60, through: 150 }; // shelves empty half-way: day 16
  const at2 = (t: number, m: Move[] = []) => alarm(run(b, m, t), t, m);
  assert.equal(at2(0.1), null, 'twelve days ahead: nothing yet');
  assert.equal(at2((16 - SOON - 2) / 30), null);
  assert.deepEqual(at2((16 - SOON) / 30), { k: 'soon', day: 16 });
  assert.deepEqual(at2(0.45), { k: 'soon', day: 16 });
  assert.deepEqual(at2(0.6), { k: 'empty' });
  assert.equal(at2(0.99), null, 'on the last day there is nothing left to do about it');
  assert.equal(at2(1), null);
  const bought: Move[] = [{ id: 'stock', t: 0.4 }];
  assert.equal(at2(0.45, bought), null); assert.equal(at2(0.9, bought), null, 'bought once: nothing more to decide about the shelves, even if they empty again');
  assert.deepEqual(at2(0.45, [{ id: 'shift', t: 0.1 }]), { k: 'soon', day: 16 }, 'another move does not quieten it');
  const plenty = { n: 100, demand: 120, stock: 500, through: 60 };
  for (const t of [0, 0.3, 0.6, 0.95]) assert.equal(alarm(run(plenty, [], t), t, []), null, 'riders being the limit is not a sign outside');
  const none = { n: 100, demand: 100, stock: 0, through: 100 };
  assert.deepEqual(alarm(run(none, [], 0.2), 0.2, []), { k: 'empty' });
});
test('in a company the works building wears the sign, with what is happening today, and takes it off when stock is bought', () => {
  const b = book(shop(), 'lean');
  const works = (s: any) => (X.bindView(s), X.worksInfo());
  assert.equal(works(b).sign, 'booked'); assert.equal(works(b).now, '');
  const info = see(at(b, 0.5)), outDay = info.now.outByDay;
  assert.ok(outDay, 'a small batch runs out before the month does in this company');
  const near = at(b, (outDay - 3) / 30), w = works(near);
  assert.equal(w.sign, 'short'); assert.equal(w.now, `Shelves empty by day ${outDay}`);
  const early = at(b, Math.max(0, (outDay - SOON - 3) / 30));
  assert.equal(works(early).sign, 'booked');
  const empty = at(b, Math.min(0.95, (outDay + 1) / 30));
  if (see(empty).now.bound === 'stock') { assert.equal(works(empty).sign, 'short'); assert.equal(works(empty).now, 'The shelves are empty'); }
  const after = act(near, { type: 'storeMove', id: 'stock', i: near.mi }).state;
  assert.equal(works(after).sign, 'booked'); assert.equal(works(after).now, '');
  const coffee = shop('coffee'); X.bindView(coffee);
  assert.notEqual(X.worksInfo()?.sign, 'short');
});
