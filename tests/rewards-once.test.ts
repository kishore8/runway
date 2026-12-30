// What an ending pays is settled once and all together (supabase/migrations/041_settle_ending.sql, lib/game/store.ts).
// The SQL itself is exercised against Postgres by scripts/ci/db-check.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, post, get, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');
const store = await import('../lib/game/store.ts');

const user = (globalThis as any).__testUser;
test.after(() => { (globalThis as any).__testUser = user; db.reset(); });
const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
let who = 0;
/** A company about to end in a sale, with things an ending pays: an achievement, a lesson card, a payout. */
async function ending() {
  db.reset();
  (globalThis as any).__testUser = { id: 'pay-' + ++who };
  assert.equal((await game.POST(post({ ...start, expectedCompany: null }))).status, 200);
  const row = db.rows('games')[0];
  const prof = db.rows('profiles')[0];
  Object.assign(prof, { badges: ['old'], lessons: [], runs: 2, rep: 10, earned: 100, best_goal: 0, album: [], crew: [], dna: [], best_ending: null, pledge: null });
  const over = { ...structuredClone(row.state), phase: 'over', end: 'acq', sold: 1e9, own: 50, peak: 5e6, ach: ['first-sale'], pbook: [{ id: 'card-1', t: 'A lesson', ti: 'Title', a: 1 }], payout: 4000, goal: 3 };
  return { row, prof, over, mine: structuredClone(row) };
}
const profileOf = (p: any) => JSON.stringify({ badges: p.badges, lessons: p.lessons, runs: p.runs, rep: p.rep, earned: p.earned, best_goal: p.best_goal, album: p.album, best_ending: p.best_ending, dna: (p.dna || []).length });

/* What the database function does, for the server's side of it: the mark and every change together, or nothing. */
const calls: any[] = [];
function withFunction(opts: { fail?: boolean } = {}) {
  calls.length = 0;
  db.rpcs.settle_ending = (a: any) => {
    calls.push(a);
    const g = db.rows('games').find((x: any) => x.id === a.p_game && x.user_id === a.p_user && x.rewards === 'due');
    if (!g) return false;
    if (opts.fail) throw new Error('connection lost');
    g.rewards = 'paid';
    const sc = db.rows('scores'), best = sc.find((x: any) => x.user_id === a.p_user);
    if (a.p_score && (!best || a.p_score.worth > best.worth || (a.p_score.worth === best.worth && a.p_score.peak_arr > best.peak_arr))) {
      if (best) Object.assign(best, a.p_score); else sc.push({ user_id: a.p_user, ...a.p_score });
    }
    const p = db.rows('profiles').find((x: any) => x.id === a.p_user);
    if (p) {
      p.runs = (p.runs || 0) + 1; p.rep = (p.rep || 0) + a.p_rep; p.earned = (p.earned || 0) + a.p_earned;
      for (const k of ['badges', 'lessons', 'best_ending', 'album', 'crew', 'dna', 'pledge']) if (k in a.p_profile) p[k] = a.p_profile[k];
      p.best_goal = Math.max(p.best_goal || 0, a.p_profile.best_goal || 0);
    }
    return true;
  };
}

test('why: paid as separate writes, one failure loses part of the payout, and nothing ever pays it later', async () => {
  const { prof, over, mine } = await ending(); // no function and no column in this database: the older writes
  db.fail = (q) => (q.table === 'games' && q.op === 'update' && q.body.rewards ? 'Could not find the \'rewards\' column of \'games\' in the schema cache' : null);
  let n = 0;
  const base = db.fail;
  db.fail = (q) => base(q) || (q.table === 'profiles' && q.op === 'update' && ++n >= 2 ? 'connection lost' : null);
  assert.equal(await store.saveGame(mine as any, over as any), true, 'the ending itself is saved');
  assert.equal(db.rows('games')[0].status, 'ended');
  assert.equal(prof.runs, 3, 'the first write landed');
  assert.deepEqual(prof.album, [], 'the lesson card did not');
  assert.equal(prof.earned, 100, 'nor what was earned');
  assert.equal(prof.rep, 10, 'nor the reputation');
  db.fail = null;
  await game.GET(get());
  assert.equal(prof.earned, 100, 'and opening the game again pays nothing: there is no record that anything is owed');
});

test('an ending is saved as due in the same write that ends the company, and paid in one call', async () => {
  const { row, prof, over, mine } = await ending();
  withFunction();
  assert.equal(await store.saveGame(mine as any, over as any), true);
  const ended = db.calls.find((q) => q.table === 'games' && q.op === 'update' && q.body.status === 'ended');
  assert.equal(ended!.body.rewards, 'due', 'one write: ended and due together');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].p_game, row.id);
  assert.equal(row.rewards, 'paid');
  assert.equal(prof.runs, 3);
  assert.equal(prof.earned, 4100);
  assert.ok(prof.rep >= 10);
  assert.deepEqual(prof.badges, ['old', 'first-sale']);
  assert.deepEqual(prof.album.map((x: any) => x.id), ['card-1']);
  assert.equal(prof.best_ending, 'acq');
  assert.equal(prof.best_goal, 3);
  assert.equal(prof.dna.length, 1);
  assert.equal(db.rows('scores')[0].worth, 5e8);
  assert.deepEqual(db.calls.filter((q) => q.table === 'profiles' && q.op === 'update' && !('streak' in q.body)).map((q) => Object.keys(q.body).join()), [], 'no separate writes of what an ending pays');
});

test('the same payout as the older writes made: both ways leave the same profile and score', async () => {
  const a = await ending();
  db.fail = (q) => (q.table === 'games' && q.op === 'update' && q.body.rewards ? 'column "rewards" of relation "games" does not exist' : null);
  await store.saveGame(a.mine as any, a.over as any);
  const scoreOf = () => { const x = db.rows('scores')[0]; return JSON.stringify([x.display_name, x.company, x.sector, x.city, x.ending, x.worth, x.peak_arr]); };
  const old = profileOf(a.prof), oldScore = scoreOf();
  const b = await ending();
  withFunction();
  await store.saveGame(b.mine as any, b.over as any);
  assert.equal(profileOf(b.prof), old);
  assert.equal(scoreOf(), oldScore);
});

test('the payout fails: the ending is still saved, nothing is half paid, and it stays due', async () => {
  const { row, prof, over, mine } = await ending();
  const before = profileOf(prof);
  withFunction({ fail: true });
  assert.equal(await store.saveGame(mine as any, over as any), true, 'the move that ended the company is not lost');
  assert.equal(row.status, 'ended');
  assert.equal(row.rewards, 'due');
  assert.equal(profileOf(prof), before);
  assert.equal(db.rows('scores').length, 0);
});

test('an ending left due is paid the next time the player opens the game, once', async () => {
  const { row, prof, over, mine } = await ending();
  withFunction({ fail: true });
  await store.saveGame(mine as any, over as any);
  withFunction();
  assert.equal((await game.GET(get())).status, 200);
  assert.equal(row.rewards, 'paid');
  assert.equal(prof.runs, 3);
  assert.equal(prof.earned, 4100);
  const paid = profileOf(prof);
  await game.GET(get());
  await game.GET(get());
  assert.equal(profileOf(prof), paid, 'opening it again pays nothing more');
  assert.equal(await store.settle((globalThis as any).__testUser.id, row.id, over as any), 'already');
});

test('an ending left due is paid before a new company reads the profile', async () => {
  const { row, prof, over, mine } = await ending();
  withFunction({ fail: true });
  await store.saveGame(mine as any, over as any);
  withFunction();
  assert.equal((await game.POST(post({ ...start, co: 'Second', expectedCompany: null }))).status, 200);
  assert.equal(row.rewards, 'paid');
  assert.equal(prof.runs, 3);
});

test('a company that was abandoned, or ended before this, owes nothing and is left alone', async () => {
  const { row, prof } = await ending();
  withFunction();
  Object.assign(row, { status: 'ended', ending: 'abandoned' });
  const before = profileOf(prof);
  assert.equal(await store.settlePending((globalThis as any).__testUser.id), 0);
  assert.equal(calls.length, 0);
  assert.equal(profileOf(prof), before);
});

test('a database without the column or the function: the ending is saved and paid the older way', async () => {
  const { row, prof, over, mine } = await ending();
  db.fail = (q) => (q.table === 'games' && q.op === 'update' && q.body.rewards ? 'Could not find the \'rewards\' column of \'games\' in the schema cache' : null);
  assert.equal(await store.saveGame(mine as any, over as any), true);
  assert.equal(row.status, 'ended');
  assert.equal(row.rewards, undefined);
  assert.equal(prof.runs, 3);
  assert.equal(prof.earned, 4100);
});

test('an ordinary save is untouched: no rewards column is written for a company that is still going', async () => {
  const { row, mine } = await ending();
  assert.equal(await store.saveGame(mine as any, structuredClone(mine.state)), true);
  const q = db.calls.filter((c) => c.table === 'games' && c.op === 'update').pop()!;
  assert.ok(!('rewards' in q.body));
  assert.equal(row.rewards, undefined);
});

test('the migration: the mark and every write are inside one function, and only the server may call it', () => {
  const sql = readFileSync(new URL('../supabase/migrations/041_settle_ending.sql', import.meta.url), 'utf8');
  const body = sql.slice(sql.indexOf('as $$'), sql.lastIndexOf('end $$'));
  assert.match(body, /update public\.games set rewards = 'paid' where id = p_game and user_id = p_user and rewards = 'due'/);
  assert.match(body, /if not found then return false/);
  assert.match(body, /insert into public\.scores/);
  assert.match(body, /update public\.profiles/);
  assert.match(sql, /revoke all on function public\.settle_ending\([^)]*\) from public, anon, authenticated/);
  const check = readFileSync(new URL('../scripts/ci/db-check.sql', import.meta.url), 'utf8');
  assert.match(check, /an ending was paid twice/, 'CI runs the function against Postgres');
  assert.match(check, /a failed payout left something half done/);
});
