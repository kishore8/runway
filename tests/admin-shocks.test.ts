import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, post } from './stubs/routes.ts';

process.env.ADMIN_EMAILS = 'owner@example.com';
const route: any = await import('../app/api/admin/shocks/route.ts');
const { activeShocks, forgetShocks } = await import('../lib/game/shocks.ts');
const news = { op: 'send', kind: 'cost_up', title: 'Steel is dearer', body: 'A new price list from Monday.', sectors: ['ev'], pct: 18, months: 5, days: 14 };
const call = (body: any, email = 'owner@example.com') => {
  (globalThis as any).__testUser = { id: 'u1', email };
  return route.POST(post(body));
};
beforeEach(() => { db.reset(); forgetShocks(); });

test('only an admin can send market news', async () => {
  const r = await call(news, 'someone@example.com');
  assert.equal(r.status, 404);
  assert.equal(db.rows('market_shocks').length, 0);
});

test('an admin sends news, it runs, and it can be stopped', async () => {
  const r = await call(news);
  assert.equal(r.status, 200, JSON.stringify(await r.clone().json()));
  const live = await activeShocks();
  assert.deepEqual([live.length, live[0].title, live[0].pct, live[0].sectors], [1, 'Steel is dearer', 18, ['ev']]);
  assert.equal((await activeShocks(Date.now() + 15 * 864e5)).length, 0, 'it ends by itself');
});

test('a bad form is refused before it reaches players', async () => {
  for (const bad of [{ ...news, pct: 90 }, { ...news, months: 0 }, { ...news, sectors: ['nope'] }, { ...news, title: '' }]) assert.equal((await call(bad)).status, 400);
  assert.equal(db.rows('market_shocks').length, 0);
});

test('play goes on when the table is not there yet', async () => {
  db.fail = (q) => (q.table === 'market_shocks' ? 'relation does not exist' : null);
  assert.deepEqual(await activeShocks(), []);
});

test('a written scenario is sent with its choices, and a lopsided one is refused', async () => {
  const c = [{ l: 'Tell everyone', t: 'Nobody leaves.', fx: { morale: 6, hype: -4 } }, { l: 'Say nothing', t: 'It shows.', fx: { morale: -5, usersPct: 3 } }];
  const story = { ...news, kind: 'story', sectors: [], every: 'week', stage: 'all', card: { c } };
  assert.equal((await call(story)).status, 200);
  const [x] = await activeShocks();
  assert.equal(x.card!.c.length, 2);
  assert.match(x.key!, /:w\d+$/);
  const free = await call({ ...story, card: { c: [{ ...c[0], fx: { morale: 6 } }, { ...c[1], fx: { morale: 1 } }] } });
  assert.equal(free.status, 400);
  assert.match((await free.json()).error, /nobody would pick/);
});
