// Career map, your life and the playbook album: progress across companies.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { careerMap, homeOf } from '../lib/engine/career.ts';
const T0 = 1_800_000_000_000;

test('the career map marks what you have done and shows the next stop', () => {
  const m = careerMap({ badges: ['pvt', 'hire1'], bestGoal: 0, best: null, level: 1, runs: 1, cards: 0, crew: 0, earned: 0 });
  assert.equal(m.chapters[0].stops.filter((s) => s.done).length, 3);
  assert.deepEqual(m.next, { ch: 0, id: 'profit' });
  const all = careerMap({ badges: ['pvt', 'hire1', 'profit', 'rocket', 'clean', 'crore', 'fort', 'cities3', 'team10', 'unicorn'], bestGoal: 4, best: 'ipo', level: 8, runs: 5, cards: 30, crew: 3, earned: 1e10 });
  assert.equal(all.done, all.total); assert.equal(all.next, null);
});

test('the company you are running counts too', () => {
  const m = careerMap({ badges: [], bestGoal: 0, best: null, level: 1, runs: 0, cards: 0, crew: 0, earned: 0, now: { badges: ['pvt'], goal: 1 } });
  assert.ok(m.chapters[0].stops[0].done && m.chapters[0].stops[1].done && m.chapters[2].stops[0].done);
});

test('where you live follows what you take home', () => {
  assert.equal(homeOf(0).n, 'A PG room');
  assert.equal(homeOf(3e6).n, 'A 1BHK on rent');
  assert.equal(homeOf(0, 1.5e8).n, 'A 2BHK of your own', 'a fifth of paper wealth counts');
  assert.equal(homeOf(5e9).next, null);
});

test('lessons you meet become playbook cards, once each', () => {
  // seed 3 survives long enough to meet two lessons when the bot always picks the first option
  let s: any = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector: 'saas', year: 2026, seed: 3, now: T0, demo: true } as any).state;
  s.wev = Math.floor((Math.floor((T0 + 19800000) / 864e5) + 3) / 7);
  let now = T0;
  for (let k = 0; k < 2500 && (s.pbook || []).length < 2; k++) {
    now += 30_000; s = E.advance(s, now).state;
    if (s.pending) s = E.act(s, s.pending.k === 'event' ? { type: 'ev', i: 0 } : s.pending.k === 'scene' && s.pending.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, now).state;
  }
  const A = E.albumOf(s);
  assert.ok(A.length >= 1, 'a card was collected');
  assert.equal(new Set(A.map((c: any) => c.id)).size, A.length, 'no duplicates');
  assert.ok(A.every((c: any) => c.t && c.a));
});
