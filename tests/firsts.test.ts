// First-hire and first-building stories match the business, not just its mechanical type.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
import { FIRSTS, FIRSTS_BY_SECTOR } from '../lib/engine/business.ts';

test('food delivery tells delivery stories when it first hires and builds, not packaged-food ones', () => {
  const texts = new Set<string>();
  play(347, 'diligent', 'food', 'Lagos', 2026, 'ng', undefined, { origin: 'laidoff', onStep: (s: any) => {
    for (const m of s.inbox || []) if (m.from === 'Your team') texts.add(String(m.text));
  } } as any);
  const packaged = [...Object.values(FIRSTS.food.r), ...Object.values(FIRSTS.food.b)];
  const own = [...Object.values(FIRSTS_BY_SECTOR.food.r), ...Object.values(FIRSTS_BY_SECTOR.food.b)];
  assert.ok([...texts].some((t) => own.includes(t)), 'a delivery first-story was told');
  for (const t of packaged) assert.ok(!texts.has(t as string), `packaged-food story leaked: ${t}`);
  for (const t of own) assert.ok(!/shelf life|corner shop|label/i.test(t as string), t as string);
});
