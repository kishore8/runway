import test from 'node:test';
import assert from 'node:assert/strict';
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import * as P from '../lib/engine/pulse.ts';
import * as W from '../lib/engine/word-of-mouth.ts';
import { play } from './sim.ts';
const E = E0 as any;
const months = (from: number, earned: number, studios: number, n: number) => { let h = from; for (let i = 0; i < n; i++) h = W.hypeNext(h, earned, studios, 120); return h; };

test('a name that fell under what the product earned comes back, slowly', () => {
  const earned = 58, rest = W.talkedAbout(earned);
  assert.equal(rest, 48);
  assert.equal(P.hypeStep(0, earned, 0, 120), 0, 'before: what a decision took off below 15 never came back');
  const one = months(0, earned, 0, 1), year = months(0, earned, 0, 12), three = months(0, earned, 0, 36);
  assert.ok(one > 4 && one < 6, `a tenth of the way in a month: ${one}`);
  assert.ok(year > rest * 0.6 && year < rest * 0.8, `most of the way in a year, not all of it: ${year}`);
  assert.ok(three > rest - 2 && three <= rest, `and it stops at the resting level: ${three}`);
});

test('a hype cost on a card is still a cost: it takes most of a year to live down', () => {
  const earned = 58, rest = W.talkedAbout(earned);
  const after = (n: number) => months(rest - 12, earned, 0, n);
  assert.ok(rest - after(3) > 8, 'three months later most of it is still missing');
  assert.ok(rest - after(9) > 4, 'and some of it after nine');
  assert.ok(rest - after(24) < 1.5);
});

test('above the resting level nothing changes, except that the fade stops there', () => {
  const earned = 58, rest = W.talkedAbout(earned);
  for (const h of [100, 80, 66, 60, 55]) for (const s of [0, 1, 3, 6]) {
    const was = P.hypeStep(h, earned, s, 120), is = W.hypeNext(h, earned, s, 120);
    assert.equal(is, Math.max(rest, was), `hype ${h}, studio levels ${s}`);
  }
  assert.ok(months(100, earned, 0, 6) > earned, 'hype the product cannot back still takes months to go');
  assert.equal(months(100, earned, 0, 60), rest);
  assert.ok(Math.abs(P.hypeStep(40, earned, 0, 600) - 28) < 1e-9 && W.hypeNext(40, earned, 0, 600) > 40, 'before, it kept falling to 15');
});

test('the last stretch still takes work: a studio carries the name past where talk leaves it', () => {
  const earned = 58, rest = W.talkedAbout(earned);
  assert.ok(Math.abs(months(20, earned, 0, 60) - rest) < 0.5, 'talk alone stops at the resting level');
  assert.ok(months(20, earned, 4, 60) > rest + 5, 'four studio levels hold it near what the product earned');
  assert.ok(months(5, earned, 4, 1) >= months(5, earned, 0, 1), 'and a studio never slows the way back');
});

test('a poor product is talked about less, and never under the old floor', () => {
  assert.ok(W.talkedAbout(40) < W.talkedAbout(70));
  assert.equal(W.talkedAbout(20), 15);
  assert.equal(months(15, 25, 0, 12), 15);
  for (const dt of [0, 1, 7, 120, 1200]) for (const h of [0, 10, 47, 48, 49, 100]) { const v = W.hypeNext(h, 58, 0, dt); assert.ok(Number.isFinite(v) && v >= 0 && v <= 100); }
  assert.equal(W.hypeNext(30, 58, 0, 0), 30, 'no time, no change');
  const whole = W.hypeNext(10, 58, 0, 120); let parts = 10; for (let i = 0; i < 12; i++) parts = W.hypeNext(parts, 58, 0, 10);
  assert.ok(Math.abs(whole - parts) < 1e-6, 'the same in one step or in twelve, so the browser and the server agree');
});

test('in a real game: a careful company in its fifth year is not unknown', () => {
  let low = 0, all = 0, last = -1;
  /* a dozen companies in different trades and cities: not every one lives to its fifth year, and six starts of one trade
     could be tipped over by two unlucky ones (measured on 24: 5% of months before the second chances, 6% after) */
  const trades = E.SECTORS.filter((s: any) => !s.hidden);
  for (let n = 0; n < 12; n++) {
    last = -1;
    play(1000 + n * 7, 'diligent', trades[(n * 5) % trades.length].id, E.CITIES[n % 6], 2026, 'in', undefined, {
      maxMi: 72,
      onStep: (s: any) => { if (s.phase !== 'hq' || !s.clim || s.mi === last || s.mi < 48) return; last = s.mi; all++; if (s.hype < 20) low++; },
    } as any);
  }
  console.log(`year five on: ${low} of ${all} months under 20`);
  assert.ok(all >= 12, `played into year five (${all} months)`);
  assert.ok(low / all < 0.2, `months with hype under 20 from year five on: ${low} of ${all}`);
});
