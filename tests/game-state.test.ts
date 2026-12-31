// The typed parts of a saved game (lib/engine/game-state.ts) say what the game really holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';
import { KEYS } from '../lib/engine/game-state.ts';
import type { GameState, Loan } from '../lib/engine/game-state.ts';
import { replay } from '../lib/engine/replay.ts';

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

/* two whole games by the simulator's players, looked at every 25 steps: lists fill up as a company grows */
process.argv[1] = 'game-state-test'; // the simulator plays its own batch only when run as the script
const { play } = await import('./sim.ts');
const grown: { name: string; s: any }[] = [];
for (const [seed, style, sector] of [
  [1001, 'lazy', 'upi'],
  [1005, 'risky', 'food'],
] as const) {
  const tape: any[] = [];
  play(seed, style as any, sector, 'Pune', 2026, 'in', undefined, { tape: (x: any) => tape.push(x) });
  replay(tape, tape.length, (st, i) => {
    if (i % 25 === 0 || i === tape.length - 1)
      grown.push({ name: `${style} ${sector} step ${i}`, s: JSON.parse(JSON.stringify(st)) });
  });
}
const everySave = () => [...saves(), ...grown];
const is = (v: any, ...kinds: string[]) => kinds.includes(v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

test('the campus is always a list, and every building is what the type says', () => {
  let n = 0;
  for (const { name, s } of everySave()) {
    assert.ok(Array.isArray(s.b), name + ': the campus is a list');
    for (const b of s.b) {
      n++;
      assert.ok(
        is(b.t, 'string') && is(b.lvl, 'number') && is(b.i, 'number') && is(b.s, 'number') && is(b.up, 'number'),
        `${name}: ${JSON.stringify(b)}`,
      );
      for (const k of Object.keys(b))
        assert.ok(
          (KEYS.b as readonly string[]).includes(k),
          `${name}: a building has "${k}", which the type does not know`,
        );
    }
  }
  assert.ok(n > 200, 'buildings looked at: ' + n);
});

test('every line of the cap table is what the type says', () => {
  let n = 0;
  for (const { name, s } of everySave())
    for (const h of s.cap || []) {
      n++;
      assert.ok(is(h.n, 'string') && is(h.p, 'number') && is(h.kind, 'string'), `${name}: ${JSON.stringify(h)}`);
      for (const k of Object.keys(h))
        assert.ok(
          (KEYS.cap as readonly string[]).includes(k),
          `${name}: a holder has "${k}", which the type does not know`,
        );
    }
  assert.ok(n > 100, 'lines looked at: ' + n);
});

test('every key customer is what the type says', () => {
  let n = 0;
  for (const { name, s } of everySave())
    for (const a of s.accts || []) {
      n++;
      assert.ok(
        is(a.id, 'string') &&
          is(a.n, 'string') &&
          is(a.share, 'number') &&
          is(a.sat, 'number') &&
          is(a.since, 'number') &&
          is(a.want, 'string', 'null'),
        `${name}: ${JSON.stringify(a)}`,
      );
      for (const k of Object.keys(a))
        assert.ok(
          (KEYS.accts as readonly string[]).includes(k),
          `${name}: an account has "${k}", which the type does not know`,
        );
    }
  assert.ok(n > 50, 'accounts looked at: ' + n);
});

test('every named person is what the type says', () => {
  let n = 0;
  for (const { name, s } of everySave())
    for (const p of s.ppl || []) {
      n++;
      assert.ok(
        is(p.id, 'string') &&
          is(p.n, 'string') &&
          is(p.role, 'string') &&
          is(p.tr, 'string') &&
          is(p.trust, 'number') &&
          is(p.mi, 'number'),
        `${name}: ${JSON.stringify(p).slice(0, 200)}`,
      );
      for (const k of Object.keys(p))
        assert.ok(
          (KEYS.ppl as readonly string[]).includes(k),
          `${name}: a person has "${k}", which the type does not know`,
        );
    }
  assert.ok(n > 50, 'people looked at: ' + n);
});

test('the state the rules work on is the typed one, and the engine’s own type is no longer "any"', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(core, /export type GameState = any;/);
  assert.match(core, /export type \{ GameState \} from '\.\/game-state\.ts';/);
  assert.match(readFileSync(new URL('../lib/engine/state.ts', import.meta.url), 'utf8'), /export let S: GameState;/);
});
