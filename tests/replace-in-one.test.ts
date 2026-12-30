// Starting a company over is one step: the old company is retired and the new one created together, or nothing changes.
// (supabase/migrations/040_replace_game.sql; the SQL itself is exercised against Postgres by scripts/ci/db-check.sql)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, post, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');

const user = (globalThis as any).__testUser;
test.after(() => { (globalThis as any).__testUser = user; db.reset(); });
const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
let who = 0, made = 0;
const fresh = () => { db.reset(); (globalThis as any).__testUser = { id: 'replace-' + ++who }; };
const active = () => db.rows('games').filter((g: any) => g.status === 'active');

/* What the database function does, for the server's side of it: every check first, then both changes. */
const calls: any[] = [];
function withFunction(opts: { failInsert?: string } = {}) {
  calls.length = 0;
  db.rpcs.replace_game = (a: any) => {
    calls.push(a);
    const rows = db.rows('games');
    const old = a.p_retire ? rows.filter((g: any) => g.user_id === a.p_user && g.status === 'active' && (g.slot || 'main') === a.p_slot && (!a.p_expected || g.id === a.p_expected)) : [];
    if (a.p_expected && !old.length) throw Object.assign(new Error('saved company changed'), { code: 'P0002' });
    if (opts.failInsert) throw new Error(opts.failInsert);
    if (rows.some((g: any) => g.user_id === a.p_user && g.status === 'active' && (g.slot || 'main') === a.p_slot && !old.includes(g))) throw Object.assign(new Error('duplicate key value violates unique constraint "games_one_active_slot"'), { code: '23505' });
    old.forEach((g: any) => Object.assign(g, { status: 'ended', ending: 'abandoned', ended_at: 'now', version: g.version + 1 }));
    const row = { id: 'made-' + ++made, user_id: a.p_user, state: a.p_state, company: a.p_company, sector: a.p_sector, city: a.p_city, slot: a.p_slot, season: a.p_season, team_code: a.p_team_code, status: 'active', version: 1 };
    rows.push(row);
    return { id: row.id, version: 1, status: 'active', retired: old.map((g: any) => g.id) };
  };
}

test('why: done as separate requests, a failure between them leaves the player with no company', async () => {
  fresh(); // no function in this database: the older three steps
  assert.equal((await game.POST(post({ ...start, expectedCompany: null }))).status, 200);
  const first = db.rows('games')[0];
  db.fail = (q) => (q.table === 'games' && (q.op === 'insert' || (q.op === 'update' && q.body.status === 'active')) ? 'connection lost' : null);
  const r = await json(await game.POST(post({ ...start, co: 'Second', expectedCompany: first.id })));
  assert.notEqual(r.status, 200);
  assert.equal(first.status, 'ended', 'the old company stayed retired');
  assert.equal(active().length, 0, 'and there is no company at all: this is what the one-step function removes');
});

test('with the function: the first company is created by it, and nothing is retired on a first launch', async () => {
  fresh(); withFunction();
  const r = await json(await game.POST(post({ ...start, expectedCompany: null })));
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].p_retire, false);
  assert.equal(calls[0].p_expected, null);
  assert.equal(calls[0].p_slot, 'main');
  assert.equal(calls[0].p_company, 'Kite');
  assert.equal(calls[0].p_state.co, 'Kite');
  assert.ok(calls[0].p_state.brainStartedAt > 0);
  assert.equal(active().length, 1);
  assert.equal(db.calls.filter((q) => q.table === 'games' && (q.op === 'insert' || (q.op === 'update' && q.body.status === 'ended'))).length, 0, 'no separate retire or insert was sent');
});

test('with the function: starting over retires the confirmed company and creates the new one in the same call', async () => {
  fresh(); withFunction();
  await game.POST(post({ ...start, expectedCompany: null }));
  const old = db.rows('games')[0], v = old.version;
  const r = await json(await game.POST(post({ ...start, co: 'Second', expectedCompany: old.id })));
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  assert.equal(calls[1].p_retire, true);
  assert.equal(calls[1].p_expected, old.id);
  assert.equal(old.status, 'ended');
  assert.equal(old.version, v + 1, 'retiring moves the old company’s version on');
  assert.deepEqual(active().map((g: any) => g.state.co), ['Second']);
  assert.equal(r.body.state.co, 'Second');
});

test('with the function: the new company cannot be created, so the old one is still there and still active', async () => {
  fresh(); withFunction();
  await game.POST(post({ ...start, expectedCompany: null }));
  const old = db.rows('games')[0], kept = JSON.stringify(old);
  withFunction({ failInsert: 'connection lost' });
  const r = await json(await game.POST(post({ ...start, co: 'Second', expectedCompany: old.id })));
  assert.notEqual(r.status, 200);
  assert.equal(JSON.stringify(old), kept, 'nothing about the old company changed');
  assert.equal(active().length, 1);
  assert.equal(db.rows('games').length, 1);
});

test('with the function: the company shown at confirmation is no longer the active one, so nothing changes and the player is told', async () => {
  fresh(); withFunction();
  await game.POST(post({ ...start, expectedCompany: null }));
  const old = db.rows('games')[0], kept = JSON.stringify(old);
  const r = await json(await game.POST(post({ ...start, co: 'Stale', expectedCompany: 'a-company-that-is-gone' })));
  assert.notEqual(r.status, 200);
  assert.equal(JSON.stringify(old), kept);
  assert.equal(db.rows('games').length, 1);
});

test('a database without the function yet: the older three steps are used, and starting over still works', async () => {
  fresh();
  db.rpcs.replace_game = () => { throw Object.assign(new Error('Could not find the function public.replace_game(p_city, p_company) in the schema cache'), { code: 'PGRST202' }); };
  assert.equal((await game.POST(post({ ...start, expectedCompany: null }))).status, 200);
  const old = db.rows('games')[0];
  const r = await json(await game.POST(post({ ...start, co: 'Second', expectedCompany: old.id })));
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  assert.equal(old.status, 'ended');
  assert.deepEqual(active().map((g: any) => g.state.co), ['Second']);
});

test('the migration: one function, both changes inside it, the version moved on, and only the server may call it', () => {
  const sql = readFileSync(new URL('../supabase/migrations/040_replace_game.sql', import.meta.url), 'utf8');
  const body = sql.slice(sql.indexOf('as $$'), sql.indexOf('end $$'));
  assert.match(body, /update public\.games/);
  assert.match(body, /insert into public\.games/);
  assert.match(body, /version = g\.version \+ 1/);
  assert.match(body, /raise exception 'saved company changed'/);
  assert.match(sql, /revoke all on function public\.replace_game\([^)]*\) from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public\.replace_game\([^)]*\) to service_role/);
  const check = readFileSync(new URL('../scripts/ci/db-check.sql', import.meta.url), 'utf8');
  assert.match(check, /the old company was retired although the new one was never created/, 'CI runs the function against Postgres');
});
