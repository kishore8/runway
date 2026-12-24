// The campus grows from what the company does: earned, never bought, and some of it never runs out.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { keepsakes, putUp, waiting } from '../lib/engine/keepsakes.ts';
import { play } from './sim.ts';

const h = { people: 30, round: (i: number) => ['Seed', 'Series A'][i] };
const co = (x: any = {}) => ({ phase: 'hq', co: 'Kite', mi: 26, cities: ['Pune'], launched: [], cap: [], goal: 0, flags: {}, ...x });

test('nothing before there is a campus, and only what was done', () => {
  assert.deepEqual(keepsakes(co({ phase: 'garage' }), h), []);
  assert.deepEqual(keepsakes(co(), h).map((k) => [k.id, k.have]), [['tree', 2], ['bikes', 1]]);
  const full = keepsakes(co({ firstOrder: { buyer: 'Dev' }, cities: ['Pune', 'Mumbai', 'Chennai'], launched: [{ n: 'Night roast' }], cap: [{ kind: 'inv' }], goal: 2, listed: 1, uni: 2, flags: { winter: 'kind' } }), h);
  assert.equal(full.length, 9);
  assert.match(full.find((k) => k.id === 'sign')!.why, /Chennai/);
  assert.match(full.find((k) => k.id === 'stone')!.why, /Series A/);
});

test('trees, signs and cases keep coming for as long as the company does', () => {
  const late = keepsakes(co({ mi: 12 * 40, cities: Array.from({ length: 16 }, (_, i) => 'C' + i), launched: Array.from({ length: 30 }, () => ({ n: 'x' })) }), h);
  const have = Object.fromEntries(late.map((k) => [k.id, k.have]));
  assert.deepEqual([have.tree, have.sign, have.case], [40, 15, 30]);
});

test('you can put up what you earned, once each', () => {
  const s: any = co(), list = () => keepsakes(s, h);
  assert.equal(waiting(list()), 3);
  assert.ok(putUp(s, 'tree', list())); assert.ok(putUp(s, 'tree', list())); assert.equal(putUp(s, 'tree', list()), null);
  assert.equal(putUp(s, 'bell', list()), null);
  assert.equal(waiting(list()), 1);
});

test('played for real: putting one up costs nothing and is refused when there is nothing to put up', () => {
  const r: any = play(5201, 'diligent', 'coffee', 'Pune', 2026, 'in', undefined, { maxMi: 30 });
  let s = r.state; assert.equal(s.phase, 'hq'); s.pending = null; E.bindView(s);
  const tree = E.keepsNow().find((k) => k.id === 'tree')!; assert.ok(tree.have >= 2);
  const a: any = E.act(s, { type: 'keep', id: 'tree' } as any, s.ts); assert.ok(!a.error, String(a.error));
  assert.equal(a.state.keeps.tree, 1); assert.ok(Math.abs(a.state.cash - s.cash) < 1);
  assert.ok((E.act(a.state, { type: 'keep', id: 'horn' } as any, s.ts) as any).error);
});
