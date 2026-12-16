// A decision the engine deals this tick (here the board's plan for a stalled company) is never replaced by an
// "Upgrade needed" / "All builders are busy" notice from the player's own tap. e2e game 27 (UAE coffee, heir,
// careful) lost three board events that way and ran to the twelve-year cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
test('board events reach the player even when a build or upgrade is refused the same tick', () => {
  E.setCountry('ae');
  // which companies stall shifts whenever a story changes, so keep playing (at least three games) until one does
  let raised = 0; const lost: string[] = [], errs: string[] = [];
  for (let n = 0; n < 16 && (n < 3 || !raised); n++) {
    const seed = 9034 - n, style = n % 3 === 2 ? 'risky' : 'diligent';
    let lastN = 0;
    const r: any = play(seed, style as any, 'coffee', 'Dubai Silicon Oasis', 2026, 'ae', undefined, { origin: 'heir', onStep: (s: any) => {
      if ((s.platN || 0) !== lastN) { lastN = s.platN || 0; if (s.pending?.k !== 'event') lost.push(`${seed}/${style} m${s.mi}: ${s.pending?.k}`); }
    } } as any);
    raised += lastN; if (r.errors) errs.push(r.log?.join(' | '));
  }
  E.setCountry('in');
  assert.deepEqual(lost, [], 'a board event was replaced before the player saw it');
  assert.ok(raised > 0, 'the board raised a stall at least once');
  assert.deepEqual(errs, []);
});
