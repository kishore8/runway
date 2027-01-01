// A campus that gets busier as the company grows (lib/client/busy-campus.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { busy, front, peopleIn, strangers } from '../lib/client/busy-campus.ts';
const here = [{ i: 1, t: 'hq', lvl: 3 }, { i: 2, t: 'lab', lvl: 2 }, { i: 3, t: 'cafe', lvl: 1 }, { i: 4, t: 'wh', lvl: 2 }, { i: 5, t: 'sales', lvl: 0 }];
const at = (r: string) => here.find((b) => b.t === ({ eng: 'lab', ops: 'wh' } as any)[r]) || here[0];
test('people are counted where they work, and the café gets a share of everybody', () => { assert.deepEqual(peopleIn({ eng: 8, ops: 4, cfo: 1, rep: 0 }, here, at), { 1: 1, 2: 8, 3: 2, 4: 4 }); assert.deepEqual(peopleIn({}, here, at), { 3: 0 }); assert.deepEqual(peopleIn({ eng: 8 }, [here[1], { i: 9, t: 'lab', lvl: 1 }], () => here[1]), { 2: 4, 9: 4 }, 'two labs share them'); });
test('more people, more outside; nobody, nothing; an unfinished building has nothing', () => {
  const n = [0, 1, 4, 10, 20, 60].map((k) => busy([here[1]], { 2: k }, 0)[0]?.rides || 0); assert.deepEqual(n, [0, 1, 2, 3, 4, 5]); assert.ok(!busy(here, { 5: 9 }, 1).some((x) => x.i === 5));
  const boxes = [0, 0.4, 0.7, 0.9, 1].map((f) => busy([here[3]], {}, f)[0]?.boxes || 0); assert.deepEqual(boxes, [0, 1, 2, 3, 4]); assert.equal(busy([here[1]], { 2: 1 }, 1)[0].boxes, 0); assert.equal(busy([here[1]], { 2: 1 }, 1, 2)[0].boxes, 4, 'the works, whatever building it is');
});
test('what stands outside stays in front of its own plot', () => { let n = 0; front((x, y, z, w, h, d) => { n++; assert.ok(Math.abs(x) + w / 2 <= 1.3 && z - d / 2 > 0.98 && z + d / 2 < 1.34 && y > 0.25, `${x} ${z}`); }, { i: 7, rides: 5, boxes: 4 }); assert.equal(n, 24); });
test('more strangers with more customers, fewer on a phone', () => { const a = [0, 50, 1e3, 1e5, 1e9].map((u) => strangers(u, false)), b = [0, 1e3, 1e9].map((u) => strangers(u, true)); assert.ok(a[0] === 3 && a.every((x, i) => !i || x >= a[i - 1]) && a[4] <= 9); assert.ok(b[2] <= 4 && b[0] === 1); });
