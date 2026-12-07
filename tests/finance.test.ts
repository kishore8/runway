import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../lib/engine/finance.ts';

test('leverage stays inside 0.05–0.85', () => {
  assert.equal(F.exitLeverage({ runwayMonths: 0, momentum: -0.5, liveOffers: 0, hype: 0 }), 0.2);
  assert.equal(F.exitLeverage({ runwayMonths: 99, momentum: 1, liveOffers: 3, hype: 100 }), 0.85);
  const weak = F.exitLeverage({ runwayMonths: 3, momentum: 0, liveOffers: 1, hype: 10 });
  const strong = F.exitLeverage({ runwayMonths: 18, momentum: 0.08, liveOffers: 2, hype: 60 });
  assert.ok(strong > weak + 0.2, `${strong} vs ${weak}`);
});

test('counter odds: a harder ask is riskier', () => {
  const soft = F.counterOdds(0.5, 1), hard = F.counterOdds(0.5, 2);
  assert.ok(hard.pAgree < soft.pAgree && hard.pWalk > soft.pWalk && hard.ask > soft.ask);
  assert.equal(F.counterResult(0, soft), 'agreed');
  assert.equal(F.counterResult(soft.pAgree + soft.pWalk / 2, soft), 'walked');
  assert.equal(F.counterResult(0.999, soft), 'bump');
  assert.equal(F.counteredValue(1000, 'agreed', soft), 1100);
  assert.equal(F.counteredValue(1000, 'agreed', hard), 1250);
  assert.equal(F.counteredValue(1000, 'bump', hard), 1040);
  assert.equal(F.counteredValue(1000, 'walked', hard), 1000);
});

test('earn-out parts add up to the headline price', () => {
  for (const [v, e] of [[1_000_001, 0.2], [777, 0], [5e8, 0.33]] as const) {
    const s = F.earnoutSplit(v, e);
    assert.equal(s.upfront + s.earnout, v);
  }
});

test('ops lines always add up', () => {
  for (const [ops, mk] of [[100_000, 30_000], [99_999, 0], [5_000, 9_000], [1, 0.4]] as const) {
    const s = F.splitOps(ops, mk);
    assert.equal(s.marketing + s.infra + s.office + s.admin, ops);
    assert.ok(s.marketing <= ops);
  }
});

test('other movement balances the month', () => {
  const p = { cash: 1_250_000, start: 1_000_000, raised: 500_000, debtPaid: 50_000, ebitda: -200_000 };
  const other = F.otherMovement(p);
  assert.equal(p.start + p.raised + p.ebitda + other - p.debtPaid, p.cash);
});

test('year-end tax carries losses forward', () => {
  assert.deepEqual(F.yearEndTax(-300, 100, 0.25), { taxable: 0, tax: 0, lossCarried: 400 });
  assert.deepEqual(F.yearEndTax(1000, 400, 0.25), { taxable: 600, tax: 150, lossCarried: 0 });
  assert.deepEqual(F.yearEndTax(200, 400, 0.25), { taxable: 0, tax: 0, lossCarried: 200 });
});
