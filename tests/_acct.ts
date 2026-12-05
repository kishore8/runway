import { play } from './sim.ts';
const seen = new Set<string>();
const r = play(Number(process.argv[2] || 21), 'diligent', process.argv[3] || 'saas', 'Mumbai', 2026, 'in', undefined, { onStep: (s: any) => {
  for (const m of s.inbox || []) if ((m.acct || /launched/.test(m.title)) && !seen.has(m.id)) { seen.add(m.id); console.log(`[${s.mi}] ${m.title} — ${m.text}`); if (m.c) console.log('   ' + m.c.map((c: any) => c.l).join(' | ')); }
} });
console.log('END', r.end, r.gameMonths, JSON.stringify((r.state.accts || []).map((a: any) => [a.n, a.sat])), JSON.stringify(r.state.launched));
