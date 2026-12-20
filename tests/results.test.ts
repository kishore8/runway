import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as RS from '../lib/engine/results.ts';

const plain: RS.Outcome = { bet: false, next: false, side: false, seen: 5, cash: -50_000, cashBefore: 5_000_000, morale: 2 };

test('an ordinary result goes to the feed', () => assert.equal(RS.interrupts(plain), false));

test('a bet, a next step, a loan on the side or a timeout still stops the game', () => {
  for (const o of [{ bet: true }, { next: true }, { side: true }, { timedOut: true }]) assert.equal(RS.interrupts({ ...plain, ...o }), true, JSON.stringify(o));
});

test('the first result of a run is shown in full', () => {
  assert.equal(RS.interrupts({ ...plain, seen: 0 }), true);
  assert.equal(RS.interrupts({ ...plain, seen: 1 }), false);
});

test('a hit the card did not show stops the game: a tenth of the cash, a big drop in morale, or equity', () => {
  assert.equal(RS.interrupts({ ...plain, cash: -500_000 }), true);
  assert.equal(RS.interrupts({ ...plain, cash: -499_999 }), false);
  assert.equal(RS.interrupts({ ...plain, cash: 2_000_000 }), false, 'money coming in is not a hit');
  assert.equal(RS.interrupts({ ...plain, morale: -8 }), true);
  assert.equal(RS.interrupts({ ...plain, own: -4 }), true);
});

test('the feed line reads as what was chosen, why it went that way, and what happened', () => {
  assert.equal(RS.line('A vendor asks for early payment', 'You pay. They remember it.'), 'A vendor asks for early payment: You pay. They remember it.');
  assert.equal(RS.line('A', 'B.', 'It helped that C.'), 'A: It helped that C. B.');
});

/* ---- through the engine ---- */
const E: any = await import('../lib/engine/core.ts');
const T0 = 1_800_000_000_000;
function campus(o: any = {}) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; s.cash = 50_000_000; Object.assign(s, o); E.bindView(s); return s;
}
const card = (c: any[]) => ({ k: 'event', e: { title: 'A vendor asks for early payment', c } });
const choose = (s: any, i = 0) => E.act(s, { type: 'ev', i }, T0 + 1000).state;

test('in the campus, a plain result after the first no longer leaves a screen to close', () => {
  let s = campus({ res: { n: 2 } });
  s.pending = card([{ l: 'Pay early', fx: { cash: -10_000 }, t: 'You pay. They remember it.' }, { l: 'Wait', fx: {}, t: 'They wait.' }]);
  s = choose(s);
  assert.equal(s.pending, null);
  assert.equal(s.res.n, 3); assert.equal(s.res.shown, 0);
  assert.equal(s.res.title, 'A vendor asks for early payment'); assert.equal(s.res.pick, 'Pay early');
  assert.ok((s.log || []).some((l: any) => /A vendor asks for early payment: You pay/.test(l.m)), 'the feed has it');
  // the full result is one action away
  const again = E.act(s, { type: 'lastResult' }, T0 + 2000).state;
  assert.equal(again.pending?.k, 'evout'); assert.equal(again.pending.r.t, 'You pay. They remember it.');
});

test('a new founder still sees the first result in full, and a bet always shows how it landed', () => {
  let s = campus();
  s.pending = card([{ l: 'Pay early', fx: { cash: -10_000 }, t: 'You pay.' }]);
  s = choose(s);
  assert.equal(s.pending?.k, 'evout'); assert.equal(s.res.shown, 1);
  s = campus({ res: { n: 9 } });
  s.pending = card([{ l: 'Bet on it', odds: 0.5, win: { fx: { hype: 5 }, t: 'It works.' }, lose: { fx: { hype: -5 }, t: 'It does not.' } }, { l: 'Pass', fx: {}, t: 'You pass.' }]);
  s = choose(s);
  assert.equal(s.pending?.k, 'evout');
});

test('a price the card showed is not a surprise, however large; a loan on the side still stops the game', () => {
  let s = campus({ res: { n: 9 } });
  s.pending = card([{ l: 'Settle', fx: { cash: -6_000_000 }, t: 'You settle.' }]);
  s = choose(s);
  assert.equal(s.pending, null);
  s = campus({ res: { n: 9 } });
  s.pending = card([{ l: 'Take the loan', fx: {}, loan: { k: 'debt', amt: 1_000_000, emi: 50_000, left: 24 }, t: 'The bank says yes.' }]);
  s = choose(s);
  assert.equal(s.pending?.k, 'evout');
});
