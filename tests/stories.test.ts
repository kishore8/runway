// Stories you care about: read time per kind of story tilts what comes next, gently.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { storyWeight } from '../lib/engine2/brain/index.ts';
const T0 = 1_800_000_000_000;

test('kinds you read closely come more often, kinds you skim less, within limits', () => {
  const eng = { people: { v: 1.2, n: 5 }, money: { v: 0.2, n: 5 }, rival: { v: 0.7, n: 5 } };
  assert.ok(storyWeight('people', eng) > 1);
  assert.ok(storyWeight('money', eng) < 1 && storyWeight('money', eng) >= 0.85, 'trouble you skim still comes');
  assert.equal(storyWeight('media', eng), 1, 'not enough seen yet');
});

test('answering an event records how closely you read it', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  let now = T0, n = 0;
  for (let k = 0; k < 2000 && n < 3; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending?.k === 'event') { s = E.act(s, { type: 'ev', i: 0, rt: 60000 } as any, now).state; n++; }
    else if (s.pending) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(n >= 1, 'an event came');
  const tot = Object.values(s.eng || {}).reduce((a: number, g: any) => a + g.n, 0);
  assert.equal(tot, n, 'every answered event was recorded');
});

test('answering a story records an anonymous choice for "what other founders did"', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  let now = T0, ev: any = null;
  for (let k = 0; k < 2000 && !ev; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending?.k === 'event') { const r = E.act(s, { type: 'ev', i: 0 } as any, now); s = r.state; ev = (r.events || []).find((e: any) => e.t === 'choice'); }
    else if (s.pending) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(ev, 'a choice event was emitted');
  assert.ok(ev.ev && ev.c && (ev.good === 0 || ev.good === 1));
  assert.equal(Object.keys(ev).sort().join(','), 'c,ev,good,t', 'nothing about the player');
});
