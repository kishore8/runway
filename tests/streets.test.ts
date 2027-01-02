// The campus and the town nearest it stand on one grid (lib/engine/campus-grid.ts, lib/client/streets.ts). The owner, 2 January 2027:
// one square road round the campus did not look like a city; and then, roads through the middle of the campus looked worse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LINE, PITCH, STREET, TILE, isStreet, plotAt, ringEdge } from '../lib/engine/campus-grid.ts';
import { ASPHALT, HALF, PAVING, WALK, aside, lines, streets } from '../lib/client/streets.ts';
import * as Geo from '../lib/client/city-geo.ts';
const GW = 24, cols = Array.from({ length: GW }, (_, i) => plotAt(i, GW));
test('plots stand in blocks of two by two, the same on both sides, none on a street and none on another', () => {
  for (let i = 0; i < GW; i++) assert.ok(Math.abs(cols[i] + cols[GW - 1 - i]) < 1e-9);
  const gaps = cols.slice(1).map((x, i) => +(x - cols[i] - TILE).toFixed(6)), way = +(PITCH - TILE).toFixed(6), st = +STREET.toFixed(6);
  assert.deepEqual([...new Set(gaps)].sort(), [way, st].sort()); gaps.forEach((g, i) => assert.equal(g, isStreet(i + 1 - GW / 2) ? st : way));
  for (const x of cols) for (let j = -11; j <= 11; j += 2) assert.ok(Math.abs(x - j * LINE) >= TILE / 2 + HALF + 2 * WALK - 1e-9, `${x} ${j}`);
  assert.ok(Math.abs(ringEdge(1) - (plotAt(13, GW) + TILE / 2)) < 1e-9);
});
test('the streets begin at the avenue and run into the town, and never under a monument', () => {
  for (const ring of [0, 2, 5, 9]) {
    const R = (ring + 2) * LINE + 1.55, keep: [number, number, number][] = [[0, -R - 5, 7.5]], { boxes, lamps } = streets({ R, owned: ring, out: 8, keep });
    assert.ok(lines(R).length >= 2 && lines(R).every(isStreet)); assert.ok(boxes.length < 6000, String(boxes.length)); assert.ok(lamps.length > 0);
    for (const b of [...boxes, ...lamps]) assert.ok(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0);
    assert.ok(boxes.some((b) => b[0] + b[3] / 2 > R + 6)); assert.ok(!boxes.some((b) => b[2] - b[5] / 2 < -R - 6 && Math.abs(b[0]) < 3), 'a road under the monument');
    assert.ok(!streets({ R, owned: ring, out: 0 }).boxes.some((b) => Math.abs(b[0]) + b[3] / 2 > R + 2));
  }
});
test('no road inside the campus: paved paths with trees, and people walk beside the trees', () => {
  for (const ring of [0, 1, 2, 5, 9]) {
    const R = (ring + 2) * LINE + 1.55, { boxes, leaves, lamps } = streets({ R, owned: ring, out: 8, lawn: 0x7f9762 }), own = (ring + 1) * LINE + STREET;
    for (const b of boxes) if (b[6] === ASPHALT) assert.ok(Math.max(Math.abs(b[0]) - b[3] / 2, Math.abs(b[2]) - b[5] / 2) > R - 1, `asphalt at ${b.slice(0, 3)}`);
    assert.ok(boxes.some((b) => b[6] === PAVING)); assert.ok(lamps.length > 0); assert.ok(leaves.length > 0 && leaves.length < 700, String(leaves.length));
    for (const t of leaves) { assert.ok(Math.max(Math.abs(t[0]), Math.abs(t[2])) < own); assert.ok([t[0], t[2]].some((v) => isStreet(Math.round(v / LINE)) && Math.abs(v - Math.round(v / LINE) * LINE) < 1e-6), 'a tree stands on a plot'); }
  }
  for (const s of [-1, 1]) { assert.equal(aside(2, s), 0); assert.ok(Math.abs(aside(3, s)) > 0.5 && Math.abs(aside(3, s)) < STREET / 2); }
});
test('the town nearest the campus stands on the same grid, clear of every street', () => {
  for (const c of Object.keys(Geo.PLACES)) for (const R of [7.75, 20.15, 36.6]) {
    const L = Geo.layout(c)!, { homes, paved } = Geo.houses(L, R, [], 3), by = homes.filter((h) => h.by); assert.ok(paved.length >= by.length);
    for (const h of by) { assert.ok(Math.max(Math.abs(h.x), Math.abs(h.z)) - h.w / 2 > R + 1.2); for (const v of [h.x, h.z]) for (let j = -25; j <= 25; j += 2) assert.ok(Math.abs(v - j * LINE) > h.w / 2 + HALF, `${c} ${R} ${v}`); }
  }
});
