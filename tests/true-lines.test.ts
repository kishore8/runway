// Lines that were untrue for the company reading them, found by playing (24 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../lib/engine/content.ts';
import * as E from '../lib/engine/core.ts';
import { kindOf } from '../lib/engine/context.ts';
import { PROBLEMS } from '../lib/engine/systems/founder-problems.ts';

const start = (x: any = {}) => E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'coffee', year: 2026, seed: 7, now: 0, ...x } as any).state as any;

test('only a small company is told it is still small', () => {
  const s = start(); E.bindView(s);
  const c = (PROBLEMS as any[]).find((p) => p.id === 'p_tm').c[1];
  assert.match(c.l(), /still small/);
  s.goal = 5; E.bindView(s);
  assert.doesNotMatch(c.l(), /small/);
});

test('money spent on the team is not a marketing push', () => {
  assert.equal(kindOf({ cashPct: -6, morale: 5, hype: 2 }), 'people');
  assert.equal(kindOf({ cashPct: -5, hype: 7, morale: -4 }), 'push');
  assert.equal(kindOf({ cashPct: -5, usersPct: 5, morale: 8 }), 'push');
});

test('the AI writer is told when the founder works alone', () => {
  const alone: any = E.aiContext(start());
  assert.match(alone.ctx.who_is_there, /works alone/);
  const s = start(); s.team = 1; s.flags.priya = 'cofounder';
  assert.doesNotMatch((E.aiContext(s) as any).ctx.who_is_there, /alone/);
});

test('a skipped database update says so instead of looking done', () => {
  assert.match(fs.readFileSync(new URL('../.github/workflows/migrate.yml', import.meta.url), 'utf8'), /::warning title=Database not updated/);
});
