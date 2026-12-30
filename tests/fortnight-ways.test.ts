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
      // left alone, the fortnights still go by: nothing is chosen in any of them
      if (way === 'alone') assert.deepEqual(r.did, {});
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

// One business of each of the nine kinds (lib/engine/fortnight-kinds.ts), each stopped after its first fortnights so the
// ways are compared on the same company. `npm run fortnight:ways -- 10 19 kinds` prints the same over ten seeds.
const KINDS = ['saas', 'upi', 'qcom', 'skincare', 'coffee', 'ev', 'health', 'edtech', 'prop'];
const per = (r: ReturnType<typeof game>) => ({ customers: r.direct / (r.n || 1), name: r.name / (r.n || 1) });

test('in every kind of business a fortnight is worth reading: the gap between reading the company and a fixed growth plan can be seen', () => {
  for (const sector of KINDS) {
    const reader = game(SEED, sector, 'reader', 19), growth = game(SEED, sector, 'growth', 19);
    assert.equal(reader.errors + growth.errors, 0, sector);
    assert.ok(reader.n >= 1 && growth.n >= 1, sector + ' played no fortnight');
    const r = per(reader), g = per(growth), customers = r.customers - g.customers, name = r.name - g.name;
    // within the fortnight itself, reading the company is not worse on customers and name together
    assert.ok(customers + name > 0, `${sector}: customers ${customers.toFixed(2)}, name ${name.toFixed(1)}`);
    // something is at stake: two in every hundred customers, or three points of the company's name (where customers
    // cannot leave it is the name that pays), or the weight a problem left behind puts on every month after
    // (lib/engine/fortnight-lasting.ts). Serving a large account is good growth, so a growth plan can match a careful
    // one inside the fortnight; what it cannot do is leave the problem and not carry it
    assert.ok(customers >= 2 || name >= 3 || growth.weight - reader.weight >= 0.05, `${sector}: too little at stake: customers ${customers.toFixed(2)}%, name ${name.toFixed(1)}, weight left ${growth.weight} against ${reader.weight}`);
    assert.ok(growth.weight >= reader.weight, `${sector}: the growth plan never fixes anything, so it never carries less`);
    // and no single fortnight decides the company
    assert.ok(customers <= 8 && name <= 10, `${sector}: too much at stake: customers ${customers.toFixed(2)}%, name ${name.toFixed(1)}`);
  }
});

test('the reading bot learns the kind of business from the words on the fix, as a player does', () => {
  // a scooter maker and a skincare brand: hear the cause and pilot the narrow fix first, then the whole fix the next time
  for (const sector of ['ev', 'skincare']) {
    const later = game(SEED, sector, 'reader', 45);
    assert.ok(later.did['call-customers'] >= 1, sector + ': it hears the cause');
    assert.ok(later.did['narrow-fix'] >= 1, sector + ': it pilots the narrow fix');
    assert.ok(later.did['full-fix'] >= 1, sector + ': then the whole fix');
    assert.ok(later.did['narrow-fix'] <= later.did['full-fix'] + 1, sector + ': a pilot is not run twice for the same problem');
    assert.equal(later.errors, 0);
  }
  // a payments company and a roastery: the whole fix reaches everyone, so it starts on Monday
  for (const sector of ['upi', 'coffee']) {
    const r = game(SEED, sector, 'reader', 19);
    assert.ok(r.did['full-fix'] >= 1 && !r.did['narrow-fix'], sector);
  }
});
