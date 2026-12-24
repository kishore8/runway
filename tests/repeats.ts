/*
 * How much of a long game is a decision you have already seen in the same game?
 *
 * Plays careful companies for ten years and counts, year by year, the decisions put to the founder (pop-ups, conversations and
 * inbox messages that want an answer) and how many of them had the same title earlier in that game, names and numbers aside.
 * What the team handled for you is not counted: it never asked. Ends with the titles that came back most.
 *
 * Run: npm run repeats [companies=16] [first company=0]
 */
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import { play } from './sim.ts';
const E = E0 as any;
const N = Number(process.argv[2] || 16), FROM = Number(process.argv[3] || 0);
const secs = E.SECTORS.filter((s: any) => !s.hidden);
const yr: Record<number, { n: number; again: number; games: number }> = {}, top = new Map<string, number>();
for (let n = FROM; n < FROM + N; n++) {
  const seen = new Map<string, number>(), inbox = new Set<string>(), years = new Set<number>();
  let last = '';
  play(61000 + n, 'diligent', secs[(n * 3) % secs.length].id, E.CITIES[n % 6], 2026, 'in', undefined, {
    hold: true, site: n % 3, hire: n % 2, maxMi: 120,
    onStep: (s: any) => {
      const y = Math.floor((s.mi || 0) / 12) + 1;
      years.add(y);
      const add = (title: string, kind: string) => {
        const t = title.replace(/[₹\d.,%]+/g, '#').slice(0, 70), o = (yr[y] ??= { n: 0, again: 0, games: 0 }), c = (seen.get(t) || 0) + 1;
        o.n++; seen.set(t, c);
        if (c > 1) { o.again++; top.set(`${kind} ${t}`, (top.get(`${kind} ${t}`) || 0) + 1); }
      };
      const m = s.pending, key = m ? `${m.k}|${m.e?.title || m.title || ''}${s.mi}` : '';
      if (key && key !== last && ['event', 'scene'].includes(m.k)) { last = key; add(m.e?.title || m.title || '', m.k); } else if (!m) last = '';
      for (const g of s.inbox || []) if (g.c?.length && g.byRule == null && !inbox.has(g.id)) { inbox.add(g.id); add(g.title || '', 'inbox'); }
    },
  } as any);
  for (const y of years) (yr[y] ??= { n: 0, again: 0, games: 0 }).games++;
}
for (const y in yr) { const o = yr[y]; console.log(`year ${y}: ${o.games} companies · ${(o.n / o.games).toFixed(1)} decisions each · ${(o.again / o.games).toFixed(1)} seen before (${((100 * o.again) / Math.max(1, o.n)).toFixed(0)}%)`); }
console.log('\nCame back most:\n' + [...top].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([t, c]) => `${c}  ${t}`).join('\n'));
