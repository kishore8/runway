/*
 * Are the bills on a decision still worth reading once the company is big?
 *
 * Plays careful companies for ten years and, from year six on, lists every option that costs cash, as a share of that month's
 * revenue. A bill under a thousandth of a month's revenue is a rounding error to the founder reading it.
 *
 * Run: npm run cost-scale [companies=8] [first company=0]
 */
import '../lib/engine/content.ts';
import * as E0 from '../lib/engine/core.ts';
import { play } from './sim.ts';
const E = E0 as any;
const N = Number(process.argv[2] || 8), FROM = Number(process.argv[3] || 0);
const secs = E.SECTORS.filter((s: any) => !s.hidden);
const rows = new Map<string, { n: number; lo: number; hi: number; cash: number; rev: number }>();
let all = 0, tiny = 0;
for (let n = FROM; n < FROM + N; n++) {
  const inbox = new Set<string>();
  let last = '';
  play(61000 + n, 'diligent', secs[(n * 3) % secs.length].id, E.CITIES[n % 6], 2026, 'in', undefined, {
    hold: true, site: n % 3, hire: n % 2, maxMi: 120,
    onStep: (s: any) => {
      if ((s.mi || 0) < 60) return;
      const rev = s.fin?.months?.slice(-1)[0]?.rev || 0;
      if (rev < 1e7) return;
      const add = (title: string, kind: string, opts: any[]) => {
        for (const o of opts || []) {
          const c = o.fx?.cash;
          if (!(c < 0)) continue;
          const share = -c / rev, k = `${kind} ${title.replace(/[₹\d.,%]+/g, '#').slice(0, 60)} → ${String(o.l).slice(0, 40)}`, r = rows.get(k) || { n: 0, lo: 1e9, hi: 0, cash: 0, rev: 0 };
          r.n++; r.lo = Math.min(r.lo, share); r.hi = Math.max(r.hi, share); r.cash = -c; r.rev = rev; rows.set(k, r);
          all++; if (share < 0.001) tiny++;
        }
      };
      const m = s.pending, key = m ? `${m.k}|${m.e?.title || m.title || ''}${s.mi}` : '';
      if (key && key !== last && ['event', 'scene'].includes(m.k)) { last = key; add(m.e?.title || m.title || '', m.k, m.e?.c || m.c); } else if (!m) last = '';
      for (const g of s.inbox || []) if (g.c?.length && g.byRule == null && !inbox.has(g.id)) { inbox.add(g.id); add(g.title || "", "inbox", g.c); }
    },
  } as any);
}
const pct = (x: number) => (100 * x).toFixed(x < 0.001 ? 3 : 2) + '%';
console.log(`${all} cash bills from year 6 on · ${tiny} under 0.1% of a month's revenue (${((100 * tiny) / Math.max(1, all)).toFixed(0)}%)`);
console.log('\nSmallest:\n' + [...rows].sort((a, b) => a[1].lo - b[1].lo).slice(0, 30).map(([k, r]) => `${pct(r.lo)}–${pct(r.hi)}  ×${r.n}  ₹${Math.round(r.cash)} of ₹${Math.round(r.rev)}  ${k}`).join('\n'));
