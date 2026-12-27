// A refused AI key must not leave the game offering moves that cannot work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Key from '../lib/ai/key-guard.ts';

const T = 1_800_000_000_000;
test('a refused key counts as no key for ten minutes, then the game looks again', () => {
  assert.ok(Key.keyWorks(T));
  assert.equal(Key.noteFailure({ status: 401, message: 'invalid x-api-key' }, T), true);
  assert.equal(Key.keyWorks(T + 1000), false);
  assert.ok(Key.keyWorks(T + Key.PAUSE_MS));
});
test('a slow or busy AI is not a refused key, and a working call clears the pause', () => {
  for (const e of [{ status: 429 }, { status: 529 }, { status: 500 }, new Error('timeout'), undefined]) assert.equal(Key.noteFailure(e, T), false);
  Key.noteFailure({ status: 403 }, T);
  Key.noteSuccess();
  assert.ok(Key.keyWorks(T + 1));
});
test('a typed move is refused before it costs anything', () => {
  const src = readFileSync(new URL('../app/api/game/move/route.ts', import.meta.url), 'utf8');
  const check = src.indexOf('if (!aiEnabled())');
  assert.ok(check > 0 && check < src.indexOf('spendWildcard(user.id)'));
});
