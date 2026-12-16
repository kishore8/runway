// A typed move takes the AI seconds to judge. A page refresh saving in that time must not cost the player the move or the wildcard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db, post, json } from './stubs/routes.ts';
process.env.ANTHROPIC_API_KEY = 'test';
const { POST: start } = await import('../app/api/game/route.ts');
const { POST: move } = await import('../app/api/game/move/route.ts');

const row = () => db.rows('games').find((r) => r.status === 'active')!;
let used = 0;
async function begin(whileJudging: () => void) {
  db.reset(); used = 0;
  db.rpcs.bump_daily = (a) => (a.p_kind === 'wildcard' ? (used += a.p_n) : 1);
  db.rpcs.bump_ai_usage = () => 1;
  (globalThis as any).__ai = async () => { whileJudging(); return { usage: {}, content: [{ type: 'text', text: '{"verdict":"good","text":"They love the honesty.","fx":{"hype":3}}' }] }; };
  await start(post({ name: 'Asha', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026 }));
}

test('a refresh that saves first does not lose the move', async () => {
  await begin(() => { row().version += 1; });
  const r = await json(await move(post({ text: 'Offer her a trial month as an equal partner' })));
  assert.equal(r.status, 200);
  assert.equal(row().state.custom, 1, 'the verdict was applied and saved');
  assert.equal(used, 1);
});

test('when the story has moved on, the wildcard is given back', async () => {
  await begin(() => { const x = row(); x.version += 1; x.state.card = 'mentor'; });
  const r = await json(await move(post({ text: 'Offer her a trial month as an equal partner' })));
  assert.equal(r.status, 409);
  assert.equal(used, 0);
  assert.ok(!row().state.custom);
});
