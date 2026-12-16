// The India game's API: malformed moves never reach a saved company, and a failed save never loses one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, json } from './stubs/routes.ts';
const { GET, POST } = await import('../app/api/india/route.ts');

const start = { name: 'Asha', company: 'Kite', sector: 'saas', city: 'Pune', origin: 'quit' };
const saved = () => db.rows('india_games').find((r) => r.status === 'active');
const fresh = async () => { db.reset(); return (await json(await POST(post({ start })))).body; };

test('a malformed move is refused and the saved company is untouched', async () => {
  await fresh();
  const before = JSON.stringify(saved()!.state);
  // before: "rest" without hours saved hours and energy as null, "constructor" joined the payroll with no salary, and building one crashed
  for (const action of [{ t: 'rest' }, { t: 'rest', hours: 'abc' }, { t: 'hire', role: 'constructor' }, { t: 'construct', type: 'constructor' }, { t: 'file', id: 'toString', via: 'ca' }, { t: 'reply', id: 'm0', choice: 'length' }, { t: 'nope' }, null, 'sell']) {
    const r = await json(await POST(post({ action, version: 1 })));
    assert.equal(r.status, 400, JSON.stringify(action));
  }
  assert.equal(JSON.stringify(saved()!.state), before);
  const ok = await json(await POST(post({ action: { t: 'rest', hours: 8 }, version: 1 })));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.version, 2);
});

test('a company sent by the browser is never saved as it is: the server starts its own', async () => {
  db.reset();
  const g = (await json(await POST(post({ start })))).body.state;
  const r = await json(await POST(post({ start, from: { v: g.v, company: { name: 'X', sector: 'saas' }, cash: 1e15, week: 900, ended: { kind: 'ipo', payout: 1e15 } } })));
  assert.equal(r.body.state.week, 0);
  assert.ok(r.body.state.cash < 1e8);
});

test('starting again when the new company cannot be saved keeps the old one', async () => {
  await fresh();
  const id = saved()!.id;
  db.fail = (q) => (q.op === 'insert' ? 'timeout' : null);
  const r = await json(await POST(post({ start: { ...start, company: 'Second' } })));
  assert.equal(r.status, 500);
  assert.equal(saved()?.id, id, 'the first company is active again');
});

test('a database error says so, instead of "no company" or a false conflict', async () => {
  await fresh();
  db.fail = (q) => (q.op === 'update' ? 'timeout' : null);
  const save = await json(await POST(post({ action: { t: 'build' }, version: 1 })));
  assert.equal(save.status, 503);
  assert.equal(save.body.version, 1, 'the browser is sent what is really saved');
  db.fail = (q) => (q.op === 'select' && q.table === 'india_games' ? 'timeout' : null);
  assert.equal((await POST(post({ action: { t: 'build' }, version: 1 }))).status, 503);
  assert.equal((await GET()).status, 503);
});
