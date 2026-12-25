import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { shockCard, hand, costMul, type Shock, type Standing } from '../lib/engine/shock.ts';
import { play } from './sim.ts';

const steel: Shock = { id: 's1', kind: 'cost_up', title: 'Steel is dearer', text: 'A new price list.', pct: 18, months: 5, sectors: ['coffee'] };
const rich: Standing = { co: 'A', users: 'customers', cash: 9e8, costs: 6e6, runway: 40, profitable: true, heads: 60, price: 1, rival: 'Dhadaak', rivalStr: 0.6, money: (n) => '₹' + n };
const poor: Standing = { ...rich, cash: 4e6, costs: 2e6, runway: 2.5, profitable: false, heads: 9 };

test('a company in a tight spot has a weaker hand and cannot buy ahead', () => {
  assert.ok(hand(rich) > hand(poor) + 0.25);
  const L = (w: Standing) => shockCard(steel, w).c.map((c: any) => c.l).join(' | ');
  assert.match(L(rich), /Buy ahead/);
  assert.doesNotMatch(L(poor), /Buy ahead/);
  assert.match(L(poor), /in a hurry/);
});

let saved: any = null;
play(502, 'diligent', 'coffee', 'Hyderabad', 2026, 'in', undefined, { site: 1, hire: 0, hold: true, maxMi: 26, onStep: (s: any) => { if (s.phase === 'hq' && s.mi >= 18 && !s.pending && !s.pendingEv && !s.listed) saved = JSON.parse(JSON.stringify(s)); } });
const now = () => saved.ts + 1000;

test('the news arrives once, only in its trade, and never replaces an open decision', () => {
  assert.ok(saved, 'a campus company to test with');
  const a = E.injectShock(saved, steel, now()).state as any;
  assert.equal(a.pending.e.title, 'Steel is dearer');
  assert.equal((E.injectShock({ ...a, pending: null } as any, steel, now()).state as any).pending, null);
  assert.equal((E.injectShock(saved, { ...steel, sectors: ['saas'] }, now()).state as any).pending, null);
  const busy = E.injectShock(a, { ...steel, id: 's2' }, now()).state as any;
  assert.equal(busy.pending.e.shock, 's1');
  assert.ok(!busy.tradeSeen.includes('s2'), 'it waits for a quiet moment');
});

test('every kind of news gives each option a pro and a con', () => {
  for (const kind of ['cost_up', 'cost_down', 'demand_up', 'demand_down'] as const) {
    const s = E.injectShock(saved, { ...steel, id: kind, kind }, now()).state as any;
    E.bindView(s);
    for (const c of s.pending.e.c) {
      const p = E.choicePreview(c), x = E.choiceSides(c, s.pending.e.c);
      assert.ok(x.pro || p?.ups.length, `${kind}: “${c.l}” has no pro`);
      assert.ok(x.con || p?.downs.length || (p?.spend || 0) > 0, `${kind}: “${c.l}” has no con`);
    }
  }
});

test('accepting costs margin for the months given, then it passes', () => {
  const s = E.injectShock(saved, steel, now()).state as any;
  const r = E.act(s, { type: 'ev', i: 0 }, now() + 1000);
  assert.equal(r.error, undefined);
  const h = (r.state as any).tradeHits[0];
  assert.deepEqual([h.pct, h.until - (r.state as any).mi], [18, 5]);
  assert.equal(costMul([h], (r.state as any).mi), 1.18);
  assert.equal(costMul([h], h.until), 1);
});

test('passing it on raises the price', () => {
  const s = E.injectShock(saved, steel, now()).state as any, i = s.pending.e.c.findIndex((c: any) => c.lev);
  const r = E.act(s, { type: 'ev', i }, now() + 1000).state as any;
  assert.ok(r.lev.price > (saved.lev?.price || 1));
});

test('the campus shows what is moving the costs, also in a company that has lived through downturns', () => {
  const s = E.injectShock({ ...saved, shocks: 3 } as any, steel, now()).state as any;
  const r = E.act(s, { type: 'ev', i: 0 }, now() + 1000).state as any;
  E.bindView(r);
  assert.deepEqual(E.shocksNow().map((x: any) => [x.n, x.pct, x.left]), [['Steel is dearer', 18, 5]]);
  E.bindView({ ...saved, shocks: 3 } as any);
  assert.deepEqual(E.shocksNow(), []);
});
