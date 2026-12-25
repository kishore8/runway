import test from 'node:test';
import assert from 'node:assert/strict';
import { feedRows } from '../lib/client/feed-rows.ts';

const plan = (b: string) => ({ m: `New plan: price 100% of list, 0% discount, marketing ₹${b} a month.`, k: '' });

test('a run of plan changes shows the newest plan once, with how many changes it stands for', () => {
  const rows = feedRows([
    { m: 'Jun 2028: net profit ₹23.9k.', k: 'good' },
    plan('5.02L'),
    plan('4.4L'),
    plan('4.4L'),
    { m: 'Vikrant Gill reached level 2.', k: 'good' },
    plan('5L'),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.m.slice(0, 12), r.n, r.changes]),
    [
      ['Jun 2028: ne', 1, 1],
      ['New plan: pr', 1, 3],
      ['Vikrant Gill', 1, 1],
      ['New plan: pr', 1, 1],
    ],
  );
  assert.ok(rows[1].m.includes('5.02L'), 'the newest plan is the one kept (the log is newest first)');
});

test('the same line several times in a row is one row with a count, as before', () => {
  const rows = feedRows([
    { m: 'A customer left.', k: 'bad' },
    { m: 'A customer left.', k: 'bad' },
    { m: 'A customer left.', k: '' },
    { m: 'A customer left.', k: 'bad' },
  ]);
  assert.deepEqual(
    rows.map((r) => [r.k, r.n]),
    [
      ['bad', 2],
      ['', 1],
      ['bad', 1],
    ],
  );
});

test('nothing is dropped, an empty log is an empty list, and the input is not changed', () => {
  const log = [plan('1L'), { m: 'x' }, { m: 'x' }, plan('2L'), plan('3L')];
  const before = JSON.stringify(log);
  const rows = feedRows(log);
  assert.equal(
    rows.reduce((s, r) => s + r.n + r.changes - 1, 0),
    log.length,
  );
  assert.equal(JSON.stringify(log), before);
  assert.deepEqual(feedRows([]), []);
  assert.deepEqual(feedRows(undefined as any), []);
});
