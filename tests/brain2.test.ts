import test from 'node:test';
import assert from 'node:assert/strict';
import { turfTap } from './turf-tap.ts';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;

test('the brain reads the company and aims the next event at its weakest spot, saying why', () => {
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 21, now: T0, demo: true } as any).state;
  s.cash = 5e9; s.staff = { ...(s.staff || {}), sup: 0 }; E.bindView(s); s.users = Math.round(E.cap() * 0.7); s.morale = 80;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); // this week's shared event already seen: keep the dice the same
  E.bindView(s);
  const b: any = (E as any).brainInfo();
  assert.ok(b.pressures.length && b.pressures[0].k === 'support', `support is the top strain: ${JSON.stringify(b.pressures)}`);
  assert.ok(/support covers \d+%/.test(b.pressures[0].why));
  let now = T0, whys = 0, support = 0, events = 0;
  for (let k = 0; k < 900 && events < 20; k++) {
    now += 30_000; s = E.advance(s, now).state; s.staff.sup = 0;
    const p = s.pending;
    if (p?.k === 'event') { events++; if (p.e.why) whys++; if (/support covers/.test(p.e.why || '')) support++; s = E.act(s, { type: 'ev', i: 0 }, now).state; }
    else if (p) s = E.act(s, p.k === 'turf' ? turfTap(s) : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  assert.ok(events >= 5, `events happened (${events})`);
  assert.ok(whys >= 2, `events explain why (${whys} of ${events})`);
  assert.ok(support >= 1, `at least one event came from thin support (${support})`);
});
