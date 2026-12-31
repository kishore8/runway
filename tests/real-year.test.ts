// A game plays the same on any day. The rule for "the years after today" used to read the real calendar, so on
// 1 January 2027 every company founded in 2026 stopped getting invented world news in its game-year 2027, and every
// recorded game stopped replaying. These play the same games with the real clock set to different years.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { WRITTEN_TO, invented } from '../lib/engine/written-years.ts';

const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const games = (when: string) => {
  const out = execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--import', './tests/fake-clock.ts', '--import', './tests/setup.ts', 'tests/real-year.play.ts'], { cwd: root, env: { ...process.env, FAKE_NOW: when }, encoding: 'utf8' });
  const lines = out.trim().split('\n');
  return { clock: lines[0], games: lines.slice(1) };
};

test('the years the game invents news for start after a fixed year, not after the real one', () => {
  assert.equal(invented(WRITTEN_TO), false);
  assert.equal(invented(WRITTEN_TO + 1), true);
  assert.equal(WRITTEN_TO, 2026, 'raise this only together with written history for the new year');
});

test('the same games end in the same saves whatever year the real clock shows', () => {
  const a = games('2026-06-15T10:00:00Z'), b = games('2027-01-01T00:30:00Z'), c = games('2031-03-01T10:00:00Z');
  assert.equal(a.clock, 'clock 2026'); assert.equal(b.clock, 'clock 2027'); assert.equal(c.clock, 'clock 2031'); // the pretended clock took
  assert.equal(a.games.length, 2);
  assert.deepEqual(b.games, a.games, 'the day after New Year 2027');
  assert.deepEqual(c.games, a.games, 'five years on');
  assert.ok(a.games.some((g) => !/news none/.test(g)), 'at least one of these companies lives into an invented year and gets its news: ' + a.games.join(' | '));
});
