import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
const campus = () => { const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 4, now: T0, demo: true } as any).state; return s; };

test('investors want time between rounds', () => {
  const s = campus(); s.cash = 5e9; s.users = 1e6; s.lastRoundAt = s.mi || 0; s.goal = 1;
  E.bindView(s);
  const r = E.act(s, { type: 'pitch' }, T0 + 1000);
  assert.ok(!r.state.fr && !(r.state.pending && r.state.pending.k === 'pitch'), 'no new round straight after the last one');
});

test('a team at rock bottom starts quitting, and a founder at rock bottom burns out', () => {
  let s = campus(); s.cash = 5e9; let now = T0;
  for (let k = 0; k < 400 && s.phase === 'hq'; k++) {
    s.morale = 0; s.en = 0; now += 30_000;
    s = E.advance(s, now).state;
    for (let j = 0; j < 4 && s.pending; j++) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok((s.inbox || []).some((m: any) => m.title === 'People are quitting') || s.end === 'burnout', 'people quit');
  assert.equal(s.end, 'burnout');
});
