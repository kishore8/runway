// A database hiccup is never reported as "no company": that answer opens the set-up screen, and starting there retires the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { db, get, post, json } from './stubs/routes.ts';
const { GET, POST } = await import('../app/api/game/route.ts');
const { loadActive } = await import('../lib/game/store.ts');

const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
const active = () => db.rows('games').filter((r) => r.status === 'active');

test('a failed read answers 503; a player without a company still gets the set-up screen', async () => {
  db.reset();
  assert.deepEqual((await json(await GET(get()))).body.state, null, 'no company yet');
  assert.equal((await POST(post(start))).status, 200);
  assert.equal((await json(await GET(get()))).body.state.co, 'Kite');
  db.fail = (q) => (q.table === 'games' && q.op === 'select' ? 'canceling statement due to statement timeout' : null);
  const r = await json(await GET(get()));
  assert.equal(r.status, 503);
  assert.ok(!('state' in r.body), 'no "state: null" to read as "no company"');
  db.fail = (q) => (q.table === 'game_members' ? 'connection reset' : null);
  await assert.rejects(() => loadActive('u1', 'team'), /could not load the company/);
  db.fail = (q) => (q.table === 'game_members' ? 'relation "game_members" does not exist' : null);
  assert.equal(await loadActive('u1', 'team'), null, 'before migration 019 there is simply no team company');
  db.fail = null;
  assert.equal(active().length, 1);
});

test('a new company that cannot be saved brings the old one back', async () => {
  db.reset();
  await POST(post(start));
  const id = active()[0].id;
  db.fail = (q) => (q.table === 'games' && q.op === 'insert' ? 'timeout' : null);
  assert.equal((await POST(post({ ...start, co: 'Second' }))).status, 503);
  assert.deepEqual(active().map((r) => [r.id, r.ending]), [[id, null]]);
});

test('the set-up screen asks the server for a running company before starting a new one', () => {
  // the client cannot run here, so this reads the source (like middleware.test.ts)
  // read with the spaces taken out, so the check does not depend on how the file is laid out
  const src = fs.readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8').replace(/\s+/g, '');
  const from = src.indexOf('asyncfunctionstartGame('), to = src.indexOf("api('/api/game',body)", from);
  assert.ok(from >= 0 && to > from, 'startGame is there and posts to /api/game');
  assert.match(src.slice(from, to), /if\(LOADED!==SLOT\)\{awaitsync\(\);if\(LOADED!==SLOT\)return/);
});
