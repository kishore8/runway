import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as LP from '../lib/engine/late-payment.ts';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;

test('the scare is due once, in the garage, from the seventh month, while there is cash to lose', () => {
  const x = { phase: 'garage', month: 7, cash: 500_000, used: [] as string[] };
  assert.equal(LP.due(x), true);
  assert.equal(LP.due({ ...x, month: 6 }), false);
  assert.equal(LP.due({ ...x, phase: 'hq' }), false);
  assert.equal(LP.due({ ...x, cash: 0 }), false);
  assert.equal(LP.due({ ...x, used: [LP.ID] }), false);
});

test('there is no free answer: every choice costs money, customers, or a real chance of both', () => {
  const [pay, stop, wait] = LP.CARD.c as any[];
  assert.ok(pay.fx.cashPct < 0, 'the sure way out costs money');
  for (const bet of [stop, wait]) { assert.ok(bet.odds >= 0.4 && bet.odds <= 0.6); assert.ok(bet.lose.fx.cashPct < pay.fx.cashPct, 'losing the bet costs more than the sure way out'); }
  assert.ok(wait.lose.fx.cashPct <= -25, 'waiting can cost the month');
  assert.ok(LP.CARD.learn.length > 40);
});

test('it comes up in the garage from month seven, once, and never before', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'coffee', year: 2026, seed: 11, now: T0 } as any).state, now = T0, seenAt = 0, times = 0;
  const act = (a: any) => { const r = E.act(s, a, (now += 5000)); if (!r.error) s = r.state as any; };
  act({ type: 'dismiss' }); act({ type: 'ai', on: false }); // no written-for-you cards in a test: they wait on a server
  for (let k = 0; k < 40 && s.phase === 'garage'; k++) {
    if (s.card === LP.ID) { times++; if (!seenAt) seenAt = s.month; }
    if (s.pending) act({ type: 'dismiss' }); act({ type: 'choose', i: 0 }); for (let d = 0; d < 4 && s.pending; d++) act(s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }); act({ type: 'next' }); for (let d = 0; d < 4 && s.pending; d++) act(s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' });
    if (s.month > 12) break;
  }
  assert.ok(seenAt >= LP.FROM_MONTH, `seen in month ${seenAt}`);
  assert.equal(times, 1, 'once');
  assert.ok(s.used.includes(LP.ID));
});
