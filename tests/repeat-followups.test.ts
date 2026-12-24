import { test } from 'node:test';
import assert from 'node:assert/strict';
import { again, settle, type Situation } from '../lib/engine/context.ts';

const base: Situation = { mi: 30, cash: 1e8, runway: 12, morale: 60, heads: 20, marketers: 1, fired: 0, care: 0.5, quality: 1, full: 0.8, support: 0.34, hype: 40, rival: 0.3, rivalName: 'Apnaa', season: 1, seasonName: '', promise: 0.5, recent: {}, arch: 'food' } as any;
const q = { id: 'strain' as const, at: 30, mi: 28, src: 'x', pick: 'Not yet. Keep going as we are' };

test('the same follow-up within a year gets its own headline and names what is short today', () => {
  const first = settle(q, base, { when: 'Feb 2028', U: 'customers' })!;
  const next = again(first, 3, 'strain', base);
  assert.notEqual(next.title, first.title);
  assert.match(next.text, /third time in a year/);
  assert.match(next.text, /34% of customers/);
  // the choice is quoted whole, even when its own words contain a full stop
  assert.match(next.text, /“Not yet\. Keep going as we are” when the team was already stretched\./);
});

test('the advice points at capacity when that is what is short', () => {
  const s = { ...base, support: 0.9, full: 0.99 };
  const next = again(settle(q, s, { when: 'Feb 2028', U: 'customers' })!, 2, 'strain', s);
  assert.match(next.text, /second time in a year/);
  assert.match(next.text, /99% of capacity/);
});
