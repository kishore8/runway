// Every answer carries only the recent tail of the long histories; the screens that show them load
// the full lists once and join each newer tail on (lib/game/history.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
import { trimForClient, historyOf, withHistory } from '../lib/game/history.ts';

const states: any[] = [];
play(345, 'diligent', 'edtech', 'Kallang', 2026, 'sg', undefined, { origin: 'student', onStep: (s: any) => { if ((s.mi ?? 0) >= 30 && states.length < 400) states.push(JSON.parse(JSON.stringify(s))); } } as any);
E.setCountry('in');
const strip = (s: any) => { const { cut, ...r } = s; return r; };

test('a trimmed answer is much smaller, and the full history joins back exactly', () => {
  const a = states[0], pub = E.publicState(a), t = trimForClient(pub);
  const full = JSON.stringify(pub).length, cut = JSON.stringify(t).length;
  assert.ok(t.cut, 'long histories were cut');
  assert.ok(cut < full * 0.72, `answer ${cut} bytes vs ${full} untrimmed`); // one Operations line a month keeps the ledger short, so there is less to trim
  assert.deepEqual(withHistory(t, historyOf(a)), strip(pub));
});

test('history loaded earlier joins to a later answer\'s tail', () => {
  const early = states[0], late = states.find((s) => s.led.n - early.led.n >= 10 && s.led.n - early.led.n <= 30 && s.trail.length > early.trail.length);
  assert.ok(late.led.n > early.led.n, 'the game moved on');
  const got = withHistory(trimForClient(E.publicState(late)), historyOf(early));
  assert.ok(got, 'joined');
  assert.deepEqual(got.led.e, late.led.e.slice(-got.led.e.length));
  assert.deepEqual(got.trail.slice(-50), late.trail.slice(-50));
  assert.equal(JSON.stringify(got.led.e), JSON.stringify(late.led.e), 'every cash movement is there');
});

test('a history too old to join asks for a reload, an ended game is never cut', () => {
  const t = trimForClient(E.publicState(states[states.length - 1]));
  // more cash movements since the load than the tail holds: it cannot be joined
  const far = states.find((s) => s.led.n - states[0].led.n > 60);
  if (far) assert.equal(withHistory(trimForClient(E.publicState(far)), historyOf(states[0])), null);
  const ancient = { led: [{ m: 0, c: 'open', t: 'x', a: 0, b: 0 }], ledN: 1, trail: [{ t: 'nothing like it' }], revj: [], pbook: [] };
  assert.equal(withHistory(t, ancient), null);
  assert.equal(withHistory(t, null), null);
  const over = { ...E.publicState(states[0]), phase: 'over' };
  assert.equal(trimForClient(over), over);
  const plain = { phase: 'garage', led: { n: 2, e: [1, 2] }, trail: [] };
  assert.equal(withHistory(trimForClient(plain), null), plain, 'nothing cut: nothing to load');
});
