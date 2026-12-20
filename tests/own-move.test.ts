// "Write your own move": what the judge says happened must be what the game then holds.
// The case that failed in play: on the co-founder card the story said she signed for 20%, while the
// saved company had her down as declined, with 15% of the founder's shares gone and nobody on the team.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moveText } from '../lib/engine/move-result.ts';
import * as E from '../lib/engine/core.ts';
import { askRule, replyShape, HONEST } from '../lib/ai/move-rules.ts';

const T0 = 1_800_000_000_000;
/** A new company standing at the co-founder decision, the way a player reaches it. */
function atCofounder(seed = 11) {
  let { state } = E.newGame({ name: 'Asha', co: 'Tapri Labs', city: 'Hyderabad', sector: 'saas', year: 2026, seed, now: T0 });
  let now = T0;
  for (const a of [{ type: 'dismiss' }, { type: 'workplace', i: 1 }, { type: 'doors' }]) { const r = E.act(state, a, ++now); if (!r.error) state = r.state; }
  E.bindView(state);
  const order: any = (E as any).firstOrderInfo();
  if (order) { const r = E.act(state, { type: 'firstOrder', i: 0, t: String(order.price) }, ++now); if (!r.error) state = r.state; }
  assert.equal(state.card, 'cofounder', 'the opening reaches the co-founder question');
  return { state, now: now + 1 };
}
const judge = (over: object) => ({ t: 'She reads the offer twice.', fx: {}, verdict: 'good', ...over });

test('the co-founder card tells the judge what it decides', () => {
  const { state } = atCofounder();
  const t: any = E.moveTarget(state);
  assert.equal(t.ask, 'cofounder');
  assert.ok(t.who && t.who.length > 1, 'the co-founder is named');
  assert.match(replyShape(t), /"joins"/);
  assert.match(askRule(t), new RegExp(`from ${E.COF_STAKE.min} to ${E.COF_STAKE.max}`));
  assert.match(askRule(t), new RegExp(t.who.split(' ')[0]));
});

test('other moves are not asked about a co-founder, and every move is told to promise only what it does', () => {
  const plain = { title: 'A rival cuts prices', text: 'They undercut you by a fifth.' };
  assert.equal(askRule(plain), '');
  assert.doesNotMatch(replyShape(plain), /joins/);
  assert.match(HONEST, /only results that your fx carries out/);
});

test('a negotiated offer she accepts makes her a co-founder at the agreed share', () => {
  const { state, now } = atCofounder();
  const s: any = E.applyAiMove(state, 'Offer 20% vesting over four years', judge({ joins: true, stake: 20, fx: { own: -15, morale: 4 } }), now).state;
  assert.equal(s.flags.priya, 'cofounder', 'she joined, as the story says');
  assert.equal(s.own, 80, 'the founder keeps 80%: the judge\'s own "own" figure is ignored for the agreed stake');
  assert.equal(s.team, 1, 'she is on the team, with the pay every co-founder gets');
  const page = (s.storyPages || []).find((p: any) => p.id === 'partner');
  assert.ok(page, 'the partnership gets its page in the company story');
  assert.match(page.line, /trusted me with 20%/, 'her line names the share she actually got');
});

test('an offer she turns down costs no equity and adds nobody', () => {
  const { state, now } = atCofounder();
  const s: any = E.applyAiMove(state, 'Offer 2% and no salary', judge({ joins: false, stake: 20, verdict: 'bad', fx: { own: -15, team: 1, morale: -6 } }), now).state;
  assert.equal(s.flags.priya, 'declined');
  assert.equal(s.own, state.own, 'nobody joined, so no shares moved');
  assert.equal(s.team, state.team);
});

test('a reply that does not say she joins is a no, whatever else it claims', () => {
  const { state, now } = atCofounder();
  const s: any = E.applyAiMove(state, 'Ask her to wait a month', judge({ fx: { own: -15 } }), now).state;
  assert.equal(s.flags.priya, 'declined');
  assert.equal(s.own, state.own);
});

test('the agreed share stays inside what she would accept', () => {
  for (const [stake, own] of [[5, 100 - E.COF_STAKE.min], [90, 100 - E.COF_STAKE.max], [undefined, 100 - E.COF_STAKE.max], [27.6, 72]] as const) {
    const { state, now } = atCofounder();
    const s: any = E.applyAiMove(state, 'An offer', judge({ joins: true, stake }), now).state;
    assert.equal(s.own, own, `stake ${stake}`);
  }
});

test('long replies end at a full sentence, even after a short first line',()=>{
  const long='She reads it through the night. '.repeat(22)
  assert.ok(moveText(long,400).length<=400)
  assert.match(moveText(long,400),/night\.$/)
  assert.equal(moveText('She signs.',400),'She signs.')
  assert.equal(moveText('Yes. '+'a'.repeat(500),400),'Yes.')
})

test('the offer result follows the saved deal even when the judge tells the opposite story',()=>{
  const {state,now}=atCofounder()
  const decline=E.applyAiMove(state,'Offer 20%',judge({joins:false,t:'Signed for 20%. You own 80%.',fx:{own:-15}}),now).state
  assert.match(decline.out.t,/turns down/)
  assert.ok(decline.out.t.includes(decline.own+'%'))
  assert.doesNotMatch(decline.out.t,/20%|80%/)
  const accept=E.applyAiMove(state,'Offer 25%',judge({joins:true,stake:25,t:'No deal.'}),now).state
  assert.match(accept.out.t,/joins for 25%.*keep 75%/)
  assert.equal(accept.own,75)
  assert.equal(accept.team,1)
})

test('the judge is asked for a short reply: it is shown as the headline of the month', () => {
  const shape = replyShape({ title: 'A rival cuts prices', text: 'They undercut you by a fifth.' });
  const asked = Number(/(\d+) words at most/.exec(shape)?.[1]);
  assert.ok(asked > 0 && asked <= 35, 'a word limit, and a tight one');
  assert.match(shape, /two short sentences/);
});
