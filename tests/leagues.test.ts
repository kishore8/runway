import test from 'node:test';
import assert from 'node:assert/strict';
import { weekOf, msToWeekEnd, makeCode, cleanCode, standings, CODE_CHARS, type MemberRow } from '../lib/game/league-rank.ts';

test('weeks start on Monday (UTC)', () => {
  assert.equal(weekOf(new Date('2026-11-30T00:00:00Z')), '2026-11-30'); // Monday
  assert.equal(weekOf(new Date('2026-12-06T23:59:59Z')), '2026-11-30'); // Sunday night
  assert.equal(weekOf(new Date('2026-12-07T00:00:00Z')), '2026-12-07');
  assert.equal(weekOf(new Date('2027-01-01T12:00:00Z')), '2026-12-28'); // across a year
  assert.equal(msToWeekEnd(new Date('2026-12-06T23:00:00Z')), 3600_000);
});

test('codes are 6 readable characters and survive cleaning', () => {
  for (let i = 0; i < 200; i++) {
    const c = makeCode(Uint8Array.from({ length: 6 }, () => Math.floor(Math.random() * 256)));
    assert.match(c, /^[A-HJ-NP-Z2-9]{6}$/);
    assert.equal(cleanCode(c.toLowerCase()), c);
    assert.equal(cleanCode(` ${c.slice(0, 3)}-${c.slice(3)} `), c);
  }
  assert.ok(!/[IO01]/.test(CODE_CHARS));
  assert.equal(cleanCode('ABC12O'), null); // look-alike characters are never valid
  assert.equal(cleanCode('ABCD'), null);
  assert.equal(cleanCode(null), null);
});

const row = (id: string, value: number | null, ws: number | null, ps: number | null = null, joined = '2026-11-01'): MemberRow => ({
  user_id: id, display_name: id.toUpperCase(), company: value === null ? null : id + ' Co', country: 'in', city: 'Pune', sector: 'saas',
  value, week_start: ws, prev_start: ps, joined_at: joined,
});

test('weekly table ranks growth, not size', () => {
  const t = standings([
    row('big', 1_000_000_000, 950_000_000),   // +5.3%
    row('small', 2_000_000, 1_000_000),       // +100%
    row('flat', 50_000_000, null),            // didn't play this week: 0%
    row('garage', null, null),                // no company yet
    row('down', 10_000_000, 12_500_000),      // -20%
  ], 'small');
  assert.deepEqual(t.week.map((r) => r.name), ['SMALL', 'BIG', 'FLAT', 'DOWN', 'GARAGE']);
  assert.equal(t.week[0].week, 1);
  assert.equal(t.week[0].me, true);
  assert.equal(t.week[2].week, 0);
  assert.equal(t.week[4].week, null);
  assert.deepEqual(t.season.map((r) => r.name), ['BIG', 'FLAT', 'DOWN', 'SMALL', 'GARAGE']);
});

test('last week winner uses last week start → this week start', () => {
  const t = standings([
    row('a', 300, 200, 100),   // last week +100%
    row('b', 900, 600, 500),   // last week +20%
    row('c', 400, null, 100),  // no play this week: ended at today's value, +300%
  ], 'a');
  assert.equal(t.lastWinner?.name, 'C');
  assert.equal(t.lastWinner?.growth, 3);
  assert.equal(standings([row('a', 100, 100, 100)], 'a').lastWinner, null); // no growth: no winner shown
});

test('database numbers as strings are handled (bigint columns)', () => {
  const t = standings([{ ...row('a', 0, 0), value: '1500', week_start: '1000', prev_start: null }], 'a');
  assert.equal(t.week[0].week, 0.5);
  assert.equal(t.season[0].value, 1500);
});
