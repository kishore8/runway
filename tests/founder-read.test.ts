// The founder's profile loads in one database read (it was six in a row, on every /api/me and every new game).
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
const { founder } = await import('../lib/game/endless.ts');

const profile = { id: 'u1', rep: 120, runs: 3, best_ending: 'acq', lessons: ['cash'], best_goal: 2, dna: [{ co: 'Kite' }], pledge: 'nolayoff', crew: [{ n: 'Meera' }], album: [{ id: 'a' }], earned: 5, badges: ['first'] };
const reads = () => db.calls.filter((q) => q.table === 'profiles').length;
const seen = (f: any) => ({ rep: f.rep, runs: f.runs, best: f.best, lessons: f.lessons, bestGoal: f.bestGoal, dna: f.dna.length, pledge: f.pledge, crew: f.crew.length, album: f.album.length, earned: f.earned, badges: f.badges });
const want = { rep: 120, runs: 3, best: 'acq', lessons: ['cash'], bestGoal: 2, dna: 1, pledge: 'nolayoff', crew: 1, album: 1, earned: 5, badges: ['first'] };

test('one read gives everything', async () => {
  db.reset(); db.rows('profiles').push({ ...profile });
  assert.deepEqual(seen(await founder('u1')), want);
  assert.equal(reads(), 1);
});

test('a missing column only loses that group', async () => {
  db.reset(); db.rows('profiles').push({ ...profile });
  db.fail = (q) => (q.table === 'profiles' && /crew/.test(q.cols) ? 'column profiles.crew does not exist' : null);
  assert.deepEqual(seen(await founder('u1')), { ...want, crew: 0 });
});

test('a player with no profile yet starts from zero', async () => {
  db.reset();
  const f = await founder('u1');
  assert.deepEqual([f.rep, f.runs, f.best, f.crew, f.earned], [0, 0, null, [], 0]);
});
