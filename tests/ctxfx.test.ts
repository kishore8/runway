// What a choice does depends on where the company stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
const T0 = 1_800_000_000_000;
function co(o: any) {
  const s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 9, now: T0, demo: true } as any).state;
  s.phase = 'hq'; Object.assign(s, o); E.bindView(s); return s;
}
const fx = (o: any, f: any) => { co(o); return (E as any).ctxFx(f); };
test('a morale boost lifts a low-morale team more; a blow hurts a low-morale team more', () => {
  assert.ok(fx({ morale: 30 }, { morale: 8 }).morale > fx({ morale: 90 }, { morale: 8 }).morale);
  assert.ok(fx({ morale: 30 }, { morale: -8 }).morale < fx({ morale: 90 }, { morale: -8 }).morale);
});
test('a scandal hurts a famous company more; buzz is worth less when already famous', () => {
  assert.ok(fx({ hype: 90 }, { hype: -6 }).hype < fx({ hype: 20 }, { hype: -6 }).hype);
  assert.ok(fx({ hype: 90 }, { hype: 6 }).hype < fx({ hype: 20 }, { hype: 6 }).hype);
});
test('effects keep their sign and other keys are untouched', () => {
  const r = fx({ morale: 99 }, { morale: 1, cash: -5000 }); assert.equal(Math.sign(r.morale), 1); assert.equal(r.cash, -5000);
});
