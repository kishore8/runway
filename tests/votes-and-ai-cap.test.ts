// Two limits that must hold on the server: a co-founder's late vote never answers a question it was not about, and a
// player past their own AI limit does not use up the allowance everyone shares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, json } from './stubs/routes.ts';
process.env.ANTHROPIC_API_KEY = 'test';
const { POST: start } = await import('../app/api/game/route.ts');
const { POST: team } = await import('../app/api/team/route.ts');
const { spendAi } = await import('../lib/ai/gm.ts');

const row = () => db.rows('games').find((r) => r.status === 'active')!;

/** A team company with an open proposal to close it, and `choices` on screen when the second founder votes. */
async function proposal(choices: any[]) {
  db.reset();
  await start(post({ name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 }));
  const g = row();
  g.slot = 'team';
  db.rows('game_members').push({ game_id: g.id, user_id: 'u2', role: 'ceo', name: 'Ravi', share: 50 }, { game_id: g.id, user_id: 'u1', role: 'cto', name: 'Asha', share: 25 }, { game_id: g.id, user_id: 'u3', role: 'coo', name: 'Meena', share: 25 });
  g.state.pending = { k: 'event', e: { title: 'A question', text: 'What now?', c: choices } };
  g.state.vote = { label: 'Close the company', action: { type: 'ev', i: 1 }, by: 'u2', byName: 'Ravi', yes: ['u2'], no: [], at: 1 };
}

test('a vote on a question that has gone is dropped, and the question on screen is left alone', async () => {
  await proposal([{ l: 'Repair the factory' }, { l: 'Rent a smaller one' }]);
  const r = await json(await team(post({ op: 'vote', yes: true })));
  assert.match(r.body.error, /moved on/);
  assert.equal(row().state.vote, null);
  assert.equal(row().state.pending.e.c[1].l, 'Rent a smaller one', 'nobody answered the new question');
});

test('a vote on the question still on screen is not dropped', async () => {
  await proposal([{ l: 'Keep going' }, { l: 'Shut it down', shut: 1 }]);
  const r = await json(await team(post({ op: 'vote', yes: false })));
  assert.equal(r.status, 200);
  assert.doesNotMatch(String(r.body.error || ''), /moved on/);
  assert.deepEqual(row().state.vote.no, ['u1'], 'one for, one against: still open for the third founder');
});

test('an AI call refused for the player does not count against the shared daily cap', async () => {
  db.reset();
  let shared = 0;
  db.rpcs.rate_hit = () => { shared++; return false; };
  db.rpcs.bump_ai_usage = () => 1e6;
  assert.equal(await spendAi('u1'), false);
  assert.equal(shared, 0);
  db.rpcs.bump_ai_usage = () => 1;
  assert.equal(await spendAi('u1'), true);
  assert.equal(shared, 1);
});
