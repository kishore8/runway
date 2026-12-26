// What a player saw on the live game that made the numbers hard to believe, each kept fixed here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';
import * as Stale from '../lib/engine/stale-offers.ts';
import { THIN_LABEL } from '../lib/engine/runway-label.ts';

/** A company on its campus, saved the way a new player's is: months wait for the founder. */
function campus(maxMi = 40) {
  let s: any = null;
  for (const seed of [11, 12, 13, 14, 15, 16]) {
    play(seed, 'diligent', 'saas', 'Bengaluru', 2026, 'in', undefined, { maxMi, onStep: (x: any) => { if (!s && x.phase === 'hq' && !x.pending && x.staff && x.mi >= 14) s = JSON.parse(JSON.stringify(x)); } });
    if (s) break;
  }
  assert.ok(s, 'a company on its campus');
  s.hold = 1;
  return s;
}
const T0 = 1_900_000_000_000;
const card = (extra = {}) => ({ k: 'event', e: { title: 'A choice', text: 'x', c: [{ l: 'a', fx: {} }, { l: 'b', fx: {} }] }, ...extra });

test('the bank balance does not move while a decision is on screen', () => {
  const s = campus();
  s.ts = T0;
  const open = structuredClone(s); open.pending = card();
  for (const mode of ['live', 'predict'] as const) {
    const free: any = E.advance(structuredClone(s), T0 + 20_000, mode).state;
    const held: any = E.advance(structuredClone(open), T0 + 20_000, mode).state;
    assert.ok(free.clock > s.clock, 'without a card the month runs');
    assert.equal(held.clock, s.clock, mode + ': with one it waits');
    assert.equal(Math.round(held.cash), Math.round(s.cash), mode + ': and so does the money');
  }
});

test('time read on a card is not charged after it is answered', () => {
  const s = campus(); s.ts = T0; s.pending = card();
  const held: any = E.advance(s, T0 + 60_000).state;
  held.pending = null;
  const after: any = E.advance(held, T0 + 61_000).state;
  assert.ok(after.clock - s.clock <= 1.5 * (s.speed || 1), 'one second passed, not a minute');
});

test('a decision with its own timer still runs out', () => {
  const s = campus(); s.ts = T0; s.pending = card({ dl: s.clock + 5 });
  const r: any = E.advance(s, T0 + 30_000).state;
  assert.ok(r.clock > s.clock);
  assert.notEqual(r.pending?.k, 'event');
});

test('hires on the way keep coming while a decision is open', () => {
  const s = campus(); s.ts = T0; s.pending = card(); s.pend = [{ r: 'eng', at: s.clock + 50 }];
  const r: any = E.advance(s, T0 + 20_000).state;
  assert.ok(r.pend[0].at - r.clock < 50);
});

test('an offer runs out, and says so a month before', () => {
  const sh: Stale.Sheet[] = [{ id: 'a', pre: 1e8, amt: 1e7, mi: 10, arr: 1e7 }];
  assert.deepEqual(Stale.month(sh, 11, 1e7).news, []);
  assert.deepEqual(Stale.month(sh, 12, 1e7).news, [{ id: 'a', k: 'last' }]);
  const r = Stale.month(sh, 13, 1e7);
  assert.deepEqual(r.news, [{ id: 'a', k: 'gone' }]); assert.equal(r.keep.length, 0);
});

test('an offer falls with sales, never rises, and a small dip changes nothing', () => {
  const mk = (): Stale.Sheet[] => [{ id: 'a', pre: 1e8, amt: 1e7, mi: 10, arr: 1e7 }];
  let l = mk(); Stale.month(l, 11, 2e7); assert.equal(l[0].pre, 1e8);
  l = mk(); Stale.month(l, 11, 9.2e6); assert.equal(l[0].pre, 1e8);
  l = mk(); const r = Stale.month(l, 11, 4e6);
  assert.equal(l[0].pre, 4e7); assert.equal(l[0].amt, 4e6); assert.deepEqual(r.news, [{ id: 'a', k: 'cut', pct: 60 }]);
  assert.equal(l[0].amt / (l[0].pre + l[0].amt), 1e7 / 1.1e8, 'the founder gives up the same share, for less money');
});

test('an offer saved before this rule gets its full time from today', () => {
  const l: Stale.Sheet[] = [{ id: 'a', pre: 1e8, amt: 1e7 }];
  assert.equal(Stale.month(l, 30, 1e7).keep.length, 1); assert.equal(l[0].mi, 30);
});

test('a company in profit is never told it has under a month left', () => {
  assert.doesNotMatch(THIN_LABEL, /month/);
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /'thin'\s*\?\s*'Under 1 month'/);
});

test('nobody borrows from investors they do not have, and those who did are investors afterwards', () => {
  const src = readFileSync(new URL('../lib/engine/stories.ts', import.meta.url), 'utf8');
  assert.match(src.split("id: 'cs_bank'")[1].split('title:')[0], /funded\(\)/);
});

test('the milestone card keeps its place for a moment after it goes', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /#celeb:is\(\.on,\.shut\) \.cbn\{pointer-events:auto\}/);
});

test('closing the month goes through even when a card comes up on the way', () => {
  const s = campus(); s.ts = T0; s.pending = card();
  const r: any = E.act(s, { type: 'endMonth' } as any, T0 + 1000).state;
  assert.equal(r.mi, s.mi + 1);
});
