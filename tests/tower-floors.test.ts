import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../lib/engine/tower.ts';
import { towerFloors, LOOKS, DETAILED } from '../lib/client/tower-floors.ts';

/* a stand-in for the game's drawing helpers that only remembers what was drawn */
const draw = (kinds: any[], phone = false) => {
  const parts: any[] = [];
  const part = (o: any) => ({ position: { set(x: number, y: number, z: number) { Object.assign(o, { x, y, z }); } }, rotation: {}, o });
  const kit: any = {
    box: (w: number, h: number, d: number, c: any, x = 0, y = 0, z = 0) => part({ k: 'box', w, h, d, c, x, y, z }),
    cyl: (a: number, b: number, h: number, c: any, x = 0, y = 0, z = 0) => part({ k: 'cyl', h, c, x, y, z }),
    sign: (text: string) => part({ k: 'sign', text, h: 0 }),
    glow: (c: number) => 'glow' + c,
  };
  towerFloors({ add: (...a: any[]) => a.forEach((p) => parts.push(p.o)) }, kinds, 10, 0.5, kit, phone);
  return parts;
};

test('every kind of floor has its own look, so a choice shows in the city', () => {
  assert.deepEqual(Object.keys(LOOKS).sort(), [...KINDS].sort());
  assert.equal(new Set(KINDS.map((k) => JSON.stringify(draw([k])))).size, KINDS.length);
  assert.equal(new Set(KINDS.map((k) => LOOKS[k].body)).size, KINDS.length);
  for (const k of KINDS) assert.ok(draw([k]).some((p) => p.k === 'sign' && p.text === LOOKS[k].sign));
});

test('floors stack in the order they were built and stay inside their own height', () => {
  const p = draw(['lab', 'deck']), at = (t: string) => p.find((x) => x.text === t).y;
  assert.ok(at('LAB') > 10 && at('LAB') < 10.5 && at('DECK') > 10.5 && at('DECK') < 11);
  for (const k of KINDS) for (const q of draw([k])) assert.ok(q.y - q.h / 2 >= 10 - 1e-9 && q.y + q.h / 2 <= 10.5 + 1e-9, `${k} ${JSON.stringify(q)}`);
});

test('a very tall tower stays cheap to draw, and an unknown floor does not break the city', () => {
  const sixty = Array.from({ length: 60 }, (_, i) => KINDS[i % KINDS.length]);
  assert.ok(draw(sixty).length < 800, String(draw(sixty).length));
  assert.ok(draw(sixty, true).length < draw(sixty).length);
  assert.equal(draw(sixty).filter((p) => p.k === 'sign').length, DETAILED * 2);
  assert.ok(draw(['spa']).length > 0);
});
