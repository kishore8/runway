import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T = E as any;
const T0 = 1_800_000_000_000;

function hq() {
  let s: any = E.newGame({ name: 'Asha Rao', co: 'Jhatpat', city: 'Mumbai', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state;
  s.cash = 5e8;
  let now = T0;
  const settle = () => { for (let k = 0; k < 8 && s.pending; k++) { const p = s.pending; s = E.act(s, p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : p.k === 'event' ? { type: 'ev', i: p.e.c.findIndex((c: any) => !c.sell) } : { type: 'dismiss' }, now).state; } };
  const months = (n: number) => { for (let t = 0; t < n * 120; t += 5) { now += 5000; settle(); s = E.advance(s, now).state; } settle(); };
  return { get s() { return s; }, set s(v) { s = v; }, months };
}

test('every month in the books adds up: start + profit + funding - repayments = end', () => {
  const g = hq();
  g.months(6);
  const ms = g.s.fin.months.filter((m: any) => m.start != null);
  assert.ok(ms.length >= 4);
  for (const r of ms) {
    const calc = r.start + r.rev - r.sal - r.ops + r.other - r.tax + r.fund - r.debt;
    assert.ok(Math.abs(calc - r.end) <= 2, `${r.m}: ${calc} vs ${r.end}`);
    // profit: buildings and land are spread over 5 years (depreciation), not counted when bought
    // working capital (customers yet to pay, stock) and unpaid bills move cash but are not profit
    assert.equal(r.pbt, r.rev - r.sal - r.ops + r.other + (r.capex || 0) - (r.bs || 0) - (r.dep || 0));
    assert.equal(r.net, r.pbt - r.tax);
  }
});

test('cutting costs changes costs by what it says', () => {
  const g = hq(); g.months(2);
  let s = g.s; E.bindView(s);
  const lev = s.lev || (s.lev = { price: 1, disc: 0, budget: 0, mix: [40, 30, 30] });
  lev.budget = 1_000_000;
  s = T._test.apply(s, { budgetPct: -40 });
  assert.equal(s.lev.budget, 600_000, 'marketing cut by exactly 40%');

  const p0 = E.payroll();
  s = T._test.apply(s, { salPct: -30 });
  assert.ok(Math.abs(E.payroll() - p0 * 0.7) <= 2, 'salaries cut by 30%');
  s.salCut = null;

  const o0 = T._test.opsCost() - s.lev.budget;
  s = T._test.apply(s, { opsPct: -10 });
  const o1 = T._test.opsCost() - s.lev.budget;
  assert.ok(o1 < o0 && Math.abs(o1 - o0 * 0.9) / o0 < 0.02, `running costs down 10%: ${o0} -> ${o1}`);
});

test('a 20% layoff cuts payroll by about 20%, including the wider team', () => {
  const g = hq(); g.months(3);
  let s = g.s; s.staff = { ...(s.staff || {}), eng: 6, rep: 4, sup: 3, mkt: 2 }; E.bindView(s);
  const p0 = E.payroll();
  s = T._test.apply(s, { layoff: 20 });
  const p1 = E.payroll();
  assert.ok(p1 < p0 * 0.86 && p1 > p0 * 0.6, `payroll ${p0} -> ${p1}`);
});

test('equity money from a story choice is funding, not profit', () => {
  const g = hq(); g.months(1);
  let s = g.s; E.bindView(s);
  const r0 = s.fin.cur.raised;
  s = T._test.apply(s, { cashPct: 20, own: -5 });
  assert.ok(s.fin.cur.raised > r0, 'counted as funding');
});

test('a one-off order adds exactly units x price to revenue and cash', () => {
  const g = hq(); g.months(2);
  let s = g.s; E.bindView(s);
  const price = T.unitPrice(), c0 = s.cash, r0 = s.fin.cur.sale || 0;
  s = T._test.apply(s, { sale: 200 });
  assert.equal(s.cash - c0, 200 * price, 'cash up by 200 x price');
  assert.equal((s.fin.cur.sale || 0) - r0, 200 * price, 'recorded as sales this month');
  g.s = s; g.months(1);
  const last = g.s.fin.months[g.s.fin.months.length - 1];
  const calc = last.start + last.rev - last.sal - last.ops + last.other - last.tax + last.fund - last.debt;
  assert.ok(Math.abs(calc - last.end) <= 2, 'books still add up with the order in revenue');
});
