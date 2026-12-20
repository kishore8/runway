// A reply typed in the inbox is read as the closest offered option, and that option happens in full:
// the typed words can never skip a hire, a promise, an account or a follow-up, because they never invent the outcome.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { askRule, replyShape, REPLY_FX } from '../lib/ai/move-rules.ts';

/** Company states along bot games that have an inbox decision waiting, with that message's id. */
function withOpenDecisions(max = 14) {
  const out: { s: any; id: string }[] = [];
  for (const [seed, sector] of [[4242, 'skincare'], [7, 'saas'], [19, 'food']] as const) {
    play(seed, 'lazy', sector, 'Bengaluru', 2026, 'in', undefined, { maxMi: 30, onStep: (s: any) => {
      if (out.length >= max || s.pending) return;
      const m = (s.inbox || []).find((x: any) => x.c && x.c.length > 1 && !x.res && x.ans == null && !x.late && !x.rt);
      if (m && !out.some((o) => o.s.seed === s.seed && o.id === m.id)) out.push({ s: JSON.parse(JSON.stringify(s)), id: m.id });
    } } as any);
  }
  return out;
}
const T = 1_800_000_500_000;
const judge = (over: object) => ({ t: 'Plain and fair.', fx: {}, verdict: 'mixed', ...over });
// the first own move ever earns a badge (and its small reward): compare companies that already have it
// numbers are compared to a thousandth: the typed path settles the ledger twice, which moves a balance by about 1e-10
const strip = (s: any) => { const c = JSON.parse(JSON.stringify(s, (_k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v))); for (const m of c.inbox || []) delete m.own; delete c.custom; delete c.v; /* v counts saves: the typed path saves twice */ return c; };

const CASES = withOpenDecisions().map(({ s, id }) => ({ s: { ...s, custom: 1, ach: [...new Set([...(s.ach || []), 'mine'])] }, id }));

test('bot games reach inbox decisions to answer', () => { assert.ok(CASES.length >= 5, `found ${CASES.length}`); });

test('the game says which message is being answered and what the offered replies are', () => {
  for (const { s, id } of CASES) {
    const t: any = E.moveTarget(s, id), m = s.inbox.find((x: any) => x.id === id);
    assert.equal(t.where, 'msg'); assert.equal(t.ask, 'reply'); assert.equal(t.id, id);
    assert.deepEqual(t.options, m.c.map((c: any) => c.l));
    assert.match(replyShape(t), /"choice"/);
    assert.match(askRule(t), /0: "/);
    assert.match(askRule(t), /must not say what happens next/);
  }
  assert.equal(E.moveTarget(CASES[0].s, 'm999999'), null, 'an unknown message is nothing to answer');
  assert.match(REPLY_FX, /morale \(-3 to 3\)/);
});

test('a typed reply does exactly what a tap on that option does', () => {
  let compared = 0;
  for (const { s, id } of CASES) {
    const m = s.inbox.find((x: any) => x.id === id);
    for (let i = 0; i < m.c.length; i++) {
      const tapped = E.act(s, { type: 'msg', id, i }, T), typed = E.applyAiMove(s, 'In my own words', judge({ t: '', choice: i }), T, id);
      if (tapped.error) continue;
      assert.deepEqual(strip(typed.state), strip(tapped.state), `${m.title} / option ${i}`);
      const tm = (typed.state as any).inbox.find((x: any) => x.id === id);
      assert.equal(tm.own, 'In my own words'); assert.equal(tm.pick, m.c[i].l, 'it is filed under the option it was read as');
      compared++;
    }
  }
  assert.ok(compared >= 10, `compared ${compared} options`);
});

test('wording moves morale and hype by at most 3, and nothing else', () => {
  for (const { s, id } of CASES.slice(0, 6)) {
    const base: any = E.applyAiMove(s, 'Words', judge({ t: '', choice: 0 }), T, id).state;
    const big: any = E.applyAiMove(s, 'Words', judge({ t: 'They warm to it.', choice: 0, fx: { morale: 50, hype: -50, cash: 9e9, own: -15, users: 5000, team: 4 } }), T, id).state;
    const bm = base.inbox.find((x: any) => x.id === id);
    if (bm.hiring === 'blocked') continue;
    assert.equal(big.cash, base.cash, 'no money from words'); assert.equal(big.own, base.own); assert.equal(big.users, base.users); assert.equal(big.team, base.team);
    assert.ok(big.morale - base.morale <= 3 && big.morale - base.morale >= 0, `morale ${base.morale} -> ${big.morale}`);
    assert.ok(base.hype - big.hype <= 3 && base.hype - big.hype >= 0, `hype ${base.hype} -> ${big.hype}`);
    assert.ok(big.inbox.find((x: any) => x.id === id).res.endsWith('They warm to it.'), 'the note on the wording follows the real result');
  }
});

test('a reply the judge cannot place changes nothing', () => {
  const { s, id } = CASES[0];
  for (const choice of [99, -1, undefined, 'x']) {
    const r: any = E.applyAiMove(s, 'Hmm', judge({ choice }), T, id).state;
    const m = r.inbox.find((x: any) => x.id === id);
    assert.ok(!m.res && m.ans == null, `choice ${choice}: the message is still open`);
    assert.equal(r.cash, E.advance(s, T).state.cash);
  }
});

test('a message already answered, or a timed exchange, cannot be answered this way', () => {
  const { s, id } = CASES[0];
  const done = E.act(s, { type: 'msg', id, i: 0 }, T).state;
  assert.equal(E.moveTarget(done, id), null);
  const timed = JSON.parse(JSON.stringify(s)); timed.inbox.find((x: any) => x.id === id).rt = T + 3_600_000;
  assert.equal(E.moveTarget(timed, id), null);
  const again: any = E.applyAiMove(done, 'Again', judge({ choice: 1 }), T, id).state;
  assert.equal(again.inbox.find((x: any) => x.id === id).pick, (done as any).inbox.find((x: any) => x.id === id).pick, 'the first answer stands');
});
