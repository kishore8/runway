import test from 'node:test';
import assert from 'node:assert/strict';
import { backWall, sideWall, MIN_BODY } from '../lib/client/back-wall.ts';

// the bodies the game really builds: width, height, depth
const BODIES = [
  ['design studio', 1.6, 0.8, 1.3],
  ['legal office', 1.6, 0.77, 1.1],
  ['factory', 1.95, 0.69, 1.5],
  ['warehouse', 1.95, 0.65, 1.5],
  ['tea stall', 1.2, 0.7, 0.9],
  ['tall lab', 1.7, 1.6, 1.4],
  ['lowest wall that gets one', MIN_BODY.w, MIN_BODY.h, MIN_BODY.d],
] as const;

test('every part lies on the wall, inside its edges, and nothing overlaps', () => {
  for (const [name, w, h, d] of BODIES)
    for (let seed = 0; seed < 16; seed++) {
      const body = { x: 0.1, z: -d / 2, y0: 0.12, w, h, d };
      const parts = backWall(body, seed)!;
      assert.ok(parts, name);
      for (const p of parts) {
        assert.ok(
          p.x - p.w / 2 >= body.x - w / 2 - 1e-9 && p.x + p.w / 2 <= body.x + w / 2 + 1e-9,
          `${name} ${p.kind} inside the wall, across`,
        );
        assert.ok(
          p.y - p.h / 2 >= body.y0 - 1e-9 && p.y + p.h / 2 <= body.y0 + h + 1e-9,
          `${name} ${p.kind} inside the wall, up`,
        );
        assert.ok(p.w > 0 && p.h > 0, `${name} ${p.kind} has a size`);
        assert.ok(p.z < body.z && p.z > body.z - 0.03, `${name} ${p.kind} sits just proud of the wall`);
      }
      for (let i = 0; i < parts.length; i++)
        for (let j = i + 1; j < parts.length; j++) {
          const a = parts[i],
            b = parts[j];
          const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-9 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1e-9;
          assert.ok(apart, `${name} seed ${seed}: ${a.kind} and ${b.kind} overlap`);
        }
    }
});

test('a wall has one door standing on the ground, a pipe, and one or two windows above ground level', () => {
  const wide = backWall({ x: 0, z: -0.65, y0: 0.12, w: 1.6, h: 0.8, d: 1.3 }, 3)!;
  assert.equal(wide.filter((p) => p.kind === 'door').length, 1);
  assert.equal(wide.filter((p) => p.kind === 'pipe').length, 1);
  assert.equal(wide.filter((p) => p.kind === 'window').length, 2);
  const door = wide.find((p) => p.kind === 'door')!;
  assert.ok(Math.abs(door.y - door.h / 2 - 0.12) < 1e-9, 'the door stands on the ground');
  for (const w of wide.filter((p) => p.kind === 'window')) assert.ok(w.y - w.h / 2 > 0.12 + 0.2);
  const narrow = backWall({ x: 0, z: -0.45, y0: 0.12, w: 1.2, h: 0.7, d: 0.9 }, 3)!;
  assert.equal(narrow.filter((p) => p.kind === 'window').length, 1);
});

test('a kiosk gets nothing, and the same building always gets the same back', () => {
  assert.equal(backWall({ x: 0, z: 0, y0: 0, w: 0.9, h: 0.7, d: 0.9 }, 1), null);
  assert.equal(backWall({ x: 0, z: 0, y0: 0, w: 1.6, h: 0.4, d: 1.2 }, 1), null);
  assert.equal(backWall({ x: 0, z: 0, y0: 0, w: 1.6, h: 0.8, d: 0.5 }, 1), null);
  const body = { x: 0, z: -0.65, y0: 0.12, w: 1.6, h: 0.8, d: 1.3 };
  assert.deepEqual(backWall(body, 7), backWall(body, 7));
  // neighbours differ: the door is not always at the same end, and not every window is lit
  const sides = new Set(
    Array.from({ length: 8 }, (_, s) => Math.sign(backWall(body, s)!.find((p) => p.kind === 'door')!.x)),
  );
  assert.equal(sides.size, 2);
  const lit = Array.from({ length: 8 }, (_, s) => backWall(body, s)!.filter((p) => p.lit).length);
  assert.ok(Math.min(...lit) === 0 && Math.max(...lit) === 2);
});

test('side walls: every part lies on the wall, inside its edges, and nothing overlaps', () => {
  for (const [name, w, h, d] of BODIES)
    for (let seed = 0; seed < 64; seed++)
      for (const side of [-1, 1] as const) {
        const body = { x: 0.1, z: -d / 2, y0: 0.12, w, h, d };
        const parts = sideWall(body, seed, side);
        if (d < 0.9) {
          assert.equal(parts, null, `${name}: too shallow for side windows`);
          continue;
        }
        assert.ok(parts && parts.length >= 1, name);
        for (const p of parts!) {
          assert.ok(
            p.z - p.w / 2 >= body.z - 1e-9 && p.z + p.w / 2 <= body.z + d + 1e-9,
            `${name} ${p.kind} inside the wall, along`,
          );
          assert.ok(
            p.y - p.h / 2 >= body.y0 - 1e-9 && p.y + p.h / 2 <= body.y0 + h + 1e-9,
            `${name} ${p.kind} inside the wall, up`,
          );
          assert.ok(p.w > 0 && p.h > 0);
        }
        for (let i = 0; i < parts!.length; i++)
          for (let j = i + 1; j < parts!.length; j++) {
            const a = parts![i],
              b = parts![j];
            assert.ok(
              Math.abs(a.z - b.z) >= (a.w + b.w) / 2 - 1e-9 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1e-9,
              `${name} seed ${seed}: ${a.kind} and ${b.kind} overlap`,
            );
          }
      }
});

test('side walls: a deep building gets two windows, the vent is on one side only, and the two sides differ', () => {
  const deep = { x: 0, z: -0.75, y0: 0.12, w: 1.95, h: 0.69, d: 1.5 },
    shallow = { x: 0, z: -0.55, y0: 0.12, w: 1.6, h: 0.77, d: 1.1 };
  assert.equal(sideWall(deep, 2, 1)!.filter((p) => p.kind === 'window').length, 2);
  const tall = { ...deep, h: 1.6 };
  assert.equal(sideWall(tall, 2, 1)!.filter((p) => p.kind === 'window').length, 4, 'a tall wall has two rows');
  assert.equal(sideWall(shallow, 2, 1)!.filter((p) => p.kind === 'window').length, 1);
  for (let seed = 0; seed < 8; seed++) {
    const vents = [-1, 1].map((side) => sideWall(deep, seed, side as -1 | 1)!.filter((p) => p.kind === 'vent').length);
    assert.equal(vents[0] + vents[1], 1, 'one vent a building');
  }
  assert.deepEqual(sideWall(deep, 9, -1), sideWall(deep, 9, -1));
  const differ = Array.from(
    { length: 64 },
    (_, s) =>
      JSON.stringify(sideWall(deep, s, -1)!.map((p) => p.lit)) !==
      JSON.stringify(
        sideWall(deep, s, 1)!
          .filter((p) => p.kind === 'window')
          .map((p) => p.lit),
      ),
  );
  assert.ok(differ.some(Boolean));
});
