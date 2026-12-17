import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = Date.UTC(2026, 0, 5);

/* play a campus game until a borrowing card shows up (or give up), answering anything else in the way */
function untilLoanCard(loans: any[]) {
  let { state } = E.newGame({ name: 'P', co: 'LoanCo', city: 'Mumbai', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any);
  let now = T0; const act = (a: any) => { now += 1000; state = E.act(state, a, now).state; };
  for (let k = 0; k < 6 && state.pending; k++) act(state.pending.k === 'scene' && state.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
  Object.assign(state, { phase: 'hq', team: 6, users: 50, loans, nextEvent: 1e9, nextRaid: 1e9 });
  E.bindView(state); state.cash = 1000; E.bindView(state);
  for (let k = 0; k < 300; k++) {
    now += 30_000; state = E.advance(state, now).state; const p: any = state.pending;
    if (p?.k === 'event' && /Payroll is due|of cash left/.test(p.e.title)) return { s: state, e: p.e };
    if (p) act(p.k === 'event' ? { type: 'ev', i: p.e.c.findIndex((c: any) => !c.shut && !c.sell && !c.pe) } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
    if (state.phase === 'over') break;
  }
  return null;
}

test('with three loans already, lenders refuse and the card says why', () => {
  const r = untilLoanCard([{ k: 'debt', emi: 1000, left: 1e7 }, { k: 'debt', emi: 1000, left: 1e7 }, { k: 'debt', emi: 1000, left: 1e7 }]);
  assert.ok(r, 'a cash card appeared');
  assert.ok(!r!.e.c.some((c: any) => c.loan), 'no loan offered: ' + r!.e.c.map((c: any) => c.l).join(' / '));
  assert.match(r!.e.text, /Lenders said no/);
});

test('with no debt, a loan is offered and its instalment includes interest on what is still owed', () => {
  const r = untilLoanCard([]);
  assert.ok(r, 'a cash card appeared');
  const c = r!.e.c.find((c: any) => c.loan && c.loan.k === 'debt');
  assert.ok(c, 'a loan is offered');
  const { amt, emi, left } = c.loan, n = Math.round(left / emi);
  assert.ok(left > amt * 1.05 && left < amt * 1.35, `total repaid ${left} for ${amt}`);
  assert.ok(n === 12 || n === 24, `paid over ${n} months`);
});
