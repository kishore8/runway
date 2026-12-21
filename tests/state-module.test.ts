// The engine's shared state lives in one small file, so parts of the engine can live outside core.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as State from '../lib/engine/state.ts';
import * as E from '../lib/engine/core.ts';

const T0 = Date.UTC(2026, 0, 5);
const fresh = (seed: number) => E.newGame({ name: 'A', co: 'Kite', city: 'Pune', sector: 'saas', year: 2026, seed, now: T0 }).state as any;

test('core.ts keeps no shared state of its own', () => {
  const src = fs.readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  const own = src.split('\n').filter((l) => /^(export\s+)?let\s/.test(l));
  assert.deepEqual(own, [], 'a module-level `let` in core.ts belongs in lib/engine/state.ts, with a setter');
});

test('every shared value has a setter, and only state.ts assigns them', () => {
  const src = fs.readFileSync(new URL('../lib/engine/state.ts', import.meta.url), 'utf8');
  const lets = [...src.matchAll(/^export let (\w+)/gm)].map((m) => m[1]);
  assert.ok(lets.includes('S') && lets.includes('M') && lets.length >= 20);
  for (const n of lets) assert.equal(typeof (State as any)['set' + n], 'function', 'setter for ' + n);
});

test('the engine and any other module see the same company at the same time', () => {
  const a = fresh(11), b = fresh(12);
  E.bindView(a);
  assert.equal(State.S, a, 'after binding a company, state.ts holds that company');
  E.bindView(b);
  assert.equal(State.S, b, 'an importer sees the change without importing again');
  // a setter is how a module outside core.ts would change one; put things back as they were
  const keep = State.SHOCK_P;
  E.setShockP(3);
  assert.equal(State.SHOCK_P, 3);
  E.setShockP(keep);
  assert.equal(State.SHOCK_P, keep);
});

test('the same seed still plays the same first months twice', () => {
  const run = (seed: number) => {
    let s = fresh(seed);
    const out: any[] = [];
    for (let i = 0; i < 6 && s.phase === 'garage'; i++) {
      const p = s.pending;
      const r: any = p ? E.act(s, p.k === 'event' ? { type: 'ev', i: 0 } : { type: 'dismiss', t: String(p.k).slice(0, 10) }, T0) : E.act(s, { type: 'choose', i: 0 }, T0);
      if (r.error) break;
      s = r.state;
      out.push([s.month, Math.round(s.cash), s.users, Math.round(s.morale)]);
    }
    return JSON.stringify(out);
  };
  assert.equal(run(21), run(21));
  assert.notEqual(run(21), '[]');
});
