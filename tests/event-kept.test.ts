// A decision the engine deals this tick (here the board's plan for a stalled company) is never replaced by an
// "Upgrade needed" / "All builders are busy" notice from the player's own tap. e2e game 27 (UAE coffee, heir,
// careful) lost three board events that way and ran to the twelve-year cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
test('board events reach the player even when a build or upgrade is refused the same tick', () => {
  E.setCountry('ae');
  let lastN = 0; const lost: string[] = [];
  const r: any = play(9027, 'diligent', 'coffee', 'Dubai Silicon Oasis', 2026, 'ae', undefined, { origin: 'heir', onStep: (s: any) => {
    if ((s.platN || 0) !== lastN) { lastN = s.platN || 0; if (s.pending?.k !== 'event') lost.push(`m${s.mi}: ${s.pending?.k}`); }
  } } as any);
  E.setCountry('in');
  assert.deepEqual(lost, [], 'a board event was replaced before the player saw it');
  assert.ok(lastN > 0, 'the board raised the stall at least once');
  assert.ok(!r.errors, r.log?.join(' | '));
});
