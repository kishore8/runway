// A batch of actions changes act()'s own result in place (owned) instead of deep-cloning it for every
// action. The result must be exactly what the cloning path gives.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

test('a batch applied in place equals the same batch applied with a clone per action', () => {
  const snaps: any[] = [];
  play(5, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { onStep: (s: any) => { if (s.phase === 'hq' && snaps.length < 40 && (s.mi || 0) % 3 === 0) snaps.push(JSON.parse(JSON.stringify(s))); } } as any);
  play(9, 'risky', 'coffee', 'London', 2026, 'uk', undefined, { onStep: (s: any) => { if (s.phase === 'hq' && snaps.length < 80 && (s.mi || 0) % 3 === 1) snaps.push(JSON.parse(JSON.stringify(s))); } } as any);
  assert.ok(snaps.length >= 20, `only ${snaps.length} states`);
  const batch = [{ type: 'collectAll' }, { type: 'ev', i: 0 }, { type: 'dismiss' }, { type: 'scene', i: 0 }, { type: 'nope' }, { type: 'collectAll' }, { type: 'ev', i: 1 }];
  for (const s0 of snaps) {
    const now = (s0.ts || 1_800_000_000_000) + 5_000;
    let a = s0, b = s0, owned = false;
    const ea: any[] = [], eb: any[] = [];
    for (const x of batch) {
      const ra = E.act(a, x, now); a = ra.state; ea.push(ra.error || '', ...ra.events);
      const rb = E.act(b, x, now, owned); b = rb.state; owned = true; eb.push(rb.error || '', ...rb.events);
    }
    assert.equal(JSON.stringify(b), JSON.stringify(a));
    assert.equal(JSON.stringify(eb), JSON.stringify(ea));
  }
});
