// Saves game states at a few stages for the UI harness: garage, early campus, a grown company.
import { writeFileSync } from 'node:fs';
import { play } from '../sim.ts';
const out = process.argv[2] || '/tmp/ui';
let garage: any = null, hq: any = null, late: any = null;
play(4242, 'diligent', 'skincare', 'Bengaluru', 2026, 'in', undefined, { maxMi: 40, onStep: (s: any) => {
  if (!garage && s.phase === 'garage' && s.month >= 2 && !s.pending) garage = JSON.parse(JSON.stringify(s));
  if (!hq && s.phase === 'hq' && (s.mi || 0) >= 3 && !s.pending) hq = JSON.parse(JSON.stringify(s));
  if (!late && s.phase === 'hq' && (s.mi || 0) >= 30 && !s.pending) late = JSON.parse(JSON.stringify(s));
} });
for (const [k, v] of Object.entries({ garage, hq, late })) if (v) writeFileSync(`${out}/s_${k}.json`, JSON.stringify(v));
console.log('saved', Object.entries({ garage, hq, late }).filter(([, v]) => v).map(([k]) => k).join(','));
