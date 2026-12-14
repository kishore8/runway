// The extra HQ events are well formed, and every follow-up part has an earlier choice that leads to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { H_EXTRA } from '../lib/engine/events-more.ts';

test('extra events are well formed and their chains connect', () => {
  const titles = new Set<string>();
  const setBy = new Map<string, Set<any>>();
  for (const e of H_EXTRA) {
    assert.ok(!titles.has(e.title), 'duplicate title ' + e.title); titles.add(e.title);
    assert.ok(e.text && e.text.length > 20, e.title);
    assert.ok(e.c.length >= 2 && e.c.length <= 4, e.title);
    for (const c of e.c) {
      assert.ok(c.l, e.title);
      if (c.odds) assert.ok(c.win?.t && c.lose?.t && c.odds > 0 && c.odds < 1, e.title + ': ' + c.l);
      else assert.ok(c.t, e.title + ': ' + c.l);
      for (const [k, v] of Object.entries(c.flag || {})) { if (!setBy.has(k)) setBy.set(k, new Set()); setBy.get(k)!.add(v); }
    }
  }
  // every follow-up reads a flag some earlier choice sets
  for (const e of H_EXTRA.filter((x) => x.follow)) {
    const src = String(e.when), used = [...src.matchAll(/F\(S, '(\w+)'\) === '(\w+)'/g)];
    assert.ok(used.length, 'follow-up without a condition: ' + e.title);
    for (const [, k, v] of used) assert.ok(setBy.get(k)?.has(v), `${e.title}: nothing sets ${k}=${v}`);
  }
  // follow-ups can only appear for players who made the matching choice: a fresh company sees none
  const fresh = { flags: {}, goal: 3, morale: 60, hype: 40, cities: ['A'], country: 'in', style: { risk: 2, safe: 2 } };
  assert.equal(H_EXTRA.filter((e) => e.follow && e.when && e.when(fresh)).length, 0);
});
