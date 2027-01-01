// The open ground of a campus by industry, the place somebody left, and the scaffolding round an upgrade
// (lib/client/trade-ground.ts, drawn by plazas.ts and game-ui.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { YARDS, EMPTY, emptyPlaces, wrapped, yard, type Yard } from '../lib/client/trade-ground.ts';
import { commonSpaces } from '../lib/client/plazas.ts';
const lots = Array.from({ length: 100 }, (_, k) => ({ k, x: (k % 10) - 5, z: Math.floor(k / 10) - 5 }));

test('every industry in the game has its own ground, and no two are the same', () => {
  const core = readFileSync(new URL('../lib/engine/core.ts', import.meta.url), 'utf8'), at = core.indexOf('const SECTORS: any[] = ['), ids = [...core.slice(at, core.indexOf('\n];', at)).matchAll(/^    id: '([a-z]+)'/gm)].map((m) => m[1]);
  assert.equal(ids.length, 10); assert.deepEqual(Object.keys(YARDS).sort(), ids.sort());
  assert.equal(new Set(Object.values(YARDS).map((y) => y.join())).size, 10); assert.equal(new Set(Object.values(YARDS).map((y) => y[0])).size, 10, 'the one nearest headquarters is different in each');
});
test('each yard is drawn, and stays inside its own plot', () => {
  for (const kind of new Set(Object.values(YARDS).flat()) as Set<Yard>) {
    let n = 0; const put = (half: number) => (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => { n++; assert.ok([x, y, z, w, h, d, c].every(Number.isFinite), kind); assert.ok(Math.abs(x) + w * half <= 1.2 && Math.abs(z) + d * half <= 1.2, `${kind} ${x},${z} ${w}x${d}`); assert.ok(y + h * half > 0.2); };
    yard(kind, put(0.5), put(1), 0x112233, 0x445566); assert.ok(n >= 8 && n <= 140, `${kind} ${n}`);
  }
});
test('the trade takes the open plots nearest headquarters, and building on one moves that one and leaves the rest', () => {
  const at = (used: Set<number>) => { const p = commonSpaces(lots, used, 'Pune', [], 'coffee'), yards = new Map([...p.layout].filter((x) => x[1].startsWith('yard-')).map(([k, v]) => [v, k])); for (const k of yards.values()) assert.ok(p.gardens.some((g) => g.k === k), 'it is drawn'); return yards; };
  // a campus whose middle is already built on, as every grown company's is
  const built = new Set(lots.filter((l) => Math.hypot(l.x, l.z) < 2.3).map((l) => l.k)), a = at(built); assert.deepEqual([...a.keys()].sort(), YARDS.coffee.map((y) => 'yard-' + y).sort());
  for (const k of a.values()) assert.ok(!built.has(k) && Math.hypot(lots[k].x, lots[k].z) < 4, 'beside the buildings');
  const gone = a.get('yard-silos')!, b = at(new Set([...built, gone])); assert.notEqual(b.get('yard-silos'), gone); assert.equal(b.get('yard-drying'), a.get('yard-drying')); assert.equal(b.get('yard-tables'), a.get('yard-tables'));
  assert.ok([...commonSpaces(lots, built, 'Pune', [], 'coffee').layout.values()].includes('pool')); assert.ok(![...commonSpaces(lots, built, 'Pune').layout.values()].some((x) => x.startsWith('yard-')));
});
test('a place is empty until somebody takes the job, or half a year has gone by', () => {
  const role = (n: string) => ({ Engineer: 'eng', Designer: 'des' })[n] || '', gone = [{ n: 'Asha', role: 'Engineer', mi: 20 }];
  assert.deepEqual(emptyPlaces(gone, [], 21, role), [{ role: 'eng', n: 'Asha' }]); assert.equal(emptyPlaces(gone, [], 20 + EMPTY, role).length, 0);
  assert.equal(emptyPlaces(gone, [{ role: 'eng', mi: 21 }], 22, role).length, 0); assert.equal(emptyPlaces(gone, [{ role: 'eng', mi: 5 }], 22, role).length, 1, 'a colleague who was here before is not a replacement');
  assert.equal(emptyPlaces([{ n: 'X', role: 'Juggler', mi: 20 }], [], 21, role).length, 0); assert.equal(emptyPlaces(undefined, [], 21, role).length, 0); assert.equal(emptyPlaces([...gone, { n: 'B', role: 'Engineer', mi: 21 }], [], 21, role).length, 1);
});
test('the scaffolding goes up, then comes down, and there is always some while there is work', () => {
  const n = [0, 0.25, 0.5, 0.75, 1].map((d) => wrapped(d, 100)); assert.ok(n[0] < n[1] && n[1] < n[2] && n[2] > n[3] && n[3] > n[4] && n[4] > 0); assert.ok(n.every((x) => x <= 100)); assert.equal(wrapped(-1, 100), n[0]); assert.equal(wrapped(2, 100), n[4]);
});
