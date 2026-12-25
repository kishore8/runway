import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, pagesOf, pick, fold } from '../lib/client/company-pages.ts';

const S = (k: string, html = '<p>x</p>') => ({ k, html });
const ALL = ['advice', 'investor', 'habits', 'customers', 'skills', 'people', 'trail', 'review', 'report', 'depts'];

test('every section has exactly one page', () => {
  const placed = PAGES.flatMap((p) => [...p.has]);
  assert.deepEqual([...placed].sort(), [...ALL].sort());
  assert.equal(new Set(placed).size, placed.length);
});

test('a grown company has four pages, with the sections in page order whatever order they were built in', () => {
  const pages = pagesOf(ALL.map((k) => S(k)));
  assert.deepEqual(
    pages.map((p) => [p.k, p.sections.map((s) => s.k)]),
    [
      ['advice', ['advice', 'investor', 'customers']],
      ['people', ['people', 'skills', 'habits']],
      ['record', ['trail', 'review', 'report']],
      ['depts', ['depts']],
    ],
  );
});

test('empty sections are left out, and a page with nothing on it gets no tab', () => {
  const pages = pagesOf([
    S('advice'),
    S('investor', ''),
    S('people', ' \n'),
    S('skills', ''),
    S('habits', ''),
    S('depts'),
  ]);
  assert.deepEqual(
    pages.map((p) => [p.k, p.sections.map((s) => s.k)]),
    [
      ['advice', ['advice']],
      ['depts', ['depts']],
    ],
  );
});

test('the page asked for is shown if it exists; otherwise the first; none when there is nothing', () => {
  const pages = pagesOf([S('advice'), S('depts')]);
  assert.equal(pick(pages, 'depts')!.k, 'depts');
  assert.equal(pick(pages, 'people')!.k, 'advice');
  assert.equal(pick(pages, '')!.k, 'advice');
  assert.equal(pick([], 'depts'), null);
});

test('a long list keeps its first few in view; one leftover is not folded away', () => {
  assert.deepEqual(fold([1, 2, 3, 4, 5], 2), { shown: [1, 2], more: [3, 4, 5] });
  assert.deepEqual(fold([1, 2, 3], 2), { shown: [1, 2, 3], more: [] });
  assert.deepEqual(fold([1], 2), { shown: [1], more: [] });
  assert.deepEqual(fold([], 2), { shown: [], more: [] });
});
