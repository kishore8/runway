// Balance at scale. Diagnostic only: one play style, many seeds, a summary line and then one line per run.
//
//   node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/balance-scale.ts <diligent|risky|lazy> [games=60] [first seed=7000]
//   NERVE=0 ...   the same games with the costs of caution and lost bets switched off
//
// Twelve games a style is not enough: on 20 December 2026 twelve games showed the risk-taker winning 2 of 12 and
// sixty showed 21 of 60, the same with the nerve rules on and off. Read win rates from sixty or more, on the same
// seeds before and after a change. About seven seconds a game; a style of sixty takes seven to nine minutes.
import { play } from './sim.ts';
import * as Engine from '../lib/engine/core.ts';
const E: any = Engine;
const style = process.argv[2] || 'risky', N = Number(process.argv[3] || 60), BASE = Number(process.argv[4] || 7000);
if (process.env.NERVE === '0' && E.setNerve) E.setNerve(false);
const SECT = E.SECTORS.filter((s: any) => !s.hidden).map((s: any) => s.id), C6 = E.CITIES.slice(0, 6);
const rows: any[] = [];
for (let n = 0; n < N; n++) {
  const r = play(BASE + n, style as any, SECT[n % SECT.length], C6[n % 6], 2026);
  const s = r.state, win = !!E.endWin(s);
  rows.push({ n, end: r.end, win, mi: s.mi || 0, payout: Math.round((s.payout || 0) / 1e7), sold: Math.round((s.sold || 0) / 1e7), own: s.own, goal: s.goal, listed: !!s.listed, sme: !!s.sme, bc: s.boardConf || 0, nerve: s.stats?.nerve || 0, hits: s.nv?.hits || 0, bets: s.style?.risk || 0, safe: s.style?.safe || 0, peak: Math.round((s.peak || 0) * 12 / 1e7), err: (r.errors || []).length });
}
const ends: any = {}; for (const r of rows) ends[r.end] = (ends[r.end] || 0) + 1;
const w = rows.filter((r) => r.win), med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
console.log(JSON.stringify({ style, N, tag: process.env.TAG || '', wins: w.length, winRate: +(w.length / N).toFixed(3), ends, medMonths: med(rows.map((r) => r.mi)), acqPaid: rows.filter((r) => r.end === 'acq' && r.win).length, acqUnpaid: rows.filter((r) => r.end === 'acq' && !r.win).length, medPayoutWin: med(rows.filter((r) => r.end === 'acq' && r.win).map((r) => r.payout)), medOwnAcq: med(rows.filter((r) => r.end === 'acq').map((r) => r.own)), brokeBefore36: rows.filter((r) => r.end === 'broke' && r.mi < 36).length, nerveAvg: +(rows.reduce((a, r) => a + r.nerve, 0) / N).toFixed(2), hitsAvg: +(rows.reduce((a, r) => a + r.hits, 0) / N).toFixed(2), betsAvg: +(rows.reduce((a, r) => a + r.bets, 0) / N).toFixed(1), medPeakArrCr: med(rows.map((r) => r.peak)), errors: rows.reduce((a, r) => a + r.err, 0) }));
for (const r of rows) console.log(JSON.stringify(r));
