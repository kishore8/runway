// The daily clean-up deletes guests who stopped playing, and only them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
const { pruneGuests } = await import('../lib/game/guests.ts');

const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
const left = () => db.users.map((u) => u.id).sort();
function seed() {
  db.reset();
  for (const id of ['idle', 'main', 'india', 'google']) db.users.push({ id, is_anonymous: id !== 'google', last_sign_in_at: ago(45), created_at: ago(45) });
  db.rows('games').push({ id: 'g1', user_id: 'main', updated_at: ago(1) }, { id: 'g2', user_id: 'idle', updated_at: ago(44) });
  db.rows('india_games').push({ id: 'i1', user_id: 'india', updated_at: ago(1) });
}

test('a guest who plays only the India game keeps their account', async () => {
  seed();
  assert.equal(await pruneGuests(), 1);
  assert.deepEqual(left(), ['google', 'india', 'main']);
});

test('nobody is deleted when their last game cannot be read', async () => {
  seed(); db.fail = (q) => (q.table === 'games' ? 'timeout' : null);
  assert.equal(await pruneGuests(), 0);
  seed(); db.fail = (q) => (q.table === 'india_games' ? 'relation "india_games" does not exist' : null);
  assert.equal(await pruneGuests(), 2, 'before migration 029 the main game alone decides');
});
