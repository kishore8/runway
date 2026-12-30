// A move is applied once: the same request delivered twice changes the game once. (lib/game/once.ts)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, post, get, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');
const action = await import('../app/api/game/action/route.ts');
const { moveId, taken, remember, KEEP, HEADER } = await import('../lib/game/once.ts');
const { newMoveId } = await import('../lib/client/move-id.ts');

const user = (globalThis as any).__testUser;
test.after(() => { (globalThis as any).__testUser = user; db.reset(); });
const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };
let who = 0;
/** A company with money, and a move that visibly changes it each time it is applied. */
async function company() {
  db.reset();
  (globalThis as any).__testUser = { id: 'once-' + ++who };
  assert.equal((await game.POST(post(start))).status, 200);
  await game.GET(get());
  const row = db.rows('games')[0];
  row.state.pending = null;
  return row;
}
const SPEED = (v: number) => ({ type: 'speed', v });
const send = async (move: any, id?: string) => json(await action.POST(post(move, id ? { [HEADER]: id } : {})));

test('the rule: an id is taken once it is remembered, a save keeps the last few, and remembering changes nothing else', () => {
  const s: any = { cash: 5 };
  assert.equal(taken(s, 'abcdefgh'), false);
  const t: any = remember(s, 'abcdefgh');
  assert.equal(taken(t, 'abcdefgh'), true);
  assert.equal(s.rq, undefined, 'the state it was given is not changed');
  assert.equal(t.cash, 5);
  assert.equal(remember(t, 'abcdefgh'), t, 'an id is kept once');
  assert.equal(remember(s, null), s, 'no id, nothing to remember');
  let u: any = s;
  for (let i = 0; i < KEEP + 5; i++) u = remember(u, 'request-' + i);
  assert.equal(u.rq.length, KEEP);
  assert.equal(taken(u, 'request-0'), false, 'the oldest are let go');
  assert.equal(taken(u, 'request-' + (KEEP + 4)), true);
});

test('only a well-formed id counts; anything else is treated as no id', () => {
  const req = (v?: string) => new Request('https://x/y', { method: 'POST', headers: v === undefined ? {} : { [HEADER]: v } });
  assert.equal(moveId(req('3f1c2a9e-1b2c-4d5e-8f90-123456789abc')), '3f1c2a9e-1b2c-4d5e-8f90-123456789abc');
  for (const bad of [undefined, '', 'short', 'has space in it', 'x'.repeat(49), '<script>aaaa'] as any[]) assert.equal(moveId(req(bad)), null, String(bad));
  for (let i = 0; i < 20; i++) assert.ok(moveId(req(newMoveId())), 'the page’s own ids are well formed');
  assert.notEqual(newMoveId(), newMoveId());
});

test('the same request delivered twice is applied once, and the second answer is the saved game', async () => {
  const row = await company();
  const id = 'aaaaaaaa-0000-4000-8000-000000000001';
  const first = await send(SPEED(2), id);
  assert.equal(first.status, 200, JSON.stringify(first.body).slice(0, 200));
  const version = row.version, saved = JSON.stringify(row.state);
  const second = await send(SPEED(2), id);
  assert.equal(second.status, 200);
  assert.equal(second.body.repeat, true);
  assert.deepEqual(second.body.events, []);
  assert.equal(row.version, version, 'nothing was saved the second time');
  assert.equal(JSON.stringify(row.state), saved);
  assert.equal(second.body.state.speed, first.body.state.speed);
});

test('four deliveries of one request change the game once; a different request is a different move', async () => {
  const row = await company();
  const tries = [{ type: 'speed', v: 3 }, { type: 'speed', v: 1 }];
  const before = JSON.stringify(row.state);
  const id = 'bbbbbbbb-0000-4000-8000-000000000002';
  assert.equal((await send(tries[0], id)).status, 200);
  const once = JSON.stringify(row.state);
  assert.notEqual(once, before, 'the move changed the game');
  for (let k = 0; k < 3; k++) assert.equal((await send(tries[0], id)).body.repeat, true);
  assert.equal(JSON.stringify(row.state), once, 'three more deliveries changed nothing');
  // a different request is a different move
  const other = await send(tries[1], 'cccccccc-0000-4000-8000-000000000003');
  assert.equal(other.body.repeat, undefined);
  assert.notEqual(JSON.stringify(row.state), once);
});

test('two taps are two moves: a new id is applied even when the move is the same', async () => {
  const row = await company();
  await send(SPEED(2), 'dddddddd-0000-4000-8000-000000000004');
  const v = row.version;
  const again = await send(SPEED(2), 'eeeeeeee-0000-4000-8000-000000000005');
  assert.equal(again.body.repeat, undefined);
  assert.equal(row.version, v + 1);
  assert.equal(row.state.rq.length, 2, 'and the save remembers both');
});

test('a request with no id, from a page loaded before this, works as it always did', async () => {
  const row = await company();
  const v = row.version;
  const a = await send(SPEED(2));
  assert.equal(a.status, 200);
  assert.equal(a.body.repeat, undefined);
  assert.equal(row.version, v + 1);
  assert.equal(row.state.rq, undefined, 'and nothing is remembered for it');
});

test('the copy that loses the race: when the save that beat it was the same request, it is done, not applied again', async () => {
  const row = await company();
  const id = 'ffffffff-0000-4000-8000-000000000006';
  let done = false;
  db.before = (q) => {
    if (done || q.table !== 'games' || q.op !== 'update') return;
    done = true;
    // the first copy of this request has just saved: same move, same id
    row.state = { ...row.state, speed: 2, rq: [id] };
    row.version += 1;
  };
  const v0 = row.version;
  const r = await send(SPEED(2), id);
  assert.equal(r.status, 200);
  assert.equal(r.body.repeat, true);
  assert.equal(row.version, v0 + 1, 'saved once, by the first copy');
  assert.deepEqual(row.state.rq, [id]);
});

test('the page sends an id with every request that changes the game, and none with a read', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /\.\.\.\(body \? \{ 'x-runway-move': newMoveId\(\) \} : \{\}\)/);
  assert.match(ui, /from '\.\/move-id'/);
});
