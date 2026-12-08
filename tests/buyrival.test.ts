// Buying your rival: priced by their strength, once a year, needs a Series A; a new, smaller rival follows.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
function co(seed: number) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  s.rival = { n: 'Zingo', price: 1, str: .25, q: .9 }; s.goal = 1; s.cash = 5e10; s.hype = 80;
  return s;
}
test('a weak rival costs less and is likelier to say yes than a strong one', () => {
  const s = co(3); E.bindView(s); const weak: any = (E as any).buyRivalInfo();
  s.rival.str = .8; E.bindView(s); const strong: any = (E as any).buyRivalInfo();
  assert.ok(weak.ask < strong.ask && weak.odds > strong.odds, JSON.stringify({ weak, strong }));
});
test('an offer needs a Series A, and after one offer the board waits a year', () => {
  let s: any = co(4); s.goal = 0; assert.equal(E.act(s, { type: 'buyRival' }, T0).error, 'round');
  s = co(4); const r = E.act(s, { type: 'buyRival' }, T0); assert.ok(!r.error, r.error);
  const after = r.state; assert.ok(after.rival.n !== 'Zingo' || after.rival.str > .25, 'either bought (new rival) or refused (stronger)');
  assert.equal(E.act(after, { type: 'buyRival' }, T0 + 1000).error, 'wait');
});
