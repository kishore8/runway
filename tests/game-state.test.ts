// The typed parts of a saved game (lib/engine/game-state.ts) say what the game really holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import type { GameState, Loan } from '../lib/engine/game-state.ts';

const T0 = 1_800_000_000_000;
const saves = (): { name: string; s: any }[] => {
  const out: { name: string; s: any }[] = [];
  for (const sector of ['saas', 'food', 'upi']) {
    const born = E.newGame({ name: 'A', co: 'K', city: 'Pune', sector, year: 2026, seed: 4, now: T0 } as any).state;
    out.push({ name: sector + ' at creation', s: born });
    const demo = E.newGame({
      name: 'A',
      co: 'K',
      city: 'Pune',
      sector,
      year: 2026,
      seed: 4,
      now: T0,
      demo: true,
    } as any).state;
    out.push({ name: sector + ' demo', s: demo });
    out.push({ name: sector + ' demo, a minute on', s: E.advance(demo, T0 + 60_000, 'live').state });
  }
  const dir = new URL('./fixtures/saves/', import.meta.url);
  try {
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')))
      out.push({ name: f, s: JSON.parse(readFileSync(new URL(f, dir), 'utf8')) });
  } catch {}
  return out;
};

test('the basics are what the type says in every saved game: numbers and words', () => {
  const all = saves();
  assert.ok(all.length >= 9);
  for (const { name, s } of all) {
    for (const k of ['cash', 'users', 'morale', 'hype'])
      assert.equal(typeof s[k], 'number', `${name}: ${k} is ${typeof s[k]}`);
    for (const k of ['phase', 'sector', 'city']) assert.equal(typeof s[k], 'string', `${name}: ${k} is ${typeof s[k]}`);
  }
});

test('the typed lists hold what their types say, where a game has them', () => {
  for (const { name, s } of saves()) {
    if ('fmt' in s) assert.ok(Number.isInteger(s.fmt), name);
    for (const w of s.owed || []) assert.ok(typeof w.at === 'number' && typeof w.k === 'string', name);
    for (const p of [s.promise, ...(s.promiseQ || [])].filter(Boolean))
      for (const k of ['inv', 'n']) assert.equal(typeof p[k], 'string', `${name}: promise.${k}`);
    for (const p of [s.promise, ...(s.promiseQ || [])].filter(Boolean))
      for (const k of ['from', 'need', 'at']) assert.equal(typeof p[k], 'number', `${name}: promise.${k}`);
    for (const l of (s.loans || []) as Loan[]) assert.ok(typeof l.k === 'string' && typeof l.left === 'number', name);
  }
});

test('every saved game has a month, a funding stage and a country, from the moment it is created', () => {
  for (const { name, s } of saves()) {
    assert.ok(Number.isInteger(s.mi) && s.mi >= 0, `${name}: the month is ${s.mi}`);
    assert.equal(typeof s.goal, 'number', `${name}: the funding stage is ${s.goal}`);
    assert.equal(typeof s.country, 'string', `${name}: the country is ${s.country}`);
  }
});

test('the state the rules work on is the typed one, and the engine’s own type is no longer "any"', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(core, /export type GameState = any;/);
  assert.match(core, /export type \{ GameState \} from '\.\/game-state\.ts';/);
  assert.match(readFileSync(new URL('../lib/engine/state.ts', import.meta.url), 'utf8'), /export let S: GameState;/);
});
