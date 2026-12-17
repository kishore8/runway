// The inbox never piles up: every decision has a deadline (3 months by default) and notes are filed after two months,
// so a founder who ignores it for years still sees a short list.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
const game = (o: any = {}) => { const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 5, now: T0, demo: true, ...o } as any).state; s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); return s; };

test('ignoring the inbox for years leaves only a handful of open items', () => {
  let s: any = game(); s.cash = 5e8; let now = T0, worst = 0;
  for (let k = 0; k < 3600; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.phase === 'over') break;
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
    const open = (s.inbox || []).filter((m: any) => (m.c && m.c.length && !m.res) || (!(m.c && m.c.length) && !m.read)).length;
    worst = Math.max(worst, open);
    for (const m of s.inbox || []) if (m.c && m.c.length && !m.res) assert.ok(m.exp != null, 'every open decision has a deadline: ' + m.title);
  }
  assert.ok(worst <= 8, 'at most 8 open items at once, saw ' + worst);
});
