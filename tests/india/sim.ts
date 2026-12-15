/*
 * Balance report for Runway (India): bot games in every sector and style.
 *   node --experimental-strip-types --no-warnings tests/india/sim.ts [games per sector and style] [weeks]
 */
import { botGame, type Style } from './bot.ts';
import { SECTOR_IDS } from '../../lib/india/data/sectors.ts';

const N = Number(process.argv[2] || 3), WEEKS = Number(process.argv[3] || 260);
const rows: string[] = [];
const by: Record<Style, { ends: Record<string, number>; alive: number; cust: number[]; cash: number[]; launch: number[] }> = {} as any;
for (const style of ['careful', 'lazy', 'reckless'] as Style[]) {
  by[style] = { ends: {}, alive: 0, cust: [], cash: [], launch: [] };
  for (const sec of SECTOR_IDS) for (let i = 0; i < N; i++) {
    const r = botGame(1000 + i * 17 + sec.length, style, sec, 'quit', WEEKS);
    const s = r.state, b = by[style];
    if (s.ended) b.ends[s.ended.kind] = (b.ends[s.ended.kind] || 0) + 1; else b.alive++;
    b.cust.push(Math.round(s.customers)); b.cash.push(Math.round(s.cash));
    const lw = s.log.find((l) => /open for business/.test(l.text))?.week; if (lw != null) b.launch.push(lw);
    const last = s.books[s.books.length - 1];
    rows.push(`${style.padEnd(8)} ${sec.padEnd(7)} wk ${String(r.weeks).padStart(3)} ${s.ended ? s.ended.kind.padEnd(8) : 'alive   '} cust ${String(Math.round(s.customers)).padStart(7)} peak ${String(r.peakCustomers).padStart(7)} cash ₹${(s.cash / 1e5).toFixed(1).padStart(8)}L team ${String(s.team.length).padStart(3)} rev/mo ₹${((last?.revenue || 0) / 1e5).toFixed(1).padStart(7)}L net ₹${((last?.net || 0) / 1e5).toFixed(1).padStart(7)}L profitable ${r.profitableMonths}/${s.books.length}${r.errors.length ? ' ERR ' + r.errors.slice(0, 2).join(' | ') : ''}`);
  }
}
console.log(rows.join('\n'));
const med = (a: number[]) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
for (const [k, b] of Object.entries(by)) console.log(`${k}: alive ${b.alive}, ended ${JSON.stringify(b.ends)}, median customers ${med(b.cust)}, median cash ₹${(med(b.cash) / 1e5).toFixed(1)}L, median launch week ${med(b.launch)}`);
