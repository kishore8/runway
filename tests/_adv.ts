import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';
const seen = new Set<string>(); let last = -1;
play(41, 'lazy', process.argv[2] || 'skincare', 'Delhi NCR', 2026, 'in', undefined, { onStep: (s: any) => {
  if (s.phase === 'hq' && s.mi % 6 === 0 && s.mi !== last) { last = s.mi; E.bindView(s); const a = (E as any).adviceInfo(); console.log(`[${s.mi}]`, a.map((x: any) => `${x.who}: ${x.t} -> ${x.al}`).join(' || ')); }
  for (const m of s.inbox || []) if (/is coming/.test(m.title) && !seen.has(m.id)) { seen.add(m.id); console.log(`  MSG [${s.mi}] ${m.from}: ${m.title} | ${m.text} | ${m.c.map((c: any) => c.l).join(' / ')}`); }
} });
