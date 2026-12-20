// A stalled database or a stalled phone connection must end in a clear answer within seconds, never in a tap that hangs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { withDeadline, DB_DEADLINE_MS } from '../lib/http/deadline.ts';
import { stopwatch } from '../lib/http/timing.ts';
import { db, get, post, json } from './stubs/routes.ts';
const game = await import('../app/api/game/route.ts');
const action = await import('../app/api/game/action/route.ts');

/** A server that never answers: it only ends when the caller gives up. */
const stalled: typeof fetch = (_input, init) => new Promise((_ok, fail) => {
  init?.signal?.addEventListener('abort', () => fail(init!.signal!.reason));
});

test('a call that never answers is given up on at the limit', async () => {
  // the limit's own timer does not keep Node running (on the server the open connection does), so the test holds it open
  const keep = setTimeout(() => {}, 5_000);
  const t0 = performance.now();
  await assert.rejects(() => withDeadline(60, stalled)('https://db.example/rest'), (e: any) => e.name === 'TimeoutError');
  const took = performance.now() - t0;
  clearTimeout(keep);
  assert.ok(took >= 40 && took < 1500, `gave up after ${Math.round(took)} ms`);
  assert.ok(DB_DEADLINE_MS >= 5_000 && DB_DEADLINE_MS <= 15_000, 'long enough for a slow save, short enough to answer the player');
});

test('a call that answers in time is untouched, and the caller can still cancel it', async () => {
  const quick: typeof fetch = async (_i, init) => new Response(JSON.stringify({ ok: true, hadSignal: !!init?.signal, method: init?.method }));
  const r = await (await withDeadline(60, quick)('https://db.example/rest', { method: 'PATCH' })).json();
  assert.deepEqual(r, { ok: true, hadSignal: true, method: 'PATCH' });
  const mine = new AbortController();
  const p = withDeadline(5_000, stalled)('https://db.example/rest', { signal: mine.signal });
  mine.abort(new Error('caller left'));
  await assert.rejects(() => p, /caller left/);
});

test('the stopwatch reports each part once, also when the work fails', async () => {
  const sw = stopwatch('41');
  await sw.span('load', new Promise((r) => setTimeout(r, 15)));
  await assert.rejects(() => sw.span('save', async () => { throw new Error('down'); }), /down/);
  sw.add('rules', 1.26);
  sw.add('rules', 1);
  const h = sw.header();
  assert.match(h, /^auth;dur=41\.0, load;dur=\d+\.\d, save;dur=\d+\.\d, rules;dur=2\.3$/);
  assert.ok(sw.total() >= 41 + 10);
  assert.equal(stopwatch('not a number').header(), '', 'a forged or broken sign-in time is ignored');
  assert.equal(stopwatch(null).header(), '');
});

const start = { name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 };

test('every move answers with where its time went', async () => {
  db.reset();
  assert.equal((await game.POST(post(start))).status, 200);
  const got = await game.GET(get());
  assert.match(got.headers.get('server-timing') || '', /load;dur=[\d.]+, refresh;dur=[\d.]+/);
  const st = (await got.json()).state;
  const first = st.pending ? { type: 'dismiss', t: String(st.pending.k).slice(0, 10) } : { type: 'speed', v: 1 };
  const r = await action.POST(post(first, { 'x-runway-auth-ms': '37' }));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('server-timing') || '', /^auth;dur=37\.0, load;dur=[\d.]+, rules;dur=[\d.]+, ai;dur=[\d.]+, save;dur=[\d.]+$/);
});

test('when the save cannot be read, the move is refused with a reason and nothing changes', async () => {
  db.reset();
  assert.equal((await game.POST(post(start))).status, 200);
  const before = JSON.stringify(db.rows('games'));
  db.fail = (q) => (q.table === 'games' && q.op === 'select' ? 'TimeoutError: The operation was aborted due to timeout' : null);
  const r = await json(await action.POST(post({ type: 'speed', v: 2 })));
  db.fail = null;
  assert.equal(r.status, 503);
  assert.match(r.body.error, /could not reach your save/);
  assert.ok(!('state' in r.body));
  assert.equal(JSON.stringify(db.rows('games')), before, 'the stored company is untouched');
});
