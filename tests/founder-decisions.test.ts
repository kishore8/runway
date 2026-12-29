import test from 'node:test';
import assert from 'node:assert/strict';
import { investorReview, termPressure, promiseTarget, reviewTarget } from '../lib/engine/investor-review.ts';
import { launchStep } from '../lib/engine/accounts.ts';

test('references can change the partner decision in both directions', () => {
  const review = (sat: number, score = 53) => investorReview(true, score, [{ sat }], 4, 100);
  assert.equal(review(80).references, true);
  assert.equal(review(80).partner, false);
  assert.equal(review(80, 53 + review(80).open).partner, true);
  assert.equal(review(30, 53 + review(30).open).partner, false);
  assert.equal(review(80, 25).meeting, false);
  assert.equal(investorReview(true, 53, [], 4, 4).references, false);
});

test('a product needs live demand or sufficient execution at delivery', () => {
  function ship(want: string, support = 1, quality = 1) {
    const state: any = { mi: 3, hype: 50, morale: 60, accts: [{ n: 'A', want, sat: 60 }],
      launch: { id: 'sso', at: 3, asker: 'A' } };
    const noop = () => {};
    launchStep(state, { arch: 'software', quality: () => quality, season: () => 1, eng: () => 2,
      supCov: () => support, inboxAdd: noop, usersPct: noop, vpuPct: noop, trail: noop, rival: () => false,
      rng: () => assert.fail('launch used a roll') });
    return [state.launched[0].ok, state.accts[0].want];
  }
  assert.deepEqual(ship('sso'), [1, null]);
  assert.deepEqual(ship('mobile'), [0, 'mobile']);
  assert.deepEqual(ship('sso', .2, 1.4), [0, 'sso']);
  assert.deepEqual(ship('mobile', 1, 1.25), [1, 'mobile']);
});

test('a second offer, more runway and a credible pitch shift negotiating leverage', () => {
  const base = termPressure(55, 5, 0, false, false);
  assert.ok(termPressure(55, 5, 1, false, false) < base);
  assert.ok(termPressure(55, 12, 0, false, false) < base);
  assert.ok(termPressure(80, 5, 0, true, false) < base);
  assert.ok(termPressure(55, 2, 0, false, true) > base);
});

test('the signed promise sets the deadline and the metric that counts', () => {
  const start = { burn: 900, sales: 100, churn: 8, discount: 20, concentration: .4, launches: 1, payback: 20 };
  for (const [key, months, change] of [
    ['burn', 6, { burn: 600 }], ['why_now', 12, { sales: 200 }], ['churn_hi', 6, { churn: 4 }],
    ['discount', 3, { discount: 0 }], ['concentration', 12, { concentration: .2 }],
    ['rival_knows', 6, { launches: 2 }], ['unit_bad', 12, { payback: 12 }],
  ] as const) {
    const target = promiseTarget('own_' + key, start)!;
    assert.equal(target.months, months);
    assert.equal(reviewTarget(target, start).kept, false);
    assert.equal(reviewTarget(target, { ...start, ...change }).kept, true);
  }
  assert.equal(reviewTarget(promiseTarget('own_churn_hi', start)!, { ...start, sales: 500 }).kept, false);
});
