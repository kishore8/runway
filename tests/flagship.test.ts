// The Flagship HQ (HQ level 7) opens after a Series B or a listing: more desks, and an R&D lab that builds two
// products at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
function big(goal: number) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 21, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.b.find((b: any) => b.t === 'hq').lvl = 6; s.goal = goal; s.cash = 5e9; s.builders = 3;
  return s;
}
const hqI = (s: any) => s.b.find((b: any) => b.t === 'hq').i;

test('HQ stops at level 6 until a Series B; after it, the Flagship HQ adds desks', () => {
  let s: any = big(1);
  let r = E.act(s, { type: 'upgrade', i: hqI(s) } as any, T0); assert.equal(r.state.b.find((b: any) => b.t === 'hq').up || 0, 0, 'no upgrade before a Series B');
  s = big(3); E.bindView(s); const before = E.seats();
  r = E.act(s, { type: 'upgrade', i: hqI(s) } as any, T0); assert.ok(!r.error, r.error); s = r.state;
  const hq = s.b.find((b: any) => b.t === 'hq'); hq.lvl = 7; hq.up = 0; E.bindView(s);
  assert.equal(E.seats(), before + 9);
});

test('the R&D lab builds two products at once', () => {
  let s: any = big(3); const hq = s.b.find((b: any) => b.t === 'hq'); hq.lvl = 7; s.staff = { ...s.staff, eng: 4 };
  E.bindView(s); let L: any = (E as any).launchInfo();
  assert.equal(L.slots, 2);
  let r = E.act(s, { type: 'launch', id: L.list[0].id } as any, T0); assert.ok(!r.error, r.error); s = r.state;
  E.bindView(s); L = (E as any).launchInfo();
  r = E.act(s, { type: 'launch', id: L.list[0].id } as any, T0 + 1000); assert.ok(!r.error, r.error); s = r.state;
  assert.ok(s.launch && s.launchB, 'two builds running');
  E.bindView(s); L = (E as any).launchInfo(); assert.equal(L.free, 0);
  assert.equal(E.act(s, { type: 'launch', id: L.list[0].id } as any, T0 + 2000).error, 'busy');
});
