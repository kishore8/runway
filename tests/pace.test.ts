import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 10, 1);

/** Play one garage month: clear any popup, pick the first choice, return the state with an outcome showing. */
function oneMonth(state: any, now: number) {
  let s = state;
  for (let i = 0; i < 12 && !s.out; i++) {
    if (s.pending) { s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'quiz' ? { type: 'ans', i: 0 } : { type: 'dismiss' }, now).state; continue; }
    if (s.card === 'ai_wait') { s = E.applyAiCard(s, null, 'card', now).state; continue; }
    s = E.act(s, { type: 'choose', i: 0 }, now).state;
  }
  return s;
}

test('old games and pace 1 stay instant', () => {
  let { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0 });
  state = oneMonth(state, T0 + 1000);
  const r = E.act(state, { type: 'next' }, T0 + 2000);
  assert.notEqual(r.error, 'wait');
  assert.ok(!r.state.gateAt);
});

test('paced games gate the next garage month, and a rewarded skip opens it', () => {
  let { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, pace: 4 } as any);
  assert.equal(state.pace, 4);
  let now = T0 + 1000;
  state = oneMonth(state, now);
  state = E.act(state, { type: 'next' }, now).state;
  assert.ok(state.gateAt > now, 'a wait is set after a month');
  state = oneMonth(state, now + 1000);
  const blocked = E.act(state, { type: 'next' }, now + 2000);
  assert.equal(blocked.error, 'wait');
  const skipped = E.grantSkip(state, 900, now + 2000);
  assert.ok(!('error' in skipped && skipped.error), 'skip applies');
  const after = E.act(skipped.state, { type: 'next' }, now + 3000);
  assert.notEqual(after.error, 'wait');
});

test('a rewarded skip with nothing waiting is refused', () => {
  const { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, pace: 4 } as any);
  const r = E.grantSkip(state, 900, T0 + 10);
  assert.equal((r as any).error, 'nothing to speed up');
});
