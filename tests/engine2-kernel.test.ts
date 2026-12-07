import test from 'node:test';
import assert from 'node:assert/strict';
import { draw, stream } from '../lib/engine2/kernel/rng.ts';
import { Registry } from '../lib/engine2/kernel/registry.ts';
import { runAction, runMonth } from '../lib/engine2/kernel/kernel.ts';
import { allowanceAt, refill, sooner, ALLOWANCE } from '../lib/engine2/kernel/clock.ts';

test('random streams: same seed and draw give the same number; streams never share dice', () => {
  assert.equal(draw(7, 'events', 3), draw(7, 'events', 3));
  assert.notEqual(draw(7, 'events', 3), draw(8, 'events', 3));
  const a: any = {}, b: any = {};
  const ev1 = stream(7, 'events', a), ev2 = stream(7, 'events', b), people = stream(7, 'people', b);
  const x1 = [ev1.next(), ev1.next(), ev1.next()];
  people.next(); people.next(); // extra draws in another system
  const x2 = [ev2.next(), ev2.next(), ev2.next()];
  assert.deepEqual(x1, x2, 'drawing from people does not move the events stream');
  // roughly uniform
  const s = stream(1, 'u', {}); let sum = 0; for (let i = 0; i < 5000; i++) sum += s.next();
  assert.ok(Math.abs(sum / 5000 - 0.5) < 0.02);
});

test('registry: one owner per action; refused actions leave the state untouched; months run every system', () => {
  const reg = new Registry();
  reg.add({ id: 'a', actions: { ping: (ctx) => { ctx.state.n = (ctx.state.n || 0) + 1; ctx.emit({ t: 'pinged' }); } }, month: (ctx) => { ctx.state.ma = (ctx.state.ma || 0) + 1; } });
  reg.add({ id: 'b', on: { pinged: (ctx) => { ctx.state.heard = true; } }, actions: { no: () => 'not now' }, month: (ctx) => { ctx.state.mb = ctx.rng('b').int(100); } });
  assert.throws(() => reg.add({ id: 'c', actions: { ping: () => {} } }), /claimed by both/);
  const s0 = { seed: 3, n: 0 };
  const r = runAction(reg, s0, { type: 'ping' }, 1);
  assert.equal(r.state.n, 1); assert.equal(r.state.heard, true); assert.equal(s0.n, 0, 'input state is not changed');
  assert.ok(r.events.some((e) => e.t === 'pinged'));
  const r2 = runAction(reg, r.state, { type: 'no' }, 1);
  assert.equal(r2.error, 'not now'); assert.equal(r2.state, r.state);
  assert.equal(runAction(reg, s0, { type: 'nope' }, 1).error, 'unknown action');
  const m = runMonth(reg, r.state, 1);
  assert.equal(m.state.ma, 1); assert.ok(m.state.mb >= 0); assert.ok(m.events.some((e) => e.t === 'month.closed'));
});

test('clock: one month every three hours, saved up to ten; work brings the month sooner', () => {
  const T0 = Date.UTC(2026, 11, 7, 3);
  assert.equal(allowanceAt({ b: 0, t: T0 }, T0 + 3 * 3600e3 + 1).left, 1);
  assert.equal(allowanceAt({ b: 0, t: T0 }, T0 + 100 * 3600e3).left, ALLOWANCE.max);
  assert.equal(refill({ b: 9, t: 0 }, 10 * ALLOWANCE.everyMs).b, ALLOWANCE.max);
  const a = { b: 0, t: T0 };
  assert.equal(allowanceAt(sooner(a, 25 * 6e4, T0 + 1000), T0 + 1000).inMs, allowanceAt(a, T0 + 1000).inMs - 25 * 6e4);
});
