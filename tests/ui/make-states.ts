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
// the same grown company after HQ level 7, with one floor of every kind on its tower (lib/client/tower-floors.ts)
const tower: any = late && JSON.parse(JSON.stringify(late));
if (tower) {
  const h = tower.b.find((b: any) => b.t === 'hq');
  h.lvl = 7; delete h.up; delete h.queued;
  tower.tower = { f: ['desks', 'lab', 'care', 'line', 'school', 'rent', 'deck'], at: 0 };
}
for (const [k, v] of Object.entries({ garage, hq, late, tower })) if (v) writeFileSync(`${out}/s_${k}.json`, JSON.stringify(v));
console.log('saved', Object.entries({ garage, hq, late, tower }).filter(([, v]) => v).map(([k]) => k).join(','));
