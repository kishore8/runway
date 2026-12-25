import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, jumpRow } from '../lib/client/jump-row.ts';

const S = (k: string, html = '<p>x</p>') => ({ k, label: k.toUpperCase(), html });

test('empty sections are left out and the order is kept', () => {
  const shown = arrange([S('advice'), S('investor', ''), S('people', '  \n '), S('review'), S('depts')]);
  assert.deepEqual(
    shown.map((s) => s.k),
    ['advice', 'review', 'depts'],
  );
});

test('one section can be asked to come first; asking for one that is empty or missing changes nothing', () => {
  const all = [S('advice'), S('people'), S('depts'), S('gone', '')];
  assert.deepEqual(
    arrange(all, 'depts').map((s) => s.k),
    ['depts', 'advice', 'people'],
  );
  assert.deepEqual(
    arrange(all, 'gone').map((s) => s.k),
    ['advice', 'people', 'depts'],
  );
  assert.deepEqual(
    arrange(all, 'nope').map((s) => s.k),
    ['advice', 'people', 'depts'],
  );
});

test('a short sheet gets no jump row; a long one gets a button per section, in the order shown', () => {
  assert.deepEqual(jumpRow(arrange([S('a'), S('b'), S('c')])), []);
  const row = jumpRow(arrange([S('a'), S('b'), S('c'), S('d')], 'd'));
  assert.deepEqual(row, [
    { k: 'd', label: 'D' },
    { k: 'a', label: 'A' },
    { k: 'b', label: 'B' },
    { k: 'c', label: 'C' },
  ]);
});
