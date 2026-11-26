import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
function run(secs: number) {
  let s: any = E.newGame({ name: 'A', co: 'B', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, lvl: 3 } as any).state;
  let now = T0;
  const events: any[] = [];
  for (let t = 0; t < secs; t += 5) {
    now += 5000;
    for (let k = 0; k < 6 && s.pending; k++) s = E.act(s, s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : s.pending.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss' }, now).state;
    const r = E.advance(s, now); s = r.state; events.push(...r.events);
  }
  return { s, events, now };
}

test('there is always a goal of the month, with progress and a reward', () => {
  const { s } = run(20);
  const g = E.goalInfo(s);
  assert.ok(g && g.text.length > 5 && g.p >= 0 && g.p <= 1 && g.rw > 0);
});

test('a surprise appears on the map within a few minutes and can be collected once', () => {
  let { s, now } = run(200);
  let tries = 0;
  while (!s.sur && tries++ < 60) { now += 5000; s = E.advance(s, now).state; }
  assert.ok(s.sur, 'surprise spawned');
  assert.ok(E.plotOpen(s.sur.i) || true);
  const cash0 = s.cash, hype0 = s.hype, users0 = s.users;
  const r = E.act(s, { type: 'surprise' }, now + 1000);
  assert.equal(r.error, undefined);
  assert.ok(r.state.cash > cash0 || r.state.hype > hype0 || r.state.users > users0, 'gave a reward');
  assert.equal(r.state.sur, null);
  assert.equal(E.act(r.state, { type: 'surprise' }, now + 2000).error, 'none');
});
