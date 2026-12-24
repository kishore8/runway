// The engine copies the whole company before every action, refresh and one-second guess. That copy used to go
// through JSON text; cloneState walks the object instead (lib/engine/clone.ts). It must give exactly what the JSON
// round trip gave, share nothing with the original, and stay faster than the thing it replaced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cloneState } from '../lib/engine/clone.ts';
import { play } from './sim.ts';

const viaJson = (v: any) => JSON.parse(JSON.stringify(v));
/** Same values, same key order, same kind of zero. */
const same = (v: any, what: string) => {
  const got = cloneState(v), want = viaJson(v);
  assert.deepStrictEqual(got, want, what);
  assert.equal(JSON.stringify(got), JSON.stringify(want), what + ' (key order)');
};

test('awkward values come out exactly as JSON would write and read them', () => {
  class Desk { n = 3; hidden() { return 1; } }
  class Money { toJSON() { return '₹5 crore'; } }
  const sparse: any[] = [1, , 3]; // a hole
  const withProto = JSON.parse('{"__proto__": {"x": 1}, "a": 2}');
  const bare = Object.assign(Object.create(null), { a: 1, b: [NaN] });
  const cases: Record<string, any> = {
    'not-a-number and infinity become null': { a: NaN, b: Infinity, c: -Infinity, d: [NaN, -Infinity] },
    'undefined, functions and symbols are dropped from objects': { a: undefined, b: () => 1, c: Symbol('x'), d: 1 },
    'and become null inside arrays': [undefined, () => 1, Symbol('x'), 1],
    'holes become null': sparse,
    'dates become text': { at: new Date(1_800_000_000_000), list: [new Date(0)] },
    'maps and sets become empty objects': { m: new Map([[1, 2]]), s: new Set([1]) },
    'class instances keep their own fields only': { d: new Desk(), list: [new Desk()] },
    'toJSON decides': { m: new Money(), list: [new Money()], plain: { toJSON: () => 7 } },
    'a toJSON that returns nothing': { a: { toJSON: () => undefined }, list: [{ toJSON: () => undefined }] },
    'boxed values unwrap': { n: new Number(4), s: new String('x'), b: new Boolean(false) },
    'number-like keys keep JSON order': { b: 1, 10: 'ten', 2: 'two', a: 0 },
    'a key named __proto__ stays a key': withProto,
    'objects without a prototype': bare,
    'empty things': { a: {}, b: [], c: '', d: 0, e: null, f: false },
    'deep nesting': { a: [{ b: [{ c: [{ d: { e: [1, 'x', null, true] } }] }] }] },
    'typed arrays': { t: new Uint8Array([1, 2]) },
    'text with every kind of character': { t: 'Chai ₹20 "quoted" \\ \n \u2028 😀 \ud800' },
  };
  for (const [what, v] of Object.entries(cases)) same(v, what);
  assert.ok(Object.is(cloneState({ z: -0 }).z, 0), 'minus zero becomes zero');
  assert.ok(Object.prototype.hasOwnProperty.call(cloneState(withProto), '__proto__'), '__proto__ is an own key');
  assert.equal(Object.getPrototypeOf(cloneState(withProto)), Object.prototype, 'and never becomes the prototype');
  assert.equal(Object.getPrototypeOf(cloneState(bare)), Object.prototype);
});

test('values that are not objects behave as before, errors included', () => {
  for (const v of [null, 0, 5, 'x', true, false]) assert.deepStrictEqual(cloneState(v), viaJson(v));
  assert.equal(cloneState(NaN), null);
  for (const v of [undefined, () => 1, { toJSON: () => undefined }]) {
    assert.throws(() => viaJson(v), SyntaxError);
    assert.throws(() => cloneState(v), SyntaxError);
  }
  const loop: any = { a: 1 };
  loop.self = loop;
  assert.throws(() => cloneState(loop));
});

/** Every object and array inside a value. */
function parts(v: any, into = new Set<object>()) {
  if (v && typeof v === 'object') {
    into.add(v);
    for (const x of Array.isArray(v) ? v : Object.values(v)) parts(x, into);
  }
  return into;
}

test('whole companies, as the engine holds them: the same copy, and nothing shared', () => {
  const snaps: any[] = [];
  let checked = 0, steps = 0;
  const look = (s: any) => {
    // the state as the engine left it, not re-read from text: this is what act() and advance() are handed
    if (steps++ % 5) return;
    const got = cloneState(s), text = JSON.stringify(s);
    assert.equal(JSON.stringify(got), text, `month ${s.mi}, ${s.phase}`);
    assert.deepStrictEqual(got, JSON.parse(text));
    checked++;
    if (s.phase === 'hq' && (s.mi || 0) % 12 === 0 && snaps.length < 12) snaps.push(s);
  };
  play(21, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi: 60, onStep: look });
  play(22, 'risky', 'coffee', 'Mumbai', 2026, 'in', undefined, { maxMi: 60, onStep: look });
  assert.ok(checked >= 60, `only ${checked} states checked`);
  assert.ok(snaps.length >= 3, `only ${snaps.length} campus states kept`);
  for (const s of snaps) {
    const before = JSON.stringify(s), got = cloneState(s), mine = parts(s);
    for (const p of parts(got)) assert.ok(!mine.has(p), 'the copy holds a piece of the original');
    // wreck the copy: the original must not notice
    for (const p of parts(got)) for (const k of Object.keys(p)) delete (p as any)[k];
    assert.equal(JSON.stringify(s), before);
  }
});

test('it stays faster than the JSON round trip it replaced', () => {
  let late: any = null;
  play(23, 'diligent', 'logistics', 'Hyderabad', 2026, 'in', undefined, { maxMi: 70, onStep: (s: any) => { if (s.phase === 'hq') late = s; } });
  assert.ok(late, 'the company never reached the campus');
  late = viaJson(late); // as the server gets it from the database
  const time = (f: (v: any) => any) => { const t = performance.now(); for (let i = 0; i < 20; i++) f(late); return performance.now() - t; };
  for (let i = 0; i < 10; i++) { time(cloneState); time(viaJson); } // warm both up
  const a: number[] = [], b: number[] = [];
  for (let i = 0; i < 15; i++) { a.push(time(cloneState)); b.push(time(viaJson)); } // in turns, so a busy machine slows both
  const mid = (xs: number[]) => xs.sort((x, y) => x - y)[xs.length >> 1];
  // about three times as fast when measured alone; the test only insists it is clearly ahead
  assert.ok(mid(a) < mid(b) * 0.75, `copy ${mid(a).toFixed(2)} ms against JSON ${mid(b).toFixed(2)} ms for 20 copies of a ${Math.round(JSON.stringify(late).length / 1024)} KB company`);
});
