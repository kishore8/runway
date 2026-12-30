// The board's "you said you would push for growth" line reads right when revenue fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
test('board meeting never says revenue "moved only -10%"', () => {
  const texts: string[] = [];
  // a dozen seeds, so the check does not hang on whether one game happens to miss a growth promise (six were too few:
  // two unrelated changes together left none of the eighteen games with a missed promise)
  for (const seed of [348, 349, 350, 351, 352, 353, 354, 355, 356, 357, 358, 359]) for (const style of ['diligent', 'lazy', 'risky']) play(seed, style as any, 'skincare', 'one-north', 2026, 'sg', undefined, { origin: 'returnee', onStep: (s: any) => {
    const p = s.pending; if (p?.k === 'event' && /board meeting/i.test(p.e?.title || '')) texts.push(String(p.e.text));
  } } as any);
  assert.ok(texts.length > 5, 'board meetings happened');
  for (const t of texts) assert.ok(!/moved only -|moved only 0%/.test(t), t);
  // a company losing money is never called profitable, however big its bank balance
  for (const t of texts) assert.ok(!/not needed \(profitable\), burn multiple/.test(t), t);
  assert.ok(texts.some((t) => /revenue fell \d+%|revenue did not move/.test(t)), 'a missed growth promise was reported');
});
