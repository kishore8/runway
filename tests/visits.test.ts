// "Welcome back" is for somebody who has been away (lib/client/visits.ts). Codex's review of 2 January 2027, RW-07.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAP, KEY, returned, seen } from '../lib/client/visits.ts';
const box = (o: Record<string, string> = {}) => ({ o, getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => void (o[k] = v) });
const midnight = Date.parse('2027-01-02T00:00:00+05:30'), min = 60_000;
test('a first visit that runs past midnight, a refresh and a sign-in are not a return', () => {
  const b = box(); assert.equal(returned(b, midnight - 10 * min), false);
  for (let m = -10; m <= 30; m++) seen(b, midnight + m * min);
  assert.equal(returned(b, midnight + 31 * min), false); assert.equal(returned(b, midnight + 60 * min), false);
});
test('hours away is a return', () => { const b = box({ [KEY]: String(midnight) }); assert.equal(returned(b, midnight + GAP - 1), false); assert.equal(returned(b, midnight + GAP), true); });
test('no storage, or nonsense in it, is no return', () => {
  const no = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } } as any; assert.equal(returned(no, midnight), false); seen(no, midnight + 9e9);
  assert.equal(returned(box({ [KEY]: 'x' }), midnight), false);
});
