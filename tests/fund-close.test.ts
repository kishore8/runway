// A profitable company that stalls below the IPO bar ends when its investors' fund closes, instead of
// looping through "open a new market" until the twelve-year cap (sim seeds 1009 and 1057 used to run "long").
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './sim.ts';
for (const seed of [1009, 1057]) test(`careful coffee company (seed ${seed}) reaches an ending`, () => {
  const titles: string[] = [];
  const r: any = play(seed, 'diligent', 'coffee', 'Hyderabad', 2026, 'in', undefined, { onStep: (s: any) => {
    const p = s.pending; if (p?.k === 'event' && /fund is closing|money back/.test(p.e?.title || '')) {
      titles.push(p.e.title);
      if (/fund is closing/.test(p.e.title)) assert.ok(!p.e.c.some((c: any) => /new market|second product/i.test(c.l)), 'no growth push when the fund closes');
    }
  } } as any);
  assert.notEqual(r.end, 'long', `still running at month ${r.gameMonths}`);
  assert.ok(['acq', 'retire', 'ipo', 'leader', 'broke', 'burnout', 'ousted'].includes(r.end), r.end);
});
