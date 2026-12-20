import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SO from '../lib/engine/standing.ts';
import * as E from '../lib/engine/core.ts';

test('an order is off, or keeps 6, 9 or 12 months of cash', () => {
  assert.deepEqual([...SO.FLOORS], [0, 6, 9, 12]);
  assert.equal(SO.floorOf(9), 9); assert.equal(SO.floorOf('12'), 12); assert.equal(SO.floorOf(0), 0);
  assert.equal(SO.floorOf(7), null); assert.equal(SO.floorOf(undefined), null);
});

test('a spend fits only if the months of cash are still there afterwards, counting the new salary', () => {
  assert.equal(SO.fits({ cash: 10e6, cost: 1e6, burn: 1e6, floor: 9 }), true);
  assert.equal(SO.fits({ cash: 10e6, cost: 1e6, burn: 1e6, floor: 12 }), false);
  assert.equal(SO.fits({ cash: 10e6, cost: 1e6, burn: 1e6, addBurn: 0.2e6, floor: 9 }), false, 'the salary counts');
  assert.equal(SO.fits({ cash: 10e6, cost: 11e6, burn: 0, floor: 6 }), false, 'never more than there is');
  assert.equal(SO.fits({ cash: 10e6, cost: 1e6, burn: 0, floor: 6 }), true, 'a company in profit can afford it');
  assert.equal(SO.fits({ cash: 10e6, cost: 1e6, burn: 1e6, floor: 0 }), false, 'an order that is off allows nothing');
});

test('a waiting order is mentioned once in six months', () => {
  assert.equal(SO.shouldTell(null, 'hireCash', 10), true);
  assert.equal(SO.shouldTell({ told: { hireCash: 10 } }, 'hireCash', 13), false);
  assert.equal(SO.shouldTell({ told: { hireCash: 10 } }, 'hireCash', 16), true);
  assert.equal(SO.shouldTell({ told: { hireCash: 10 } }, 'buildCash', 11), true, 'each kind on its own clock');
});

/* ---- through the engine ---- */
const X = E as any, T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.pending = null; s.cash = 900_000_000; s.hype = 95; s.morale = 95; s.goal = 3; Object.assign(s, o); E.bindView(s); return s;
}
const order = (s: any, id: string, p: number) => { const r = E.act(s, { type: 'orders', id, p } as any, T0 + 1000); return { s: r.state as any, error: r.error }; };

test('orders are set by the founder and nothing else: a bad floor or kind is refused', () => {
  let { s, error } = order(campus(), 'hire', 9);
  assert.equal(error, undefined); assert.equal(s.orders.hire, 9);
  E.bindView(s); assert.deepEqual(X.ordersInfo(), { hire: 9, build: 0, floors: [0, 6, 9, 12] });
  assert.ok(order(s, 'hire', 7).error); assert.ok(order(s, 'fire', 6).error);
  ({ s } = order(s, 'hire', 0)); assert.equal(s.orders.hire, 0);
});

test('with an order on, the role the company is short of gets an offer, with no prompt and no toast', () => {
  const s = campus({ users: 60_000 }); // far more customers than support can cover
  const need = X.needs().find((x: any) => x.k === 'r');
  assert.ok(need, 'the company says it needs someone');
  s.orders = { hire: 6 }; E.bindView(s);
  const cash0 = s.cash; let tries = 0;
  // a candidate can say no; the order tries again the next month
  for (; tries < 12 && !s.pend.length; tries++) { s.hireCd = {}; s.mi = (s.mi || 0) + 1; X.ordersNow(); }
  assert.ok(s.pend.length >= 1, 'an offer went out'); assert.equal(s.pend[0].r, need.t);
  assert.ok(s.cash < cash0, 'the hiring fee was paid');
  assert.ok((s.log || []).some((l: any) => /^Standing order: .*An offer has gone out/.test(l.m)), 'the feed says why');
});

test('with the order off, or the cash too thin, nothing is hired and the founder is told once', () => {
  let s = campus({ users: 60_000 });
  X.ordersNow(); assert.equal(s.pend.length, 0, 'no order, no hire');
  s = campus({ users: 60_000, cash: 300_000 }); s.orders = { hire: 12 }; E.bindView(s);
  X.ordersNow(); X.ordersNow();
  assert.equal(s.pend.length, 0);
  assert.equal((s.log || []).filter((l: any) => /Standing order waiting: hiring/.test(l.m)).length, 1, 'said once, not every month');
});

test('an upgrade order raises the building the company has outgrown, and leaves new buildings to the founder', () => {
  const s = campus(); s.orders = { build: 6 };
  const hq = s.b.find((b: any) => b.t === 'hq'); hq.lvl = 6;
  E.bindView(s); s.users = Math.round(X.cap() * 0.95); E.bindView(s); // nearly full
  const need = X.needs().find((x: any) => x.k === 'b');
  assert.ok(need, 'the company says it is full');
  const cash0 = s.cash; X.ordersNow();
  const has = s.b.some((b: any) => b.t === need.t && b.lvl);
  if (has) { assert.ok(s.cash < cash0, 'the upgrade was paid for'); assert.ok((s.log || []).some((l: any) => /^Standing order: .*being upgraded/.test(l.m))); const c1 = s.cash; X.ordersNow(); assert.equal(s.cash, c1, 'one builder, one upgrade at a time'); }
  else { assert.equal(s.cash, cash0); assert.ok((s.log || []).some((l: any) => /a new building is yours to place/.test(l.m)), 'a building that does not exist yet is not placed for you'); }
});

test('an upgrade nobody asked for goes through only when it is a modest spend', () => {
  assert.equal(SO.modest(2e6, 10e6), true);
  assert.equal(SO.modest(3e6, 10e6), false);
  assert.equal(SO.modest(1e6, 0), false);
});
