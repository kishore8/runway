// Customers and revenue per customer stay believable however far the product is pushed.
// Product strength (labs, AI, engineers, product managers) used to multiply revenue per customer without limit: a late-game
// customer paid ten times the list price and a ₹1,000 crore company had two lakh customers. It now splits into a capped
// uplift per customer (at most twice the list price) and reach (more customers served and won), with the same revenue when full.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const X = E as any;
const clone = (s: any) => JSON.parse(JSON.stringify(s));
const near = (a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${msg}: ${a} vs ${b}`);
let HQ: any = null;
function hq() {
  if (HQ) return clone(HQ);
  for (const seed of [21, 22, 23, 24, 25, 26]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => { if (!HQ && s.phase === 'hq' && !s.pending && s.mi >= 14 && (s.staff?.eng || 0) >= 2) HQ = clone(s); } });
    if (HQ) break;
  }
  assert.ok(HQ, 'a software company on the campus with engineers');
  delete HQ.turf; // what districts add or take is on top of this, and has its own tests (districts-pay.test.ts)
  return clone(HQ);
}
const sc = (s: any) => X._test.scale(clone(s));
/* the same company with far more builders and labs than any real game reaches */
function pushed(s: any, eng: number) { const t = clone(s); t.staff.eng = eng; t.staff.pm = 3; for (const b of t.b) if (b.t === 'lab' || b.t === 'ai') b.lvl = 5; return t; }

test('revenue per customer never passes twice the list price, however strong the product', () => {
  const s = hq();
  for (const eng of [0, 5, 20, 60, 200]) {
    const p = sc(pushed(s, eng));
    assert.ok(p.up <= 2 && p.up >= 1, `uplift stays between 1x and 2x with ${eng} engineers (got ${p.up})`);
    near(p.per, p.list * p.up * p.price, .01, `revenue per customer is list price x uplift x your price setting with ${eng} engineers`);
    near(p.up * p.reach, p.ps, 1e-9, 'uplift x reach is product strength');
  }
  assert.ok(sc(pushed(s, 200)).ps > 10, 'the test really pushes product strength past ten');
});

test('a stronger product earns the same when full as it always did: the rest arrives as more customers', () => {
  const s = hq(), a = sc(pushed(s, 5)), b = sc(pushed(s, 40));
  near((b.cap * b.list * b.up) / (a.cap * a.list * a.up), b.ps / a.ps, .01, 'full-capacity revenue grows in step with product strength');
  assert.ok(b.cap > a.cap * 1.5, 'capacity grows with reach');
  assert.ok(b.cac < a.cac, 'each customer costs less to win when the product is stronger');
});

test('new builders bring customers over the following month, not in the same instant, and losing them loses customers', () => {
  const s = hq(), now = s.ts || 1_900_000_000_000, p0 = sc(s);
  const more = clone(s); more.staff.eng = (more.staff.eng || 0) + 6;
  const r1 = E.advance(more, now, 'live').state as any, p1 = sc(r1);
  assert.ok(p1.reach > p0.reach, 'reach rose');
  assert.equal(Math.round(r1.users), Math.round(p0.users), 'nobody appears the moment the engineers join');
  near(p1.users + p1.pipe, (p0.users + p0.pipe) * p1.reach / p0.reach, .001, 'the extra customers are on their way');
  const less = clone(r1); less.staff.eng -= 6;
  const r2 = E.advance(less, now, 'live').state as any, p2 = sc(r2);
  near(p2.users, p0.users, .001, 'builders who join and leave in the same month cost no customers');
  near(p2.users + p2.pipe, p0.users + p0.pipe, .001, 'and the ones who were on their way stop coming');
  const fewer = clone(s); fewer.staff.eng = 0;
  const p3 = sc(E.advance(fewer, now, 'live').state);
  assert.ok(p3.reach < p0.reach);
  near(p3.users + p3.pipe, (p0.users + p0.pipe) * p3.reach / p0.reach, .001, 'when the builders you had go, the customers they could serve go too');
});

test('a campus game saved before the rescale opens with the same revenue and the same ratios, just counted in real customers', () => {
  const s = hq(), p = sc(s);
  assert.ok(p.reach > 1.05, 'the saved company has some reach');
  const old = clone(s); delete old.rs; delete old.gP; old.users = s.users / p.reach; if (old.pipeU) old.pipeU = old.pipeU / p.reach;
  const mo = old.fin.months.length; for (const m of old.fin.months) if (m.pr) m.users = m.users / p.reach;
  const r = E.advance(old, s.ts, 'live').state as any, q = sc(r);
  near(q.users, p.users, .001, 'customers come back in real units');
  near(q.mrr, p.mrr, .001, 'revenue does not move');
  near(q.sup, p.sup, .001, 'support cover does not move');
  near(q.users / q.cap, p.users / p.cap, .001, 'how full the company is does not move');
  assert.equal(r.fin.months.length, mo, 'history keeps every month');
  const again = E.advance(r, s.ts, 'live').state as any;
  assert.equal(Math.round(again.users), Math.round(r.users), 'opening it a second time changes nothing');
});

test('the payroll list adds up, and the headcount counts everyone on it', () => {
  const s = pushed(hq(), 30); s.users = sc(s).cap; // a big, full company has staff beyond the people hired by name
  const P = X.payrollInfo(clone(s));
  assert.ok(P && P.rows.length > 0);
  assert.equal(P.rows.reduce((a: number, x: any) => a + x.amt, 0) + P.staff.amt + P.ai, P.total, 'roles + everyone else + AI agents = total payroll');
  assert.equal(P.people, P.heads + P.staff.k, 'people = hired by name + everyone else');
  X.bindView(clone(s)); assert.equal(P.total, X.payroll(), 'and the total is the payroll the game charges');
});
