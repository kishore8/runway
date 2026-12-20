// The city shows what the company needs: every "Right now" need has a place on the campus,
// on the building that does that job when there is one, otherwise on the HQ.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

/** Company states along one bot game where the campus has needs. */
function campusStates() {
  const out: any[] = [];
  play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 34, onStep: (s: any) => {
    if (s.phase !== 'hq' || s.pending || out.length >= 40) return;
    E.bindView(s);
    if ((E.needs() || []).length) out.push(JSON.parse(JSON.stringify(s)));
  } } as any);
  return out;
}

test('every pressing need has a building to stand on, and it is the right one', () => {
  const states = campusStates();
  assert.ok(states.length > 5, 'the bot game has months with needs');
  let onOwn = 0, onHq = 0;
  for (const s of states) {
    E.bindView(s);
    const needs: any[] = E.needs().slice(0, 2), spots = E.needSpots();
    assert.equal(spots.length, needs.length, 'one spot per need, the two most pressing only');
    spots.forEach((sp, n) => {
      assert.equal(sp.t, needs[n].t); assert.equal(sp.why, needs[n].why);
      const b = s.b.find((x: any) => x.i === sp.i);
      assert.ok(b && b.lvl > 0, 'the spot is a finished building on the campus');
      if (sp.k === 'b' && s.b.some((x: any) => x.t === sp.t && x.lvl > 0)) {
        assert.equal(b.t, sp.t, 'a building need sits on that kind of building when the company has one');
        assert.ok(sp.here, 'and says so, so the sheet can point at its own upgrade');
        assert.ok(s.b.filter((x: any) => x.t === sp.t && x.lvl > 0).every((x: any) => x.lvl >= b.lvl), 'the least developed one');
        onOwn++;
      } else if (b.t === 'hq') { assert.equal(sp.here, false); onHq++; }
    });
  }
  assert.ok(onOwn + onHq > 0);
});

test('outside the campus there is nothing to show', () => {
  const { state } = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 11, now: 1_800_000_000_000 });
  E.bindView(state);
  assert.deepEqual(E.needSpots(), []);
});
