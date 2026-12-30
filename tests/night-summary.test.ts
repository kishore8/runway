import test from 'node:test';
import assert from 'node:assert/strict';
import { nightSummary } from '../lib/night-summary.ts';

test('the scene follows the save, including a cash crunch after growth', () => {
  const view = (phase = 'garage', team = 0, listed = false, m = 5) =>
    nightSummary({ phase, listed, month: 13 }, '₹1L', team, { k: 'burn', m });
  assert.equal(view().scene, 'garage');
  assert.equal(view('garage', 1).scene, 'team');
  assert.equal(view('hq', 30).scene, 'growth');
  assert.equal(view('hq', 30, true).scene, 'hq');
  assert.equal(view('hq', 30, true, 1).scene, 'late');
  assert.equal(view().year, 2);
});

test('only outstanding decisions count and a profitable business has no countdown', () => {
  const s = { month: 9, inbox: [{ c: [1], ans: 0 }, { c: [1], exp: 2 }, { c: [1], res: true }, { c: [1] }] };
  const copy = JSON.stringify(s);
  const out = nightSummary(s, '₹1L', 2, { k: 'profit', m: 99 });
  assert.equal(out.update, 'One decision in your inbox.');
  assert.equal(out.runway, 'Profitable');
  assert.equal(JSON.stringify(s), copy);
});
