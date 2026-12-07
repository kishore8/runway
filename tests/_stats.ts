// Game-quality stats: plays games with the sim bots and prints one JSON line per game.
// Run: node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/_stats.ts <first> <count> <step>
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

const first = Number(process.argv[2] || 0), count = Number(process.argv[3] || 30), step = Number(process.argv[4] || 1);
const SECT = E.SECTORS.map((s: any) => s.id);
const CITIES6 = E.CITIES.slice(0, 6);
const styles = ['diligent', 'lazy', 'risky'] as const;

for (let k = 0; k < count; k++) {
  const n = first + k * step;
  const ev: { t: string; mi: number; why: boolean }[] = [];
  let lastKey = '', minCash = Infinity, lowRunwayWarned = false, inbox = new Set<string>();
  const r = play(5000 + n, styles[n % 3] as any, SECT[n % SECT.length], CITIES6[n % 6], 2026, 'in', undefined, {
    onStep: (s: any) => {
      const p = s.pending;
      if (p && p.k === 'event' && p.e) {
        const key = p.e.title + '|' + s.mi;
        if (key !== lastKey) { lastKey = key; ev.push({ t: p.e.title, mi: s.mi || 0, why: !!p.e.why }); }
        if (/runway|last chance|payroll/i.test(p.e.title || '')) lowRunwayWarned = true;
      }
      for (const m of s.inbox || []) inbox.add(m.id);
      if (s.phase === 'hq' && typeof s.cash === 'number') minCash = Math.min(minCash, s.cash);
    },
  });
  const st = r.state;
  const titles = ev.map((e) => e.t);
  const cnt: Record<string, number> = {};
  titles.forEach((t) => (cnt[t] = (cnt[t] || 0) + 1));
  // longest stretch of game months with no event, from the first campus month
  const mis = ev.map((e) => e.mi).sort((a, b) => a - b);
  let gap = 0; for (let i = 1; i < mis.length; i++) gap = Math.max(gap, mis[i] - mis[i - 1]);
  // events in the same month as the previous one (pile-ups)
  const perM: Record<number, number> = {}; ev.forEach((e) => (perM[e.mi] = (perM[e.mi] || 0) + 1));
  const pile = Math.max(0, ...Object.values(perM));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  const logTxt = JSON.stringify(st.log || []);
  console.log(JSON.stringify({
    n, style: r.style, sector: r.sector, end: r.end, exitKind: st.exitKind || null, paid: (st.payout || 0) > 0, listed: r.listed, months: r.gameMonths || 0,
    campus: !!r.ms.campus, events: ev.length, unique: Object.keys(cnt).length, maxRepeat: Math.max(0, ...Object.entries(cnt).filter(([t]) => !/board meeting|runway check|payroll/i.test(t)).map(([, v]) => v)),
    why: ev.filter((e) => e.why).length, gap, pile, inbox: inbox.size, first3: titles.slice(0, 3).join(' > '), top: top[0] + ' x' + top[1],
    warned: lowRunwayWarned || /runway|last chance/i.test(logTxt), errors: r.errors, stuck: r.stuckAt || '',
  }));
}
