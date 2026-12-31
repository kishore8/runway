// Every effect a card states has a rule that carries it out (lib/engine/effects.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as E from '../lib/engine/core.ts';
import { EFFECTS, PLAIN, TAKEN_FIRST, isEffect } from '../lib/engine/effects.ts';

const root = new URL('../lib/engine/', import.meta.url).pathname;
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) =>
    statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith('.ts') ? [join(dir, f)] : [],
  );

/* every name written under fx in any card or built in code: fx: {…}, fx:{…}, fx: (a) => ({…}), apply({…}), ap({…}) */
function statedEffects() {
  const seen = new Map<string, string>();
  const shapes = [/\bfx\s*[:=]\s*(?:\([^)]*\)\s*=>\s*\(\s*)?\{([^{}]*)\}/g, /\b(?:apply|ap)\(\s*\{([^{}]*)\}/g];
  for (const f of files(root)) {
    const text = readFileSync(f, 'utf8');
    for (const shape of shapes)
      for (const m of text.matchAll(shape)) {
        const body = m[1].replace(/'[^']*'|`[^`]*`|"[^"]*"/g, "''");
        for (const k of body.matchAll(/(?:^|[,{\s])([A-Za-z_][A-Za-z0-9_]*)\s*:/g))
          if (!seen.has(k[1])) seen.set(k[1], f.slice(root.length));
      }
  }
  return seen;
}

test('every effect a card states is one the game has a rule for', () => {
  const stated = statedEffects();
  assert.ok(stated.size >= 15, 'found the effects the cards state: ' + stated.size);
  for (const [name, where] of stated)
    assert.ok(isEffect(name) || name in TAKEN_FIRST, `"${name}" is stated in ${where} and no rule carries it out`);
});

test('every effect in the list has a rule in apply(), or is one of the plain numbers', () => {
  /* the rules were a section of core.ts until they moved to a file of their own */
  const rules = readFileSync(join(root, 'systems/effect-rules.ts'), 'utf8');
  const apply = rules.slice(rules.indexOf('export function apply(fx: any) {'));
  assert.ok(apply.length > 500, 'apply() is in lib/engine/systems/effect-rules.ts');
  assert.doesNotMatch(readFileSync(join(root, 'core.ts'), 'utf8'), /\nfunction apply\(fx/, 'and no longer in core.ts');
  for (const name of Object.keys(EFFECTS))
    assert.ok(
      PLAIN.has(name) || apply.includes(`k === '${name}'`),
      `${name} is in the list and apply() has no rule for it`,
    );
  for (const name of PLAIN) assert.ok(isEffect(name), name);
  assert.match(apply, /PLAIN_FX\.has\(k\)\s*\)\s*S\[k\] \+= v;/);
  assert.doesNotMatch(apply, /else S\[k\] \+= v;/, 'the line that added any name to the game is gone');
});

const T0 = 1_800_000_000_000;
function company() {
  const s: any = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 9,
    now: T0,
    demo: true,
  } as any).state;
  s.pending = null;
  s.inbox = [];
  s.endQ = [];
  s.pendingEv = null;
  s.nextEvent = 1e9;
  s.boardAt = 1e9;
  s.crunchAt = 1e9;
  s.cash = 5e9;
  return s;
}
/* answer a card whose first option carries `fx`; the second option carries nothing, for comparison */
const answer = (s: any, fx: any, i = 0) => {
  s.pending = {
    k: 'event',
    e: {
      title: 'T',
      text: '',
      c: [
        { l: 'A', fx, t: '.' },
        { l: 'B', fx: {}, t: '.' },
      ],
    },
  };
  const r = E.act(s, { type: 'ev', i }, s.ts + 500);
  assert.ok(!r.error, String(r.error));
  return r.state;
};
const copy = (s: any) => JSON.parse(JSON.stringify(s));

test('a name with no rule does nothing at all: the game is as if the option carried nothing', () => {
  const start = company();
  const withIt = answer(copy(start), { notAnEffect: 9 }),
    without = answer(copy(start), { notAnEffect: 9 }, 1);
  assert.ok(!('notAnEffect' in withIt), 'no field of that name is made');
  for (const k of ['cash', 'users', 'morale', 'hype', 'vpuX', 'own']) assert.equal(withIt[k], without[k], k);
  const bad: string[] = [];
  JSON.stringify(withIt, (key, v) => (typeof v === 'number' && !Number.isFinite(v) ? (bad.push(key), 0) : v));
  assert.deepEqual(bad, [], 'and no number is spoiled');
});

test('the plain numbers are still added: morale and hype move by what the option says, against the same option without them', () => {
  const start = company();
  start.morale = 50;
  start.hype = 40;
  const withIt = answer(copy(start), { morale: -5, hype: -4 }),
    without = answer(copy(start), { morale: -5, hype: -4 }, 1);
  assert.ok(withIt.morale < without.morale - 3, `morale ${withIt.morale} against ${without.morale}`);
  assert.ok(withIt.hype < without.hype - 2, `hype ${withIt.hype} against ${without.hype}`);
});

test('each effect says what it means', () => {
  for (const [name, what] of Object.entries(EFFECTS)) assert.ok(what.length > 10, name);
});
