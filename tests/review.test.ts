// Company review: decisions are marked from what each option did, compared with the best option not taken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeDecision, reviewGame, optionValue } from '../lib/engine/review.ts';

const sc = { rw: 10, uv: 600, mv: 6000, hv: 2000, cm: 200000, val: 5000000 };
const choice = (me: any, alt: any[]) => ({ mi: 4, m: 5, t: 'A test: pick', k: 'ev', me, sc, alt });

test('choosing a clearly worse option is a mistake or blunder, and names the better option', () => {
  const j: any = judgeDecision(choice({ dc: 0 }, [{ l: 'Take the deal', e: '+₹8L', v: { dc: 800000 } }]));
  assert.ok(j && (j.mark === 'mistake' || j.mark === 'blunder'), JSON.stringify(j));
  assert.match(j.why, /Better: "Take the deal"/);
});

test('paying up front for something worth far more is brilliant', () => {
  const j: any = judgeDecision(choice({ dc: -80000, du: 2000 }, [{ l: 'Skip it', e: 'no change', v: { dc: 0 } }]));
  assert.equal(j.mark, 'brilliant');
});

test('options that differ mainly in morale or ownership are not judged', () => {
  assert.equal(judgeDecision(choice({ dm: 8 }, [{ l: 'Other', e: '', v: { dm: -5 } }])), null);
});

test('equity sold for cash is valued at the price of the deal', () => {
  const fair = optionValue({ dc: 2000000, own: 15 }, { ...sc, rw: 20 }), desperate = optionValue({ dc: 2000000, own: 15 }, { ...sc, rw: 3 });
  assert.ok(Math.abs(fair) < 1, 'a fair trade with plenty of runway is about neutral');
  assert.ok(desperate > fair, 'the same cash is worth more when runway is short');
});

test('timing: hiring with under 3 months of cash is a blunder, raising early is brilliant', () => {
  assert.equal((judgeDecision({ mi: 3, t: 'Hired a developer', k: 'hire', rw: 2 }) as any).mark, 'blunder');
  assert.equal((judgeDecision({ mi: 9, t: 'Seed: sold 15%', k: 'term', rw: 10 }) as any).mark, 'brilliant');
  assert.equal(judgeDecision({ mi: 9, t: 'Hired a developer', k: 'hire', rw: 20 }), null);
});

test('the review scores accuracy and keeps the key moments in game order', () => {
  const j = [
    { mi: 2, t: 'a', k: 'ev', mark: 'good', why: '' }, { mi: 5, t: 'b', k: 'ev', mark: 'blunder', why: '' },
    { mi: 3, t: 'c', k: 'ev', mark: 'brilliant', why: '' }, { mi: 8, t: 'd', k: 'ev', mark: 'mistake', why: '' },
  ];
  const r: any = reviewGame(j);
  assert.equal(r.accuracy, 50);
  assert.deepEqual(r.key.map((k: any) => k.mi), [3, 5, 8]);
  assert.equal(reviewGame([j[0]]), null, 'too few judged decisions for a review');
});
