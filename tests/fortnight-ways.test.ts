// The three fortnight bots (tests/fortnight-bots.ts) on short real games: they only ever tap what the screen offers,
// the same game twice is the same game, and a bot that leaves the fortnight alone plays the simulator's usual game.
// The full comparison is `npm run fortnight:ways`; it reports and asserts nothing about who should do best.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../lib/engine/fortnight.ts';
import * as U from '../lib/engine/fortnight-squeeze.ts';
import { play } from './sim.ts';
import { game, WAYS } from './fortnight-ways.ts';

const SEED = 2003, MONTHS = 45;

test('each way of playing gets through a real game without one refused tap', () => {
  for (const sector of ['upi', 'coffee', 'saas'])
    for (const way of WAYS) {
      const r = game(SEED, sector, way, MONTHS);
      assert.equal(r.errors, 0, `${sector} ${way}: ${r.log.join(' | ')}`);
      if (way !== 'alone' && r.campus) assert.ok(r.n >= 1, `${sector} ${way} played no fortnight`);
      if (way === 'alone') assert.equal(r.n, 0);
    }
});

test('the bot that reads the company fixes the problem first; the growth bot never does', () => {
  const reader = game(SEED, 'coffee', 'reader', MONTHS), growth = game(SEED, 'coffee', 'growth', MONTHS);
  assert.ok((reader.did['full-fix'] || 0) + (reader.did['narrow-fix'] || 0) >= 1);
  assert.equal(growth.did['full-fix'] || 0, 0);
  assert.equal(growth.did['call-customers'] || 0, 0);
  assert.ok(reader.n <= growth.n, 'a fixed problem is not asked about again');
});

test('the same seed played the same way is the same game, and leaving the fortnight alone is the simulator’s own game', () => {
  const pick = (r: any) => [r.end, r.months, r.cash, r.n, r.open, r.did];
  for (const way of ['random', 'reader'] as const) assert.deepEqual(pick(game(SEED, 'upi', way, MONTHS)), pick(game(SEED, 'upi', way, MONTHS)), way);
  const alone = game(SEED, 'upi', 'alone', MONTHS), plain = play(SEED, 'diligent', 'upi', 'Hyderabad', 2026, 'in', undefined, { maxMi: MONTHS });
  assert.deepEqual([alone.end, alone.months, alone.cash], [plain.end, plain.gameMonths, Math.round(plain.state.cash)]);
});

test('fixing the cause keeps customers even in a company whose support was closing every complaint anyway', () => {
  // support keeps up with everything here, so the queue ends empty with or without the fix
  const sit = { ...U.fixture(), cases: { open: 0, arrive: { ordinary: 20, defect: 20 }, close: 100 } };
  const end = (steps: [string, number][]) => {
    const f = F.open(U.ID, sit);
    for (const [a, s] of steps) F.schedule(f, U.actions(f), { a, s, rev: f.rev }, sit.cash);
    F.advance(f, U.actions(f), F.SLOTS, sit.cash);
    return f;
  };
  const fixed = end([['full-fix', 0]]), left = end([]);
  assert.deepEqual([fixed.open, left.open], [0, 0]);
  assert.equal(U.outcome(fixed).parts.spared, 20 * U.READ.customersKeptPerPrevented * U.READ.unitsPerCustomer, 'twenty complaints that never happened');
  assert.ok(U.outcome(fixed).units > U.outcome(left).units);
});

test('on identical companies, one fortnight read well moves customers more than one played to a fixed plan', () => {
  // every game stops after its first fortnight, so the three ways are playing the same company on the same day
  const moved = (way: 'growth' | 'reader') => ['upi', 'coffee', 'saas'].map((sector) => game(SEED, sector, way, 19)).reduce((n, r) => n + r.direct, 0);
  assert.ok(moved('reader') > moved('growth'), `reader ${moved('reader')} growth ${moved('growth')}`);
});
