// act() keeps the trail's per-decision context in module variables. It must not carry over from one call
// to the next: on the server, the next call can be another player's game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

test('an action gives the same result whatever was played before it', () => {
  const snaps: any[] = [];
  play(5, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { onStep: (s: any) => { if (s.phase === 'hq' && snaps.length < 40 && (s.mi || 0) % 3 === 0) snaps.push(JSON.parse(JSON.stringify(s))); } } as any);
  play(9, 'risky', 'coffee', 'London', 2026, 'uk', undefined, { onStep: (s: any) => { if (s.phase === 'hq' && snaps.length < 80 && (s.mi || 0) % 3 === 1) snaps.push(JSON.parse(JSON.stringify(s))); } } as any);
  const run = (s: any) => JSON.stringify(E.act(s, { type: 'collectAll' }, (s.ts || 1_800_000_000_000) + 5_000).state);
  const alone = snaps.map(run);
  // the same calls, each right after an action on a different game that fails (its context is left behind)
  for (let i = 0; i < snaps.length; i++) {
    const o = snaps[(i + 7) % snaps.length];
    E.act(o, { type: 'ev', i: 9 }, (o.ts || 1_800_000_000_000) + 5_000);
    E.act(o, { type: 'collectAll' }, (o.ts || 1_800_000_000_000) + 5_000);
    assert.equal(run(snaps[i]), alone[i], `state ${i}`);
  }
});
