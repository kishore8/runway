import test from 'node:test';
import assert from 'node:assert/strict';
import { allCards, dominated } from './dominance.ts';

/* Every decision should have a player who picks each option. An option that is at least as good as another on every
   stat makes the other pointless, and the card stops being a decision. See docs/hard-choices.md. */
test('no card has an option that is at least as good as another on every stat', async () => {
  const cards = await allCards();
  assert.ok(cards.length > 300, 'the scan found the cards');
  const bad = cards.map((c) => [c.title, dominated(c)] as const).filter(([, d]) => d);
  assert.deepEqual(bad.map(([t, d]) => `${t}: "${d![0]}" beats "${d![1]}"`), []);
});

test('the check catches a free win and lets a real trade-off through', () => {
  assert.ok(dominated({ title: 'x', c: [{ l: 'Fix it', fx: { morale: 2 } }, { l: 'Work around it', fx: {} }] }));
  assert.equal(dominated({ title: 'x', c: [{ l: 'Fix it', fx: { morale: 2, usersPct: -2 } }, { l: 'Work around it', fx: {} }] }), null);
  assert.equal(dominated({ title: 'x', c: [{ l: 'Bet', odds: 0.5, win: { fx: { hype: 9 } }, lose: { fx: {} } }, { l: 'Pass', fx: {} }] }), null);
  assert.equal(dominated({ title: 'x', c: [{ l: 'Cheap now', fx: {}, later: 'latePenalty' }, { l: 'Pay', fx: { cash: -1 } }] }), null);
});
