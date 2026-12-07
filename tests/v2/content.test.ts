// Fresh content: every story is well-formed, reachable, and teaches something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORIES, CAST, matches } from '../../lib/engine2/game/content/index.ts';
import * as G from '../../lib/engine2/game/api.ts';
import { play } from './sim.ts';

test('every story has a lesson, at least two choices, and an outcome for each choice', () => {
  const ids = new Set<string>();
  for (const s of STORIES) {
    assert.ok(!ids.has(s.id), 'duplicate id ' + s.id); ids.add(s.id);
    assert.ok(s.learn && s.learn.length > 30, s.id + ' lesson');
    assert.ok(s.choices.length >= 2, s.id + ' choices');
    for (const c of s.choices) {
      assert.ok(c.after, s.id + ' outcome text');
      if (c.odds != null) assert.ok(c.failAfter && c.fail, s.id + ' a risky choice needs a failure path');
    }
    for (const [w] of s.lines || []) assert.ok(CAST[w], s.id + ' unknown speaker ' + w);
  }
});

test('plain language: no dashes used as punctuation, no exclamation marks', () => {
  for (const s of STORIES) for (const t of [s.title, s.text, s.learn, ...s.choices.flatMap((c) => [c.label, c.after, c.failAfter || ''])]) {
    assert.ok(!/ — | – |!/.test(t), `${s.id}: ${t}`);
  }
});

test('arc steps only refer to flags some earlier choice sets', () => {
  const set = new Set<string>();
  for (const s of STORIES) for (const c of s.choices) for (const k of Object.keys(c.flag || {})) set.add(k);
  for (const s of STORIES) {
    for (const [k, v] of Object.entries(s.when.flag || {})) if (v !== null) assert.ok(set.has(k), `${s.id} waits on ${k}`);
    if (s.when.since) assert.ok(set.has(s.when.since[0]), `${s.id} since ${s.when.since[0]}`);
  }
});

test('stories are reached in play: most fire across a batch of games', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const sector = (['saas', 'fintech', 'market', 'd2c', 'edtech', 'health'] as const)[i % 6];
    let s: any = G.newGame({ name: 'B', co: 'B', city: 'Pune', sector, seed: 500 + i, cofounder: i % 2 === 0 });
    s = play(500 + i, (['careful', 'risky', 'lazy'] as const)[i % 3], sector);
    Object.keys(s.seen).forEach((k) => seen.add(k));
  }
  const share = seen.size / STORIES.length;
  assert.ok(share > 0.6, `only ${seen.size} of ${STORIES.length} stories fired`);
});

test('conditions: a garage story does not fire after launch', () => {
  const s: any = G.newGame({ name: 'B', co: 'B', city: 'Pune', sector: 'saas', seed: 1 });
  const g = STORIES.find((x) => x.id === 'g_talk_first')!;
  s.mi = 2; assert.ok(matches(s, g.when));
  s.launched = true; assert.ok(!matches(s, g.when));
});
