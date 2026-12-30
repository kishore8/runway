// A move whose save loses a race is applied once more to the fresh row. That must be the same company: if the player
// has started a new one in the meantime, the active row is a different company and the move was not meant for it.
// (Found by Codex's audit of main: the retry reloaded "the active company" and did not check which one it got.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, get, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');
const action = await import('../app/api/game/action/route.ts');

const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
async function company() {
  db.reset();
  assert.equal((await game.POST(post(start))).status, 200);
  const st = (await (await game.GET(get())).json()).state;
  return { move: st.pending ? { type: 'dismiss', t: String(st.pending.k).slice(0, 10) } : { type: 'speed', v: 2 }, row: db.rows('games')[0] };
}
/** Just before the save lands, something else happens to the stored games, once. */
const before = (what: () => void) => {
  let done = false;
  db.before = (q) => { if (!done && q.table === 'games' && q.op === 'update') { done = true; what(); } };
};

test('a save that loses to a background refresh of the same company is applied once more, as before', async () => {
  const { move, row } = await company();
  before(() => { row.version += 1; });
  const r = await json(await action.POST(post(move)));
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 200));
  assert.equal(db.rows('games').length, 1);
});

test('a save that loses because the player started another company is not applied to the new one', async () => {
  const { move, row } = await company();
  let fresh: any;
  before(() => {
    // another tab: the old company is ended and a new one is the active row
    row.status = 'ended'; row.version += 1;
    fresh = { ...structuredClone(row), id: 'the-new-company', status: 'active', version: 0, state: { ...structuredClone(row.state), co: 'Second Try' } };
    db.rows('games').push(fresh);
  });
  const kept = () => JSON.stringify(db.rows('games').find((g: any) => g.id === 'the-new-company'));
  const r = await json(await action.POST(post(move)));
  assert.equal(r.status, 409, 'the page is told to reload');
  assert.match(r.body.error, /conflict/);
  const now = db.rows('games').find((g: any) => g.id === 'the-new-company');
  assert.equal(now.version, 0, 'the new company was not written to');
  assert.equal(now.state.co, 'Second Try');
  assert.equal(kept(), JSON.stringify(fresh));
  assert.ok(!db.rows('game_actions').some((a: any) => a.game_id === 'the-new-company'), 'and no move was logged against it');
});
