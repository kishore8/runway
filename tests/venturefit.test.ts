// A second business that fits the first (quick commerce -> own snack brand) is suggested and grows faster.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
test('quick commerce is offered fitting second businesses, and one started from the list is marked as a fit', () => {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'qcom', year: 2026, seed: 5, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7); s.cash = 5e10; E.bindView(s);
  const F: any[] = (E as any).ventureFits(); assert.ok(F.length >= 1, 'ideas offered'); assert.ok(F.every((f) => f.why));
  const r = E.act(s, { type: 'venture', sector: F[0].id } as any, T0); assert.ok(!r.error, r.error);
  assert.equal(r.state.divs.at(-1).fit, 1);
  E.bindView(r.state); assert.ok(!(E as any).ventureFits().some((f: any) => f.id === F[0].id), 'not offered twice');
});
