// People on the campus go to the building their job is done in (lib/client/workplace.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKPLACE, workplaceOf, stepToWork } from '../lib/client/workplace.ts';
import * as E from '../lib/engine/core.ts';

const B = (i: number, t: string, lvl = 1) => ({ i, t, lvl });
const GRID = [-5.2, -2.6, 0, 2.6, 5.2];
const ALL = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const inside = (u: any) => ALL.filter(([x, z]) => GRID[u.xi + x] !== undefined && GRID[u.zi + z] !== undefined);

test('every role the game hires has a workplace, and every workplace is a building the game has', () => {
  for (const role of Object.keys((E as any).ROLES)) assert.ok(WORKPLACE[role], role + ' has nowhere to work');
  const kinds = new Set(Object.keys((E as any).B));
  assert.ok(kinds.has('hq') && kinds.has('lab'));
  for (const list of Object.values(WORKPLACE))
    for (const t of list) assert.ok(t === 'works' || kinds.has(t), t + ' is not a building');
});

test('an engineer works at the lab, a rep at the sales office; with neither built, both work from headquarters', () => {
  const here = [B(1, 'hq', 2), B(2, 'lab'), B(3, 'sales')];
  assert.equal(workplaceOf('eng', here)!.i, 2);
  assert.equal(workplaceOf('rep', here)!.i, 3);
  assert.equal(workplaceOf('eng', [B(1, 'hq')])!.i, 1);
  assert.equal(workplaceOf('rep', [B(1, 'hq')])!.i, 1);
  assert.equal(workplaceOf('eng', []), null);
});

test('a building still going up is nobody’s workplace yet; the biggest of a kind wins', () => {
  assert.equal(workplaceOf('eng', [B(1, 'hq'), B(2, 'lab', 0)])!.i, 1);
  assert.equal(workplaceOf('rep', [B(1, 'hq'), B(2, 'sales', 1), B(3, 'sales', 3)])!.i, 3);
});

test('operations work at the company’s works, whatever kind of building that is in its industry', () => {
  const here = [B(1, 'hq'), B(2, 'farm'), B(3, 'shield'), B(4, 'wh')];
  assert.equal(workplaceOf('ops', here, 3)!.i, 3);
  assert.equal(workplaceOf('ops', here, 2)!.i, 2);
  // the works are run from headquarters: operations fall back to the warehouse, not to a desk at headquarters
  assert.equal(workplaceOf('ops', here, 1)!.i, 4);
});

test('someone walks to the corner nearest their building, stops there facing it, strolls, and comes back', () => {
  const goal = { x: 3.9, z: 3.9 };
  const u: any = { xi: 0, zi: 0, stop: 2 };
  let steps = 0;
  for (; steps < 20; steps++) {
    const [dx, dz] = stepToWork(u, inside(u), goal, GRID, GRID, () => 0);
    if (!dx && !dz) break;
    u.xi += dx;
    u.zi += dz;
  }
  const near = Math.hypot(GRID[u.xi] - goal.x, GRID[u.zi] - goal.z);
  assert.ok(near < 2, 'stopped ' + near + ' from the building after ' + steps + ' steps');
  assert.ok(u.pause >= 9, 'stands a while');
  assert.ok(u.wander >= 1 && u.wander <= 3, 'then a short stroll');
  // faces the building, and stands a little in from the corner towards it
  assert.ok(Math.abs(u.look - Math.atan2(goal.x - GRID[u.xi], goal.z - GRID[u.zi])) < 1e-9);
  const off = Math.hypot(u.sx, u.sz);
  assert.ok(off > 0.2 && off < 0.7, 'offset ' + off);
  assert.ok(
    Math.hypot(GRID[u.xi] + u.sx - goal.x, GRID[u.zi] + u.sz - goal.z) < near,
    'the standing place is nearer the building',
  );
  // the stroll, then back to a corner of the same building
  const strolled = u.wander;
  u.pause = 0;
  for (let k = 0; k < strolled; k++) {
    const [dx, dz] = stepToWork(u, inside(u), goal, GRID, GRID, () => 0);
    assert.ok(dx || dz, 'strolling moves');
    u.xi += dx;
    u.zi += dz;
  }
  for (let k = 0; k < 20; k++) {
    const [dx, dz] = stepToWork(u, inside(u), goal, GRID, GRID, () => 0);
    if (!dx && !dz) break;
    u.xi += dx;
    u.zi += dz;
  }
  assert.ok(Math.hypot(GRID[u.xi] - goal.x, GRID[u.zi] - goal.z) < 2, 'back at work');
});

test('colleagues at the same corner stand in different places and stay different lengths of time', () => {
  const goal = { x: 1.3, z: 1.3 };
  const at = [0, 1, 2, 3, 4].map((stop) => {
    const u: any = { xi: 2, zi: 2, stop };
    assert.deepEqual(
      stepToWork(u, inside(u), goal, GRID, GRID, () => 0),
      [0, 0],
    );
    return u;
  });
  assert.equal(new Set(at.map((u) => u.sx.toFixed(3) + ',' + u.sz.toFixed(3))).size, 5);
  assert.equal(new Set(at.map((u) => u.pause)).size, 5);
});

test('the campus uses it: staff head for work, visitors keep their own routes, and it lives outside game-ui', () => {
  const ui = readFileSync(new URL('../lib/client/game-ui.ts', import.meta.url), 'utf8');
  assert.match(ui, /from '\.\/workplace'/);
  assert.match(ui, /stepToWork\(u, options, goal, XG, ZG, rnd\)/);
  assert.match(ui, /if \(!stops\?\.length\) return options\[rnd\(options\.length\)\]/);
  assert.ok(!/export const WORKPLACE/.test(ui), 'the table of workplaces is not in game-ui.ts');
});
