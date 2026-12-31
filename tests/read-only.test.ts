// Drawing the game changes nothing: every engine helper the page calls while it draws leaves the saved game exactly
// as it found it. (The architecture audit reported "read-only engine helpers can mutate state". Checked here on
// saved companies in every phase: none does. This test keeps it that way.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as E from '../lib/engine/core.ts';

/* The ways the page changes the game on purpose. Everything else it calls from the engine is a read. */
const CHANGES = new Set(['advance', 'bindView', 'predictAct']);

const root = new URL('..', import.meta.url).pathname;
const pageCalls = () => {
  const names = new Set<string>();
  for (const f of readdirSync(join(root, 'lib/client')).filter((f) => f.endsWith('.ts')))
    for (const m of readFileSync(join(root, 'lib/client', f), 'utf8').matchAll(/\bE\.([A-Za-z_][A-Za-z0-9_]*)\(/g))
      names.add(m[1]);
  return [...names].filter((n) => typeof (E as any)[n] === 'function' && !CHANGES.has(n)).sort();
};

/* saved companies across the game: the ones the browser tests use (tests/ui/make-e2e-states.ts) */
let built: { name: string; state: any }[] | null = null;
const savedCompanies = () =>
  (built ||= buildCompanies()).map((x) => ({ name: x.name, state: JSON.parse(JSON.stringify(x.state)) }));
function buildCompanies(): { name: string; state: any }[] {
  const dir = mkdtempSync(join(tmpdir(), 'runway-reads-'));
  try {
    const r = spawnSync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--import',
        './tests/setup.ts',
        '--no-warnings',
        'tests/ui/make-e2e-states.ts',
        dir,
      ],
      { cwd: root, encoding: 'utf8' },
    );
    assert.equal(r.status, 0, 'could not build the saved companies: ' + String(r.stderr).slice(-300));
    return readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ name: f, state: JSON.parse(readFileSync(join(dir, f), 'utf8')) }))
      .filter((x) => x.state && x.state.phase);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const where = (a: any, b: any, path = '', acc: string[] = []): string[] => {
  if (acc.length > 4 || JSON.stringify(a) === JSON.stringify(b)) return acc;
  if (a && b && typeof a === 'object' && typeof b === 'object')
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) where(a[k], b[k], path ? path + '.' + k : k, acc);
  else acc.push(path);
  return acc;
};

test('every engine helper the page calls while drawing leaves the saved game unchanged', () => {
  const helpers = pageCalls(),
    saves = savedCompanies();
  assert.ok(helpers.length > 100, 'found the helpers the page calls: ' + helpers.length);
  assert.ok(saves.length >= 15, 'saved companies: ' + saves.length);
  const phases = new Set(saves.map((s) => s.state.phase));
  for (const p of ['garage', 'hq', 'over']) assert.ok(phases.has(p), 'a saved company in the ' + p + ' phase');
  const changed: string[] = [];
  let calls = 0;
  // two companies from each phase are enough to reach every helper's own early returns and its real work
  const some = [...phases].flatMap((p) => saves.filter((s) => s.state.phase === p).slice(0, p === 'hq' ? 8 : 2));
  for (const { name, state } of some) {
    const building = (state.b || []).find((b: any) => b.lvl > 0)?.i ?? 0,
      person = (state.ppl || [])[0]?.id ?? 'x';
    // with nothing, and with the kinds of thing the page passes: an index, a plot, a person
    const tries: any[][] = [[], [0], [building], [person]];
    let s = JSON.parse(JSON.stringify(state));
    E.bindView(s);
    const before = JSON.stringify(s);
    for (const h of helpers)
      for (const args of tries) {
        try {
          (E as any)[h](...args);
        } catch {}
        calls++;
        const after = JSON.stringify(s);
        if (after === before) continue;
        changed.push(
          `${h}(${JSON.stringify(args).slice(1, -1)}) on ${name}: ${where(JSON.parse(before), JSON.parse(after)).join(', ')}`,
        );
        s = JSON.parse(before);
        E.bindView(s);
      }
  }
  assert.ok(calls > 4000, 'calls made: ' + calls);
  assert.deepEqual(changed.slice(0, 10), [], changed.length + ' read(s) changed the game');
});

test('binding a current save for viewing changes nothing either (it repairs only saves from older versions)', () => {
  for (const { name, state } of savedCompanies()) {
    const before = JSON.stringify(state);
    E.bindView(state);
    assert.equal(JSON.stringify(state), before, name);
    E.bindView(state);
    assert.equal(JSON.stringify(state), before, name + ', bound twice');
  }
});

test('the list of ways the page changes the game is exact: each is used by the page and exists', () => {
  const used = new Set<string>();
  for (const f of readdirSync(join(root, 'lib/client')).filter((f) => f.endsWith('.ts')))
    for (const m of readFileSync(join(root, 'lib/client', f), 'utf8').matchAll(/\bE\.([A-Za-z_][A-Za-z0-9_]*)\(/g))
      used.add(m[1]);
  for (const n of CHANGES) {
    assert.equal(typeof (E as any)[n], 'function', n + ' is an engine function');
    assert.ok(used.has(n), n + ' is in the list of changes but the page never calls it');
  }
});
