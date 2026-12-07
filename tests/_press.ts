import { play } from './sim.ts';
const seen = new Set<string>();
for (const sd of [31, 34]) {
  const r = play(sd, 'diligent', 'saas', 'Pune', 2026, 'in', undefined, { onStep: (s: any) => {
    for (const m of s.inbox || []) if ((m.press || /counter-offer/.test(m.title)) && !seen.has(m.id + sd)) { seen.add(m.id + sd); console.log(`[${s.mi}] ${m.from}: ${m.title}`); }
  } });
  const alt = (r.state.trail || []).filter((t: any) => t.alt).slice(-2);
  console.log('END', r.end, r.gameMonths, JSON.stringify(alt).slice(0, 400));
}
