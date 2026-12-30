// The two comparison runners (tests/win-rates.ts, tests/three-years.ts) on short games: the three kinds of player get
// through a game with only the taps a player has, the same game twice is the same game, and the arithmetic of the
// report is right. The runs themselves are `npm run win-rates` and `npm run three-years`: they report, and assert
// nothing about who should win.
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, rate, summary, PLAYERS, TARGET } from './win-rates.ts';
import { compare, report } from './three-years.ts';

test('each kind of player plays a real game with only the taps a player has', () => {
  for (const who of PLAYERS) {
    const r = game(5001, 'coffee', who, 30);
    assert.equal(r.errors, 0, `${who}: ${r.log.join(' | ')}`);
    assert.ok(r.months > 0 && Number.isFinite(r.users) && Number.isFinite(r.cash), who);
  }
});

test('the same seed, sector and player is the same game', () => {
  const pick = (r: any) => [r.end, r.months, r.cash, r.users, r.fortnights];
  for (const who of ['average', 'skilled'] as const) assert.deepEqual(pick(game(5002, 'upi', who, 30)), pick(game(5002, 'upi', who, 30)), who);
});

test('a win rate comes with the range the count is consistent with', () => {
  assert.deepEqual(rate(0, 0), { pct: 0, lo: 0, hi: 0 });
  const none = rate(0, 340), some = rate(96, 340);
  assert.equal(none.pct, 0);
  assert.ok(none.hi > 0.5 && none.hi < 2, 'no wins in 340 games still allows about one in a hundred');
  assert.equal(some.pct, 28.2);
  assert.ok(some.lo > 23 && some.lo < 25 && some.hi > 32 && some.hi < 34);
  for (const who of PLAYERS) assert.ok(TARGET[who][0] < TARGET[who][1]);
});

test('the report counts what it was given', () => {
  const row = (who: any, win: boolean, sector = 'upi'): any => ({ seed: 1, sector, who, end: win ? 'ipo' : 'broke', win, months: 50, campus: 12, errors: 0, log: [], users: 1, cash: 1, morale: 1, hype: 1, fortnights: 2, last: 0, at36: 1000, at60: 0 });
  const text = summary([row('random', false), row('average', false), row('average', true), row('skilled', true), row('skilled', true, 'ev')]);
  assert.match(text, /games 5: 1 seeds x 2 sectors x 3 players \| refused taps 0/);
  assert.match(text, /average\s+2\s+1\s+50%/);
  assert.match(text, /skilled\s+2\s+2\s+100%/);
  assert.match(text, /ev\s+0\/0\s+0\/0\s+1\/1/);
});

test('the three-year comparison sets each company beside itself', () => {
  const rows = compare(1, 7000);
  assert.equal(rows.length, 9, 'one company of each kind of business');
  for (const r of rows) assert.ok(r.weight.reader <= r.weight.alone + 1e-9, `${r.sector}: a company that is read never carries more than one left alone`);
  const text = report(rows);
  assert.match(text, /companies 9: each played three ways to month 38/);
  assert.match(text, /read>alone/);
});
