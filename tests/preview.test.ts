import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as PV from '../lib/engine/preview.ts';

const W: PV.Words = { money: (n) => '₹' + Math.round(n).toLocaleString('en-IN'), users: 'customers' };

test('a spend shows its price, the cash left after bills, and what it is for', () => {
  const p = PV.preview({ fx: { cash: -500_000, usersPct: 8, hype: 6 }, cashNow: 4_000_000, burn: 200_000 }, W);
  assert.equal(p.spend, 500_000); assert.equal(p.after, 3_500_000); assert.equal(p.months, null);
  assert.equal(p.up, 'customers ↑↑'); assert.equal(p.down, ''); assert.equal(p.weeks, 11);
  assert.equal(PV.line(p, W), 'Spend ₹5,00,000 (11 weeks of runway) · ₹35,00,000 left after bills · For: customers ↑↑');
});

test('under six months of cash, the months are shown', () => {
  const p = PV.preview({ fx: { cash: -500_000, hype: 4 }, cashNow: 1_000_000, burn: 250_000 }, W);
  assert.equal(p.months, 2);
  assert.match(PV.line(p, W), /left after bills \(2 months\)/);
});

test('a choice that costs more than there is says by how much', () => {
  const p = PV.preview({ fx: { cash: -500_000 }, cashNow: 200_000 }, W);
  assert.equal(p.after, -300_000);
  assert.match(PV.line(p, W), /₹3,00,000 more than you have after bills/);
});

test('a delayed consequence is shown as a risk that can be headed off', () => {
  const p = PV.preview({ fx: { cash: -500_000, usersPct: 6 }, cashNow: 4_000_000, read: { factors: [{ id: 'weak-product', m: 0.8, why: 'the product lets new customers down' }], echoes: [{ id: 'refunds' }] } }, W);
  assert.equal(p.preventable, true);
  assert.match(p.down, /refunds later, unless the product is fixed first/);
});

test('with no follow-up planted, the risk is the thing dragging the result down today', () => {
  const p = PV.preview({ fx: { cash: -500_000, usersPct: 6 }, cashNow: 4_000_000, read: { factors: [{ id: 'rival-strong', m: 0.85, why: 'Zipto answered with offers of its own' }, { id: 'season-up', m: 1.12, why: 'it ran in the festive season' }], echoes: [] } }, W);
  assert.equal(p.down, 'Zipto answered with offers of its own'); assert.equal(p.preventable, false);
  assert.equal(p.because, 'it ran in the festive season');
  assert.match(PV.line(p, W), /For: customers ↑↑ \(it ran in the festive season\)/);
});

test('a bet shows the most it can cost, what winning brings and what losing takes', () => {
  const p = PV.preview({ win: { cash: -200_000, usersPct: 15 }, lose: { cash: -600_000, morale: -6 }, cashNow: 3_000_000 }, W);
  assert.equal(p.spend, 600_000); assert.equal(p.upTo, true);
  assert.equal(p.up, 'customers ↑↑↑'); assert.equal(p.down, 'morale ↓↓');
  assert.match(PV.line(p, W), /^Up to ₹6,00,000/);
});

test('the first thing named is the one a founder would name: equity before morale, revenue before hype', () => {
  assert.equal(PV.worst({ own: -5, morale: -3 }, W), 'you give up 5% of your stake');
  assert.equal(PV.best({ hype: 9, mrrPct: 3 }, W), 'revenue ↑');
  assert.equal(PV.worst({ layoff: 1 }, W), 'people lose their jobs');
  assert.equal(PV.best({}, W), ''); assert.equal(PV.worst(null, W), '');
});

test('the preview shows direction and rough size, never the exact number', () => {
  assert.equal(PV.arrows('morale', -3), '↓'); assert.equal(PV.arrows('morale', -10), '↓↓'); assert.equal(PV.arrows('morale', 20), '↑↑↑');
  const p = PV.preview({ fx: { usersPct: 7, morale: -10 }, cashNow: 1_000_000 }, W);
  assert.doesNotMatch(PV.line(p, W), /\d+%|\+\d|-\d/);
});

test('a free choice with nothing to show has an empty line', () => {
  const p = PV.preview({ fx: {}, cashNow: 100 }, W);
  assert.equal(PV.line(p, W), '');
});

/* ---- through the engine ---- */
const E: any = await import('../lib/engine/core.ts');
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: 1_800_000_000_000, demo: true } as any).state;
  s.phase = 'hq'; s.cash = 20_000_000; Object.assign(s, o); E.bindView(s); return s;
}

test('the engine previews a real choice against the real company, and changes nothing', () => {
  const s = campus({ users: 60_000 }); // far more customers than support can cover
  const before = JSON.stringify(s);
  const p = E.choicePreview({ l: 'Spend ₹5 lakh on marketing', fx: { cash: -500_000, usersPct: 8, hype: 6 } });
  assert.equal(p.spend, 500_000); assert.equal(p.after, 19_500_000);
  assert.match(p.up, /customers|users/);
  assert.match(p.down, /unless/, 'a stretched company is warned before it spends, with the way to head it off'); assert.equal(p.preventable, true);
  assert.ok(p.text.includes('Spend'));
  assert.equal(JSON.stringify(s), before, 'looking is free');
});

test('overdue bills come out of the cash a choice can use', () => {
  campus({ ap: 5_000_000 });
  assert.equal(E.choicePreview({ l: 'Pay', fx: { cash: -1_000_000 } }).after, 14_000_000);
});

test('endings, the board vote and hiring keep their own words', () => {
  campus();
  for (const c of [{ l: 'Sell', sell: 1e9 }, { l: 'Fight', fight: 1 }, { l: 'List', sme: 1 }, { l: 'Close', shut: 1 }, { l: 'Hire', act: 'hire', fx: { cash: -1 } }, { l: 'Nothing' }]) assert.equal(E.choicePreview(c), null, c.l);
});
