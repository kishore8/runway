// The board's "you said you would push for growth" line reads right when revenue fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
test('board meeting never says revenue "moved only -10%"', () => {
  const texts: string[] = [];
  play(348, 'diligent', 'skincare', 'one-north', 2026, 'sg', undefined, { origin: 'returnee', onStep: (s: any) => {
    const p = s.pending; if (p?.k === 'event' && /board meeting/i.test(p.e?.title || '')) texts.push(String(p.e.text));
  } } as any);
  assert.ok(texts.length > 5, 'board meetings happened');
  for (const t of texts) assert.ok(!/moved only -|moved only 0%/.test(t), t);
  // a company losing money is never called profitable, however big its bank balance
  for (const t of texts) assert.ok(!/not needed \(profitable\), burn multiple/.test(t), t);
  assert.ok(texts.some((t) => /revenue fell \d+%|revenue did not move/.test(t)), 'a missed growth promise was reported');
});
