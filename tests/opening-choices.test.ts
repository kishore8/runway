// The first ten minutes: the co-founder card states what she brings (not only what she costs),
// and the Playbook question after a filing is an offer the founder can skip.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
function atCofounder(seed = 11) {
  let { state } = E.newGame({ name: 'Asha', co: 'Tapri Labs', city: 'Hyderabad', sector: 'saas', year: 2026, seed, now: T0 });
  let now = T0;
  for (const a of [{ type: 'dismiss' }, { type: 'workplace', i: 1 }, { type: 'doors' }]) { const r = E.act(state, a, ++now); if (!r.error) state = r.state; }
  E.bindView(state);
  const order: any = (E as any).firstOrderInfo();
  if (order) { const r = E.act(state, { type: 'firstOrder', i: 0, t: String(order.price) }, ++now); if (!r.error) state = r.state; }
  assert.equal(state.card, 'cofounder');
  return { state, now: now + 1 };
}

test('what the card says a co-founder brings is what the month then shows', () => {
  const { state, now } = atCofounder();
  E.bindView(state);
  const g = E.partnerBrings();
  assert.ok(g.users > 0 && g.morale > 0, 'the card has something to say for her');
  const joined: any = E.act(state, { type: 'choose', i: 0 }, now).state, solo: any = E.act(state, { type: 'choose', i: 1 }, now).state;
  assert.equal(joined.flags.priya, 'cofounder');
  assert.ok(joined.out.rep.nu - solo.out.rep.nu >= g.users, `she adds at least ${g.users} new customers in the first month (${joined.out.rep.nu} against ${solo.out.rep.nu})`);
  // morale is capped at 100 and other things move it in the same month, so the card's figures are compared by direction
  assert.ok(joined.morale > solo.morale, 'the team has more energy with her than without');
  assert.ok(g.soloMorale < 0, 'going it alone is shown as a cost too');
});

test('the question after a filing can be skipped, with no reward and no penalty', () => {
  let { state, now } = atCofounder();
  state = E.act(state, { type: 'choose', i: 1 }, ++now).state;
  // play on until the first filing is due, answering whatever the story asks with its first option
  for (let i = 0; i < 12 && !E.dueList().some((r: any) => r.id === 'dsc'); i++) {
    const p: any = state.pending;
    const a = p ? (p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }) : state.out ? { type: 'next' } : { type: 'choose', i: 0 };
    const r = E.act(state, a, ++now); if (!r.error) state = r.state; E.bindView(state);
  }
  E.bindView(state);
  assert.ok(E.dueList().some((r: any) => r.id === 'dsc'), 'the first filing comes due');
  if (state.pending) state = E.act(state, { type: 'dismiss' }, ++now).state;
  const quick:any = E.act(state, {type:'file', id:'dsc', on:false}, now+1).state
  assert.notEqual(quick.pending?.k,'quiz')
  const filed: any = E.act(state, { type: 'file', id: 'dsc' }, ++now).state;
  assert.equal(filed.pending?.k, 'quiz', 'filing still offers the question');
  assert.deepEqual(quick.reg.dsc,filed.reg.dsc)
  assert.equal(quick.cash,filed.cash)
  assert.equal(quick.hype,filed.hype)
  assert.equal(quick.morale,filed.morale)
  const skipped: any = E.act(filed, { type: 'dismiss' }, ++now).state;
  assert.notEqual(skipped.pending?.k, 'quiz', 'closing it moves on');
  assert.equal(skipped.hype, filed.hype); assert.equal(skipped.morale, filed.morale);
  assert.deepEqual(skipped.quiz || [0, 0], filed.quiz || [0, 0], 'a skipped question is not counted as answered');
  const answered: any = E.act(filed, { type: 'ans', i: 0 }, ++now).state;
  assert.equal(answered.pending?.k, 'qres', 'answering still works as before');
});
