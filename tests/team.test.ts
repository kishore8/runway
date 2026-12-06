import test from 'node:test';
import assert from 'node:assert/strict';
import { castVote, bigDecision } from '../lib/game/votes.ts';
import { rankSeason } from '../lib/game/season-rank.ts';

const two = [{ user_id: 'a', role: 'ceo', name: 'Asha' }, { user_id: 'b', role: 'cto', name: 'Ravi' }];
const three = [...two, { user_id: 'c', role: 'coo', name: 'Meena' }];
const sell = { type: 'exitAccept' };

test('only decisions that cannot be undone need a vote', () => {
  assert.equal(bigDecision({}, sell), 'Sell the company');
  assert.equal(bigDecision({}, { type: 'sign', k: 0 }), 'Sign the term sheet and raise the round');
  assert.equal(bigDecision({}, { type: 'build', t: 'hq', i: 3 }), null);
  assert.equal(bigDecision({ pending: { k: 'event', e: { c: [{ l: 'Sell for $5M', sell: 5e6 }, { l: 'Decline' }] } } }, { type: 'ev', i: 0 }), 'Sell the company: Sell for $5M');
  assert.equal(bigDecision({ pending: { k: 'event', e: { c: [{ l: 'Sell', sell: 5e6 }, { l: 'Decline' }] } } }, { type: 'ev', i: 1 }), null);
  assert.equal(bigDecision({ pending: { k: 'scene', choices: [{ l: 'Shut it down', shut: 1 }] } }, { type: 'scene', i: 0 }), 'Close the company');
});

test('two founders: both agree, or the CEO decides a split', () => {
  const p = castVote(null, two, 'b', sell, 'Sell the company', true, 1);
  assert.equal(p.result, 'wait');
  assert.equal(castVote(p.vote, two, 'a', sell, 'Sell the company', true, 2).result, 'go');
  assert.equal(castVote(p.vote, two, 'a', sell, 'Sell the company', false, 2).result, 'no'); // the CTO proposed, the CEO said no
  const q = castVote(null, two, 'a', sell, 'Sell the company', true, 1);
  assert.equal(castVote(q.vote, two, 'b', sell, 'Sell the company', false, 2).result, 'go'); // split: the CEO's yes decides
});

test('three founders: a majority decides without waiting for the third', () => {
  const p = castVote(null, three, 'b', sell, 'Sell the company', true, 1);
  assert.equal(castVote(p.vote, three, 'c', sell, 'Sell the company', true, 2).result, 'go');
  const n1 = castVote(p.vote, three, 'a', sell, 'Sell the company', false, 2);
  assert.equal(n1.result, 'wait');
  assert.equal(castVote(n1.vote, three, 'c', sell, 'Sell the company', false, 3).result, 'no');
});

test('a solo founder never waits, and outsiders cannot vote', () => {
  assert.equal(castVote(null, [two[0]], 'a', sell, 'Sell the company', true, 1).result, 'go');
  assert.equal(castVote(null, two, 'zzz', sell, 'Sell the company', true, 1).result, 'no');
});

test('a new proposal replaces a different open one', () => {
  const p = castVote(null, three, 'b', sell, 'Sell the company', true, 1);
  const q = castVote(p.vote, three, 'c', { type: 'retire' }, 'Step down', true, 2);
  assert.equal(q.result, 'wait');
  assert.deepEqual(q.vote!.yes, ['c']);
  assert.equal(q.vote!.label, 'Step down');
});

test('the season table ranks growth, not size', () => {
  const t = rankSeason([
    { user_id: 'a', display_name: 'Big', company: 'BigCo', value: 1e9, start_value: 9e8, status: 'active' },
    { user_id: 'b', display_name: 'Small', company: 'Tiny', value: 3e6, start_value: 1e6, status: 'active' },
    { user_id: 'c', display_name: 'New', company: 'Fresh', value: null, start_value: null, status: 'active' },
    { user_id: 'd', display_name: 'Gone', company: 'Bust', value: 5e5, start_value: 1e6, status: 'ended', ending: 'broke' },
  ], 'b');
  assert.deepEqual(t.map((r) => r.name), ['Small', 'Big', 'Gone', 'New']);
  assert.equal(t[0].me, true);
  assert.equal(t[0].growth, 2);
  assert.equal(t[2].ended, 'broke');
});

test('a league friend in the same market becomes the rival, and their real price cut is news', async () => {
  const E = await import('../lib/engine/core.ts');
  let T = 1_800_000_000_000;
  let s: any = E.newGame({ name: 'A', co: 'BotCo', country: 'in', city: 'Bengaluru', sector: 'saas', year: 2026, seed: 7, now: T, lvl: 3, demo: true } as any).state;
  const run = (n: number) => { for (let k = 0; k < n; k++) { T += 60e3; s = E.advance(s, T).state; if (s.pending) s = E.act(s, { type: 'dismiss' }, T).state; } };
  s = E.setContext(s, { fr: { n: 'Kirana Cloud', by: 'Asha', price: 0.9, users: 4000 } }, T).state;
  run(12);
  assert.equal(s.rival.n, 'Kirana Cloud');
  assert.equal(s.rival.fr, 'Asha');
  s = E.setContext(s, { fr: { n: 'Kirana Cloud', by: 'Asha', price: 0.75, users: 4000 } }, T).state;
  for (let k = 0; k < 6 && !s.pendingEv && !(s.pending && /cuts prices/.test(s.pending?.e?.title || '')); k++) { T += 60e3; s = E.advance(s, T).state; }
  const t = (s.pendingEv && s.pendingEv.title) || (s.pending && s.pending.e && s.pending.e.title) || '';
  assert.match(t, /Asha's Kirana Cloud cuts prices/);
  s = E.setContext(s, { fr: null }, T).state;
  run(4);
  assert.notEqual(s.rival.n, 'Kirana Cloud');
  assert.equal(s.rival.fr, undefined);
});

test('public league names: plain and clean', async () => {
  const { publicNameOk } = await import('../lib/game/league-rank.ts');
  for (const ok of ['IIT Madras', 'Essex Founders', 'Skill Up Club', "Infosys B'lore", 'Ex-layoff founders']) assert.equal(publicNameOk(ok), true, ok);
  for (const bad of ['f u c k club', 'Sex club', '<script>', 'ab', 'Kill zone', 'x'.repeat(31)]) assert.equal(publicNameOk(bad), false, bad);
});

test('friends feed: only rounds, listings, endings, the weekly event and pledges are shared, short', async () => {
  const { feedRows } = await import('../lib/game/feed-rows.ts');
  const s: any = { co: 'Chai Labs', mi: 30 };
  const rows = feedRows('u1', s, [
    { t: 'news', k: 'round', m: 'Chai Labs raised a Series A' },
    { t: 'news', k: 'weird', m: 'ignore me' },
    { t: 'feed', k: 'world', m: 'An AI hype wave: chose "Ship one small, real AI feature"' },
    { t: 'ended', kind: 'broke' },
    { t: 'log', m: 'nope' },
  ] as any, 'Asha');
  assert.deepEqual(rows.map((r) => r.kind), ['round', 'world', 'ended']);
  assert.match(rows[2].text, /Chai Labs ran out of money and shut down after 30 months/);
  assert.ok(rows.every((r) => r.text.length <= 160 && r.name === 'Asha' && r.user_id === 'u1'));
});
