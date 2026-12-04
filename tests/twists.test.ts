import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { TWISTS, TWIST_KEYS, pickTwists } from '../lib/engine/twists.ts';

const T0 = Date.UTC(2026, 11, 4, 5, 0);
const start = (seed: number, origin = 'laidoff') =>
  E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0, country: 'in', origin } as any).state as any;

test('every run gets two different twists that fit the background', () => {
  for (let seed = 1; seed < 200; seed++) for (const o of ['laidoff', 'student', 'heir']) {
    const [a, b] = pickTwists(seed, o);
    assert.ok(a && b && a !== b);
    assert.ok(!((TWISTS as any)[a].not || []).includes(o) && !((TWISTS as any)[b].not || []).includes(o));
  }
});

test('players with the same choices still get different stories', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) seen.add(start(seed).twists.join('+'));
  assert.ok(seen.size >= 12, `only ${seen.size} different combinations in 30 runs`);
  for (const k of TWIST_KEYS) assert.ok([...Array(300)].some((_, i) => pickTwists(i + 1, 'laidoff').includes(k)) || (TWISTS as any)[k].not?.includes('laidoff'), `${k} can come up`);
});

test('the twists show up in the opening chapter', () => {
  const s = start(11);
  const t = JSON.stringify(s.pending || {}) + JSON.stringify(s.sceneQ || []);
  for (const k of s.twists) {
    const line = (TWISTS as any)[k].line()[0][1];
    assert.ok(t.includes(line.slice(0, 30)), `${k} line is in chapter 1`);
  }
});
