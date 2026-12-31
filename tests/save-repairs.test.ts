// The repairs to older saves do exactly what they did before they were moved out of core.ts
// (lib/engine/systems/save-repairs.ts). Each expected result here was recorded on main before the move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const company = () => {
  const s: any = E.newGame({
    name: 'A',
    co: 'K',
    city: 'Pune',
    sector: 'saas',
    year: 2026,
    seed: 7,
    now: T0,
    demo: true,
  } as any).state;
  s.pending = null;
  return JSON.parse(JSON.stringify(s));
};
/* a save with a fault, taken in for one tick of the clock */
const repaired = (spoil: (s: any) => void) => {
  const s = company();
  spoil(s);
  return E.advance(s, (s.ts || T0) + 3000, 'live').state;
};
const plots = (s: any) => s.b.map((b: any) => b.i);

test('a current save is left as it is: its buildings stay on their plots', () => {
  const s = repaired(() => {});
  assert.deepEqual(plots(s).slice(0, 3), [275, 274, 299]);
  assert.equal(s.gv, 4);
});

test('a campus saved on the 14 by 14 grid is moved to the middle of today’s 24 by 24', () => {
  const s = repaired((s) => {
    s.gv = 3;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: 2 * 14 + 2 + k }));
  });
  assert.deepEqual(plots(s).slice(0, 3), [175, 176, 177]);
  assert.equal(s.gv, 4);
});

test('a campus saved on the 10 by 10 grid is moved twice, to the same middle', () => {
  const s = repaired((s) => {
    s.gv = 2;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: 33 + k }));
  });
  assert.deepEqual(plots(s).slice(0, 3), [250, 251, 252]);
  assert.equal(s.gv, 4);
});

test('a campus from before grids were numbered (6 wide) is moved three times and given the fields it lacked', () => {
  const s = repaired((s) => {
    delete s.gv;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: k }));
    delete s.land;
    delete s.stats;
    delete s.style;
  });
  assert.deepEqual(plots(s).slice(0, 3), [225, 226, 227]);
  assert.equal(s.gv, 4);
  assert.ok(s.land && s.stats && s.style);
});

test('…and a second city from that time gets the headquarters it was missing', () => {
  const s = repaired((s) => {
    delete s.gv;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: k }));
    s.cities = [...(s.cities || ['Pune']), 'Delhi'];
    delete s.land;
  });
  assert.deepEqual(plots(s).slice(0, 4), [225, 226, 227, 851]);
  assert.equal(s.b[3].t, 'hq');
});

test('the same invitation from a former colleague, sent three times, is kept once; an answered one is left', () => {
  const s = repaired((s) => {
    s.inbox = [1, 2, 3].map((k) => ({ id: 'al' + k, alum: 1, from: 'Old friend', title: 'An invitation', c: [] }));
    s.inbox.push({ id: 'al9', alum: 1, from: 'Other', title: 'An invitation', c: [], res: 1 });
  });
  assert.deepEqual(
    s.inbox.filter((m: any) => m.alum).map((m: any) => m.id),
    ['al1', 'al9'],
  );
});

test('an expansion loan under its old name becomes a debt, with what is left worked out in money', () => {
  const s = repaired((s) => {
    s.loans = [{ k: 'Expansion loan', emi: 5000, left: 12 }];
  });
  assert.deepEqual(s.loans, [{ k: 'debt', emi: 5000, left: 60000 }]);
});

test('the repairs run once: a save that has been repaired is not changed by being taken in again', () => {
  let s = repaired((s) => {
    delete s.gv;
    s.b = s.b.map((b: any, k: number) => ({ ...b, i: k }));
  });
  const first = plots(s);
  s = E.advance(JSON.parse(JSON.stringify(s)), s.ts + 3000, 'live').state;
  assert.deepEqual(plots(s), first);
});

test('the repairs live in their own file, and the comparison used to move them is in the repository', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(core, /^function migrate\(\) \{/m);
  assert.doesNotMatch(core, /^function reachMigrate\(\) \{/m);
  assert.match(core, /import \{ migrate, reachMigrate \} from '\.\/systems\/save-repairs\.ts';/);
  const moved = readFileSync(new URL('../lib/engine/systems/save-repairs.ts', import.meta.url), 'utf8');
  assert.match(moved, /export function migrate\(\)/);
  assert.match(moved, /SaveFormat\.upgrade\(S\);/, 'numbered migrations still run first');
  assert.ok(existsSync(new URL('./parity.ts', import.meta.url)));
  assert.match(readFileSync(new URL('../package.json', import.meta.url), 'utf8'), /"parity": /);
});
