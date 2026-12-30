// A breathing space between the cards the game raises: after one is dealt with, nothing new for BREATH seconds of play.
// What comes due in that time waits. Nothing is dropped.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import * as Breath from '../lib/engine/breathing.ts';

const T0 = 1_800_000_000_000;
function co(seed = 4) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.pending = null; s.inbox = []; s.endQ = []; s.pendingEv = null;
  s.nextEvent = 1e9; s.boardAt = 1e9; s.crunchAt = 1e9; s.cash = 5e10;
  return s;
}
const card = (title: string) => ({ title, text: 'A test.', c: [{ l: 'Yes', fx: {}, t: 'Done.' }, { l: 'No', fx: {}, t: 'Fine.' }] });
/** answer the card on screen, then close its result, as a player does */
const answer = (s: any, i = 0) => { s = E.act(s, { type: 'ev', i }, s.ts + 500).state; return E.act(s, { type: 'dismiss' }, s.ts + 500).state; };
const step = (s: any, seconds: number) => { const now = s.ts + seconds * 1000; return E.advance(s, now, 'live').state; };

test('the rule: a card the game raised pushes the space out; a screen the founder opened does not', () => {
  assert.equal(Breath.free(undefined, 0), true, 'a save from before this is free at once');
  const q = Breath.seen(undefined, 'event', 100);
  assert.equal(q.to, 100 + Breath.BREATH);
  assert.equal(Breath.free(q, 100 + Breath.BREATH - 1), false);
  assert.equal(Breath.free(q, 100 + Breath.BREATH), true);
  assert.deepEqual(Breath.seen(q, undefined, 120), q, 'nothing on screen: the space runs on');
  for (const own of ['city', 'pitch', 'deck', 'need']) assert.deepEqual(Breath.seen(q, own, 130), q, own);
  assert.equal(Breath.seen(q, 'qtr', 130).to, 130 + Breath.BREATH, 'while a raised card stays up, the space runs from when it is dealt with');
  assert.ok(Breath.BREATH < 120, 'shorter than a month: every month can still bring something');
});

test('in the game: a card that comes due right after another waits for the space, then opens', () => {
  let s: any = co();
  s.endQ = [card('First'), card('Second')];
  s = step(s, 2);
  assert.equal(s.pending?.e?.title, 'First');
  s = answer(s);
  const dealtAt = s.clock;
  assert.ok(!s.pending, 'answered, and the result read');
  // the second is due at once, and before this it opened in the same second
  for (let i = 0; i < 6; i++) { s = step(s, 5); if (s.pending) break; }
  assert.ok(!s.pending, 'nothing new in the first half minute');
  assert.equal(s.endQ.length, 1, 'and the second card is still waiting, not dropped');
  for (let i = 0; i < 12 && !s.pending; i++) s = step(s, 5);
  assert.equal(s.pending?.e?.title, 'Second');
  assert.ok(s.clock - dealtAt >= Breath.BREATH, `opened ${Math.round(s.clock - dealtAt)}s after the first was dealt with`);
});

test('the next event waits too, and is not lost', () => {
  let s: any = co();
  s.endQ = [card('First')];
  s = step(s, 2);
  s = answer(s);
  s.nextEvent = s.clock + 3; // an event falls due three seconds later
  for (let i = 0; i < 6; i++) { s = step(s, 5); assert.ok(!s.pending, 'held at ' + i); }
  let opened = false;
  for (let i = 0; i < 20 && !opened; i++) { s = step(s, 5); opened = !!s.pending || (s.events || []).length > 0 || s.nextEvent > s.clock + 60; }
  assert.ok(opened, 'once the space is over the event is raised (or asked of the game master)');
});

test('opening your own screen neither buys quiet nor is stopped by it', () => {
  let s: any = co();
  s.endQ = [card('First')];
  s = step(s, 2);
  s = answer(s);
  assert.equal(Breath.free(s.quiet, s.clock), false);
  const before = s.quiet.to;
  // a founder's own tap still works inside the space
  const r = E.act(s, { type: 'buyRival' }, s.ts + 800);
  assert.notEqual(r.error, 'quiet');
  assert.equal(r.state.quiet.to, before);
});

test('a save in the middle of the space keeps it, and a save from before this plays on', () => {
  let s: any = co();
  s.endQ = [card('First'), card('Second')];
  s = step(s, 2);
  s = answer(s);
  const again = JSON.parse(JSON.stringify(s));
  assert.equal(step(again, 5).pending, step(s, 5).pending);
  const old: any = co(); delete old.quiet; old.endQ = [card('First')];
  assert.equal(step(old, 2).pending?.e?.title, 'First', 'no space recorded: free at once');
});
