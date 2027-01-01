import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, pagesOf, pick } from '../lib/client/company-pages.ts';

const S = (k: string, html = '<p>x</p>') => ({ k, html });
const ALL = ['investor', 'habits', 'customers', 'skills', 'people', 'table', 'trail', 'review', 'report', 'depts'];

test('every section has exactly one page', () => {
  const placed = PAGES.flatMap((p) => [...p.has]);
  assert.deepEqual([...placed].sort(), [...ALL].sort());
  assert.equal(new Set(placed).size, placed.length);
});

test('a grown company has three pages, with the sections in page order whatever order they were built in', () => {
  const pages = pagesOf(ALL.map((k) => S(k)));
  assert.deepEqual(
    pages.map((p) => [p.k, p.sections.map((s) => s.k)]),
    [
      ['depts', ['depts', 'investor', 'customers']],
      ['people', ['table', 'people', 'skills', 'habits']],
      ['record', ['trail', 'review', 'report']],
    ],
  );
});

test('empty sections are left out, and a page with nothing on it gets no tab', () => {
  const pages = pagesOf([
    S('trail'),
    S('investor', ''),
    S('people', ' \n'),
    S('skills', ''),
    S('habits', ''),
    S('depts'),
  ]);
  assert.deepEqual(
    pages.map((p) => [p.k, p.sections.map((s) => s.k)]),
    [
      ['depts', ['depts']],
      ['record', ['trail']],
    ],
  );
});

test('the page asked for is shown if it exists; otherwise the first; none when there is nothing', () => {
  const pages = pagesOf([S('trail'), S('depts')]);
  assert.equal(pick(pages, 'record')!.k, 'record');
  assert.equal(pick(pages, 'people')!.k, 'depts');
  assert.equal(pick(pages, '')!.k, 'depts');
  assert.equal(pick([], 'depts'), null);
});
