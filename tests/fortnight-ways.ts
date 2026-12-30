// The same companies played three ways through the founder's fortnight: random legal taps, a fixed growth plan, and
// a plan that reads the company (tests/fortnight-bots.ts). Whole games on the real engine, through the simulator's
// own careful founder (tests/sim.ts), who differs between the three only in how the fortnight is played.
//
// Run: npm run fortnight:ways                  10 seeds x 3 businesses x (3 ways + leaving it alone) = 120 games
//      npm run fortnight:ways -- 2             2 seeds, for a quick look
//      npm run fortnight:ways -- 10 150 kinds  one business of each of the nine kinds: 360 games
//      npm run fortnight:ways -- 10 19 kinds   the same, stopped after the first fortnight
// It reports what happened. It asserts nothing about who should win, and nothing in the game forces a loss.
import * as E from '../lib/engine/core.ts';
import { play, type FortnightBot } from './sim.ts';
import { growthBot, randomBot, readerBot } from './fortnight-bots.ts';
import * as L from '../lib/engine/fortnight-lasting.ts';

export const WAYS = ['alone', 'random', 'growth', 'reader'] as const;
export type Way = (typeof WAYS)[number];
function rnd(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** One whole game. The fortnights it played are counted as they close, from the saved state alone. */
export function game(seed: number, sector: string, way: Way, maxMi = 150) {
  const read = () => E.fortnightInfo();
  const bot: FortnightBot | undefined = way === 'random' ? randomBot(rnd(seed * 31 + 7), read) : way === 'growth' ? growthBot(read) : way === 'reader' ? readerBot(read) : undefined;
  const seen = { n: 0, last: 0, kept: 0, missed: 0, handed: 0, open: 0, did: {} as Record<string, number>, trust: 0, memories: 0, at36: 0, at60: 0, hype36: 0, direct: 0, name: 0, spent: 0, trial: 0, asked: 0 };
  const r = play(seed, 'diligent', sector, 'Hyderabad', 2026, 'in', undefined, {
    fortnight: bot,
    maxMi,
    onStep(state: any) {
      // customers three and five years in, so games of different lengths can be compared
      if ((state.mi || 0) === 36) { seen.at36 = state.users || 0; seen.hype36 = state.hype || 0; }
      if ((state.mi || 0) === 60) seen.at60 = state.users || 0;
      const fn = state.fn;
      if (!fn?.last || fn.n === seen.last) return;
      seen.last = fn.n;
      seen.n++;
      const f = fn.last.f;
      // what this one fortnight did by itself: customers moved (as a share of the company), money spent, trial customers kept
      seen.direct += (100 * (fn.last.units || 0)) / Math.max(1, state.users);
      // and what it did to what people say about the company (hype, out of 100)
      seen.name += fn.last.hype || 0;
      seen.spent += f.spent / Math.max(1, f.sit.n.promoCost || 1);
      seen.trial += (100 * (fn.trial?.kept || 0)) / Math.max(1, state.users);
      // fortnights in which a large account asked for the team
      if (f.sit.n.accountCount) seen.asked++;
      if (f.meet?.kept === true) seen.kept++;
      if (f.meet?.kept === false) seen.missed++;
      seen.open += f.open;
      for (const i of f.plan) if (i.st === 'done') { seen.did[i.a] = (seen.did[i.a] || 0) + 1; if (i.by) seen.handed++; }
      for (const p of fn.last.people || []) { seen.trust += p.d; seen.memories++; }
    },
  });
  return { seed, sector, way, end: r.end as string, win: !!E.endWin(r.state), months: r.gameMonths as number, campus: r.ms.campus as number | undefined, errors: r.errors, log: r.log, listed: r.listed, cash: Math.round(r.state.cash),
    // what the company is still carrying when the game stops: how much heavier its problem makes each month (0: dealt with)
    weight: L.weight(r.state.fn?.before, Math.max(10, Math.round((r.state.users || 0) / 40))), ...seen };
}

if (process.argv[1] && process.argv[1].endsWith('fortnight-ways.ts')) {
  const seeds = Number(process.argv[2] || 10);
  // a month cap: `npm run fortnight:ways -- 10 19` stops every game after its first fortnight, when the companies the
  // three ways are playing are still identical, so the fortnight's own effect can be read without the rest of the game
  const cap = Number(process.argv[3] || 150);
  // which businesses: three by default; `kinds` plays one of each of the nine kinds of business (lib/engine/fortnight-kinds.ts)
  const KINDS = ['saas', 'upi', 'qcom', 'skincare', 'coffee', 'ev', 'health', 'edtech', 'prop'];
  const sectors = process.argv[4] === 'kinds' ? KINDS : (process.argv[4] || 'upi,coffee,saas').split(',');
  const out: ReturnType<typeof game>[] = [];
  for (const sector of sectors) for (let s = 0; s < seeds; s++) for (const way of WAYS) out.push(game(2000 + s, sector, way, cap));
  const avg = (l: number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : 0);
  console.log(`games ${out.length}: ${seeds} seeds x ${sectors.join(', ')} x ${WAYS.join(', ')}`);
  console.log('problems', out.reduce((n, r) => n + r.errors, 0), [...new Set(out.flatMap((r) => r.log))].slice(0, 6).join(' | '));
  for (const group of ['all', ...sectors]) {
    console.log(`\n${group}`);
    console.log('way      games  wins  campus  survived-to-campus%  months  fortnights  open-left  kept  missed  handed  trust  customers-at-3y  at-5y');
    for (const way of WAYS) {
      const g = out.filter((r) => r.way === way && (group === 'all' || r.sector === group));
      const camp = g.filter((r) => r.campus);
      console.log(
        [way.padEnd(8), String(g.length).padStart(5), String(g.filter((r) => r.win).length).padStart(5), String(avg(camp.map((r) => r.campus!))).padStart(7), String(Math.round((100 * camp.length) / g.length)).padStart(20),
          String(avg(g.map((r) => r.months))).padStart(7), String(avg(g.map((r) => r.n))).padStart(11), String(avg(g.filter((r) => r.n).map((r) => r.open / r.n))).padStart(10), String(g.reduce((n, r) => n + r.kept, 0)).padStart(5),
          String(g.reduce((n, r) => n + r.missed, 0)).padStart(7), String(g.reduce((n, r) => n + r.handed, 0)).padStart(7), String(g.reduce((n, r) => n + r.trust, 0)).padStart(6), String(Math.round(avg(g.filter((r) => r.at36).map((r) => r.at36)))).padStart(15), String(Math.round(avg(g.filter((r) => r.at60).map((r) => r.at60)))).padStart(6)].join(' '),
      );
    }
    console.log('endings', WAYS.map((w) => `${w}: ${JSON.stringify(out.filter((r) => r.way === w && (group === 'all' || r.sector === group)).reduce((a: any, r) => ((a[r.end] = (a[r.end] || 0) + 1), a), {}))}`).join('  '));
  }
  console.log('\nwhat one fortnight did by itself, on average (customers as % of the company; offers paid for; trial customers kept as %)');
  for (const way of WAYS.slice(1)) {
    const g = out.filter((r) => r.way === way), n = g.reduce((a, r) => a + r.n, 0) || 1;
    const sum = (k: 'direct' | 'spent' | 'trial') => g.reduce((a, r) => a + r[k], 0);
    console.log(way.padEnd(8), `customers ${(sum('direct') / n).toFixed(2)}%`, `| offers paid ${(sum('spent') / n).toFixed(2)}`, `| trial kept ${(sum('trial') / n).toFixed(2)}%`, `| trust ${(g.reduce((a, r) => a + r.trust, 0) / n).toFixed(1)}`);
  }
  console.log('\nthe same, by business: customers moved by one fortnight as % of the company, then the company’s name out of 100 (fortnights played)');
  console.log('business'.padEnd(10), WAYS.slice(1).map((w) => w.padStart(24)).join(''));
  for (const sector of sectors)
    console.log(sector.padEnd(10), WAYS.slice(1).map((way) => {
      const g = out.filter((r) => r.way === way && r.sector === sector), n = g.reduce((a, r) => a + r.n, 0);
      return (n ? `${(g.reduce((a, r) => a + r.direct, 0) / n).toFixed(2)}%  ${(g.reduce((a, r) => a + r.name, 0) / n).toFixed(1)} (${n})` : '-').padStart(24);
    }).join(''));
  console.log('\nwhat each way did, per fortnight played');
  for (const way of WAYS.slice(1)) {
    const g = out.filter((r) => r.way === way), n = g.reduce((a, r) => a + r.n, 0) || 1, did: Record<string, number> = {};
    for (const r of g) for (const [k, v] of Object.entries(r.did)) did[k] = (did[k] || 0) + v;
    console.log(way.padEnd(8), Object.entries(did).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / n)}%`).join(', '));
  }
}
