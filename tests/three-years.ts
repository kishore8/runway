// Does dealing with the company's problem beat ignoring it over three years?
//
// The same companies (same seed, same sector, the simulator's careful founder running everything else) played three
// ways through the fortnight: left alone, a fixed growth plan, and reading the company (tests/fortnight-bots.ts).
// Whole games differ a great deal from seed to seed, so each company is compared with itself: for every seed, the
// customers it has at month 36 one way against the other.
//
// Run: npm run three-years             20 seeds x 9 kinds of business x 3 ways = 540 games to month 38
//      npm run three-years -- 6        6 seeds, for a quick look
// It reports. Nothing in the game forces a result.
import { game, WAYS } from './fortnight-ways.ts';

const KINDS = ['saas', 'upi', 'qcom', 'skincare', 'coffee', 'ev', 'health', 'edtech', 'prop'];
const WAY = ['alone', 'growth', 'reader'] as const;
export type Pair = { sector: string; seed: number; at: Record<(typeof WAY)[number], number>; hype: Record<(typeof WAY)[number], number>; asked: number; weight: Record<(typeof WAY)[number], number> };

export function compare(seeds: number, from = 7000): Pair[] {
  const out: Pair[] = [];
  for (const sector of KINDS) for (let s = 0; s < seeds; s++) {
    const r = Object.fromEntries(WAY.map((w) => [w, game(from + s, sector, w, 38)])) as Record<(typeof WAY)[number], ReturnType<typeof game>>;
    out.push({ sector, seed: from + s, at: { alone: r.alone.at36, growth: r.growth.at36, reader: r.reader.at36 }, hype: { alone: r.alone.hype36, growth: r.growth.hype36, reader: r.reader.hype36 }, asked: r.reader.asked, weight: { alone: r.alone.weight, growth: r.growth.weight, reader: r.reader.weight } });
  }
  return out;
}
const median = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
export function report(rows: Pair[]): string {
  const out: string[] = [], k = (n: number) => Math.round(n / 1000) + 'k';
  const line = (name: string, g: Pair[]) => {
    const live = g.filter((r) => r.at.alone > 0 && r.at.reader > 0 && r.at.growth > 0);
    // each company against itself: how much larger it is at three years for having been read, as a ratio
    const vsAlone = live.map((r) => r.at.reader / r.at.alone), vsGrowth = live.map((r) => r.at.reader / r.at.growth);
    return [name.padEnd(9), String(live.length).padStart(3), k(mean(live.map((r) => r.at.alone))).padStart(7), k(mean(live.map((r) => r.at.growth))).padStart(7), k(mean(live.map((r) => r.at.reader))).padStart(7),
      (live.filter((r) => r.at.reader > r.at.alone).length + '/' + live.length).padStart(12), ('x' + median(vsAlone).toFixed(2)).padStart(8), (live.filter((r) => r.at.reader > r.at.growth).length + '/' + live.length).padStart(13), ('x' + median(vsGrowth).toFixed(2)).padStart(8),
      (mean(live.map((r) => r.hype.reader - r.hype.alone)).toFixed(1)).padStart(8), mean(live.map((r) => r.weight.alone)).toFixed(2).padStart(8), mean(live.map((r) => r.weight.reader)).toFixed(2).padStart(8)].join(' ');
  };
  out.push(`companies ${rows.length}: each played three ways to month 38; customers at month 36`);
  out.push('business    n   alone  growth  reader  read>alone   median  read>growth   median  name+/-  weight:alone  reader');
  out.push(line('all', rows));
  for (const s of KINDS) out.push(line(s, rows.filter((r) => r.sector === s)));
  return out.join('\n');
}
if (process.argv[1] && process.argv[1].endsWith('three-years.ts')) console.log(report(compare(Number(process.argv[2] || 20))), WAYS.length ? '' : '');
