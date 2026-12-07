import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { needsSave } from '../lib/game/save-policy.ts';

/* A refresh is read-only unless something happened. Checks the rule with the real engine:
   a campus where nothing happens for 20 seconds is not saved; a minute later it is. */
test('a quiet refresh is not saved, an eventful one is', () => {
  let s: any = E.newGame({ name: 'R', co: 'R', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: 1_000, demo: true } as any).state;
  let now = 1_000;
  for (let k = 0; k < 8 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  assert.equal(s.phase, 'hq');
  let quiet = 0, saved = 0;
  for (let k = 0; k < 60; k++) {
    now += 20_000;
    const r = E.advance(s, now);
    if (needsSave(s, r.state, r.events, false, now)) { saved++; s = r.state; if (s.pending) s = E.act(s, { type: 'dismiss' }, now).state; }
    else quiet++;
  }
  // the demo campus runs months very fast, so it has far more events than real play; even so, many refreshes are skipped
  assert.ok(quiet >= 20, `many refreshes are read-only (quiet ${quiet}, saved ${saved})`);
  assert.ok(saved > 0, 'time still gets saved at least once a minute');
});

test('the rule saves new months, new popups, finished buildings and daily bonuses', () => {
  const base: any = { phase: 'hq', mi: 5, month: 5, goal: 1, pending: null, b: [{ lvl: 1 }], pend: [], ts: 0 };
  const now = 10_000;
  assert.equal(needsSave(base, { ...base }, [], false, now), false, 'nothing changed');
  assert.equal(needsSave(base, { ...base, mi: 6 }, [], false, now), true, 'a month closed');
  assert.equal(needsSave(base, { ...base, pending: { k: 'event' } }, [], false, now), true, 'a popup appeared');
  assert.equal(needsSave(base, { ...base, b: [{ lvl: 2 }] }, [], false, now), true, 'a building finished');
  assert.equal(needsSave(base, { ...base }, [{ t: 'raid' } as any], false, now), true, 'something worth telling happened');
  assert.equal(needsSave(base, { ...base }, [{ t: 'toast' } as any], false, now), false, 'just a toast');
  assert.equal(needsSave(base, { ...base }, [], true, now), true, 'daily bonus or raids');
  assert.equal(needsSave(base, { ...base }, [], false, 61_000), true, 'a minute since the last save');
});
