// Why morale moved (lib/engine/morale-book.ts, lib/client/morale-screen.ts). Codex's review of 2 January 2027, RW-06.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { close, write } from '../lib/engine/morale-book.ts';
import { moralePage } from '../lib/client/morale-screen.ts';
import { play } from './sim.ts';
const X = E as any, T0 = 1_800_000_000_000, sum = (p: any) => p.l.reduce((n: number, x: any) => n + x[1], 0);

test('the page adds up, names the largest causes first, and says what has no name', () => {
  let b = write(undefined, 69, 61, 'A'); b = write(b, 61, 61.4, 'tiny'); b = write(b, 61.4, 58.4, 'B'); b = write(b, 58.4, 56.4, 'A');
  const p = close(b, 55, 'rest').last!; assert.deepEqual(p, { from: 69, to: 55, l: [['A', -10], ['B', -3], ['rest', -1]] }); assert.equal(sum(p), p.to - p.from);
  let many: any; for (let i = 0; i < 12; i++) many = write(many, 50 - i * 2, 48 - i * 2, 'c' + i); const q = close(many, 26, 'rest').last!; assert.equal(q.l.length, 7); assert.equal(sum(q), -24);
  assert.equal(write(undefined, 5, 5, 'x'), undefined); assert.deepEqual(close(undefined, 40, 'rest').last, { from: 40, to: 40, l: [] });
});
test('in whole games every page adds up, begins where the last one ended, and survives a reload', () => {
  let n = 0, garage = 0, hq = 0, named = 0, alone = 0, team = 0;
  for (const [seed, style, sec] of [[11, 'diligent', 'qcom'], [12, 'risky', 'saas'], [13, 'lazy', 'coffee']] as any) {
    let mi = -1, last: any = null;
    play(seed, style, sec, 'Bengaluru', 2026, 'in', undefined, { site: 1, maxMi: 30, onStep: (s: any) => {
      const p = s.mb?.last; if (!p || p === last || (last && JSON.stringify(p) === JSON.stringify(last))) return;
      assert.equal(sum(p), p.to - p.from, JSON.stringify(p)); if (last && s.mi === mi + 1) assert.equal(p.from, last.to, JSON.stringify([last, p]));
      assert.ok(p.l.every((x: any) => x[0] && Number.isInteger(x[1]))); X.bindView(JSON.parse(JSON.stringify(X.publicState(s)))); const v = X.moraleBook(); assert.deepEqual(v.l, p.l); v.alone ? alone++ : team++; X.bindView(s);
      n++; s.phase === 'garage' ? garage++ : hq++; named += p.l.filter((x: any) => !/^(Day to day|Everything else)/.test(x[0])).length; mi = s.mi; last = p;
    } } as any);
  }
  assert.ok(garage > 8 && hq > 20, `${garage} ${hq}`); assert.ok(named > n, `${named} of ${n}`); assert.ok(alone + team === n);
});
test('a founder with nobody else reads about themselves', () => {
  const g: any = E.newGame({ name: 'A', co: 'B', city: 'Bengaluru', sector: 'qcom', year: 2026, seed: 5, now: T0 } as any).state; g.mb = { m0: 55, l: [], last: { from: 61, to: 55, l: [['x', -6]] } };
  X.bindView(g); assert.equal(X.moraleBook().alone, true); g.flags.priya = 'cofounder'; X.bindView(g); assert.equal(X.moraleBook().alone, false);
  const p = { from: 61, to: 55, l: [['Another month of long hours', -3], ['Kavya needs an answer tonight', -3]] as any };
  assert.match(moralePage({ ...p, alone: true }, String), /Your own morale: 61 → 55/); assert.match(moralePage({ ...p, alone: false }, String), /yours and the team’s: 61 → 55[\s\S]*long hours <b>−3/); assert.equal(moralePage(null, String), ''); assert.equal(moralePage({ from: 5, to: 5, l: [], alone: true }, String), '');
  assert.deepEqual(close(write(undefined, 50, 48, 'A'), 52, 'Day', 'crowded').last!.l, [['A', -2], ['Day', 4]]); assert.deepEqual(close(write(undefined, 50, 48, 'A'), 45, 'Day', 'crowded').last!.l, [['A', -2], ['Day: crowded', -3]]);
});
