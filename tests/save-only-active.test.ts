// A company that has been retired is never written to again.
// Retiring a company (starting another in its slot) sets its status and does not touch its version, so the version
// check alone lets a move that was already under way save into it. (Found by Codex's review of #242: the test there
// bumped the version by hand, which the real replacement does not do.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, get, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');
const action = await import('../app/api/game/action/route.ts');
const store = await import('../lib/game/store.ts');

const user = (globalThis as any).__testUser;
test.after(() => { (globalThis as any).__testUser = user; db.reset(); });
const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
let who = 0;
async function company() {
  db.reset();
  (globalThis as any).__testUser = { id: 'retired-' + ++who }; // a player each: starting companies is limited per player
  assert.equal((await game.POST(post(start))).status, 200);
  const st = (await (await game.GET(get())).json()).state;
  return { move: st.pending ? { type: 'dismiss', t: String(st.pending.k).slice(0, 10) } : { type: 'speed', v: 2 }, row: db.rows('games')[0] };
}
const before = (what: () => void) => {
  let done = false;
  db.before = (q) => { if (!done && q.table === 'games' && q.op === 'update') { done = true; what(); } };
};

test('the real replacement: starting another company ends the old one and leaves its version where it was', async () => {
  const { row } = await company();
  const version = row.version, id = row.id;
  const r = await json(await game.POST(post({ ...start, co: 'Second Try', expectedCompany: id })));
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  const old = db.rows('games').find((g: any) => g.id === id);
  assert.equal(old.status, 'ended');
  assert.equal(old.ending, 'abandoned');
  assert.equal(old.version, version, 'which is why the version alone cannot protect it');
  assert.equal(db.rows('games').filter((g: any) => g.status === 'active').length, 1);
});

test('a save into a company that was retired in the meantime is refused, and the company is left as it was', async () => {
  const { row } = await company();
  const mine = { ...structuredClone(row) }; // what a request loaded before the replacement
  assert.equal((await game.POST(post({ ...start, co: 'Second Try', expectedCompany: row.id }))).status, 200);
  const old = db.rows('games').find((g: any) => g.id === mine.id);
  const kept = JSON.stringify(old);
  const moved = { ...structuredClone(mine.state), cash: 123 };
  assert.equal(await store.saveGame(mine as any, moved), false);
  assert.equal(JSON.stringify(db.rows('games').find((g: any) => g.id === mine.id)), kept);
});

test('a retired company cannot be ended a second time by a move that was under way', async () => {
  const { row } = await company();
  const mine = { ...structuredClone(row) };
  assert.equal((await game.POST(post({ ...start, co: 'Second Try', expectedCompany: row.id }))).status, 200);
  const halls = db.rows('hall_of_fame').length + db.rows('endings').length;
  const over = { ...structuredClone(mine.state), phase: 'over', end: 'broke' };
  assert.equal(await store.saveGame(mine as any, over), false);
  const old = db.rows('games').find((g: any) => g.id === mine.id);
  assert.equal(old.ending, 'abandoned', 'it stays abandoned, not bankrupt');
  assert.equal(db.rows('hall_of_fame').length + db.rows('endings').length, halls, 'and nothing is recorded for it');
});

test('through the route: a move in flight while the company is replaced is told to reload, and writes nothing', async () => {
  const { move, row } = await company();
  let fresh: any;
  before(() => {
    // another tab, exactly as createGame does it: status and ending change, the version does not
    Object.assign(row, { status: 'ended', ending: 'abandoned', ended_at: new Date().toISOString() });
    fresh = { ...structuredClone(row), id: 'the-new-company', status: 'active', ending: null, ended_at: null, version: 0, state: { ...structuredClone(row.state), co: 'Second Try' } };
    db.rows('games').push(fresh);
  });
  const oldState = JSON.stringify(row.state), oldVersion = row.version;
  const r = await json(await action.POST(post(move)));
  assert.equal(r.status, 409, JSON.stringify(r.body).slice(0, 200));
  assert.match(r.body.error, /conflict/);
  assert.equal(JSON.stringify(row.state), oldState, 'the retired company was not written to');
  assert.equal(row.version, oldVersion);
  assert.equal(JSON.stringify(db.rows('games').find((g: any) => g.id === 'the-new-company')), JSON.stringify(fresh), 'nor the new one');
  assert.ok(!db.rows('game_actions').some((a: any) => a.game_id === row.id), 'and no move was logged');
});

test('an ordinary save of an active company still goes through', async () => {
  const { row } = await company();
  const mine = { ...structuredClone(row) };
  assert.equal(await store.saveGame(mine as any, structuredClone(mine.state)), true);
  assert.equal(db.rows('games')[0].version, row.version);
  assert.equal(mine.version, db.rows('games')[0].version);
});
