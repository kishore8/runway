// Whole games played by three kinds of player, across every sector, to see how often each one wins.
//
//   random    taps without reading: the simulator's lazy founder (random picks on every card, never touches price or
//             marketing) and random legal taps on the fortnight
//   average   runs the company sensibly but does not read the situation in front of them: the careful founder's
//             building, hiring and pricing, a coin toss on half of the cards, and the same growth plan every fortnight
//   skilled   the simulator's careful founder, who reads the company before each gamble and hands over to a CEO when
//             the accounts show a company built to last, with the fortnight bot that reads the company
//
// These three are definitions made for this comparison, not measurements of real people. Every player uses only what
// the screen shows and the taps a player has. Nothing in the game forces a result.
//
// Run: npm run win-rates                 17 seeds x 20 sectors x 3 players = 1,020 games, on two processes
//      npm run win-rates -- 5            5 seeds, for a quick look (300 games)
//      npm run win-rates -- 17 150 1/2   one half of the games (what the two processes each run)
// Each game is one line of JSON in /tmp/win-rates/, so a run can be read again without playing it again:
//      npm run win-rates -- read
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import * as E from '../lib/engine/core.ts';
import { play, type Picker } from './sim.ts';
import { growthBot, randomBot, readerBot } from './fortnight-bots.ts';
import { user, type Use } from './uses.ts';

export const PLAYERS = ['random', 'average', 'skilled'] as const;
export type Player = (typeof PLAYERS)[number];
/** Where the owner wants each to land: wins in a hundred games. */
export const TARGET: Record<Player, [number, number]> = { random: [3, 5], average: [10, 15], skilled: [25, 35] };
const DIR = process.env.WIN_RATES_DIR || '/tmp/win-rates';
// WIN_RATES_ENERGY=0: one number for the founder's energy and the team's morale, as before 2 January 2027 (lib/engine/energy.ts, docs/energy-and-morale.md)
if (process.env.WIN_RATES_ENERGY === '0') (E as any).setEnergyOn(false);
function rnd(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** One whole game. */
export function game(seed: number, sector: string, who: Player, maxMi = 150) {
  const read = () => (E as any).fortnightInfo();
  const coin = rnd(seed * 53 + 11);
  // on half of the cards the average player does not weigh the options: any one that can be tapped
  const toss: Picker = (_cs, allowed) => (coin() < 0.5 ? allowed[Math.floor(coin() * allowed.length)] : -1);
  // the skilled player hands the company to a CEO when its own accounts say it is built to last: five years old, nine
  // profitable months of the last twelve including the last three, and a year's profit of at least 12% of revenue.
  // It reads the accounts, not the card: no label says whether a handover would win (tests/no-win-labels.test.ts)
  const builtToLast = (s: any) => { const r = (E as any).listingRecord(s?.fin?.months || []); return (s?.mi || 0) >= 60 && r.months === 12 && r.profitable >= 9 && r.recent === 3 && r.marginMet; };
  const takeWin: Picker = (cs, allowed, s) => (builtToLast(s) ? (allowed.find((j) => cs[j]?.retire) ?? -1) : -1);
  // WIN_RATES_USES=aim,pact,prio,heir: the average and the skilled player also use these (tests/uses.ts)
  const uses = (process.env.WIN_RATES_USES || '').split(',').filter(Boolean) as Use[];
  const extra = uses.length && who !== 'random' ? user(who, uses, rnd(seed * 97 + 3)) : null;
  const seen = { fortnights: 0, last: 0, at36: 0, at60: 0 };
  const r = play(seed, who === 'random' ? 'lazy' : 'diligent', sector, 'Hyderabad', 2026, 'in', undefined, {
    fortnight: who === 'random' ? randomBot(rnd(seed * 31 + 7), read) : who === 'average' ? growthBot(read) : readerBot(read),
    ...(who === 'average' ? { pick: toss } : who === 'skilled' ? { pick: takeWin } : {}),
    maxMi,
    onStep(state: any) {
      extra?.step(state);
      if ((state.mi || 0) === 36) seen.at36 = Math.round(state.users || 0);
      if ((state.mi || 0) === 60) seen.at60 = Math.round(state.users || 0);
      if (state.fn?.last && state.fn.n !== seen.last) { seen.last = state.fn.n; seen.fortnights++; }
    },
  } as any);
  const s: any = r.state;
  return {
    seed, sector, who, end: r.end as string, win: !!(E as any).endWin(s), months: r.gameMonths as number, campus: (r.ms.campus as number) || 0, errors: r.errors as number, log: r.log as string[],
    users: Math.round(s.users || 0), cash: Math.round(s.cash || 0), morale: Math.round(s.morale || 0), energy: s.en == null ? null : Math.round(s.en), hype: Math.round(s.hype || 0), ...seen, ...(extra ? { did: extra.did } : {}),
  };
}
export type Row = ReturnType<typeof game>;

/** Wins in a hundred, with the range the count is consistent with (Wilson, 95%). */
export function rate(wins: number, n: number) {
  if (!n) return { pct: 0, lo: 0, hi: 0 };
  const z = 1.96, p = wins / n, d = 1 + (z * z) / n, mid = (p + (z * z) / (2 * n)) / d, half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  const r1 = (x: number) => Math.round(x * 1000) / 10;
  return { pct: r1(p), lo: r1(Math.max(0, mid - half)), hi: r1(Math.min(1, mid + half)) };
}
export function summary(rows: Row[]) {
  const out: string[] = [];
  const sectors = [...new Set(rows.map((r) => r.sector))], avg = (l: number[]) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0);
  out.push(`games ${rows.length}: ${new Set(rows.map((r) => r.seed)).size} seeds x ${sectors.length} sectors x ${PLAYERS.length} players | refused taps ${rows.reduce((n, r) => n + r.errors, 0)}`);
  out.push('player    games  wins  win%   (95% range)   target   campus%  months  fortnights  customers-at-3y  endings');
  for (const who of PLAYERS) {
    const g = rows.filter((r) => r.who === who);
    if (!g.length) continue;
    const w = g.filter((r) => r.win).length, x = rate(w, g.length), t = TARGET[who];
    const ends = Object.entries(g.reduce((a: Record<string, number>, r) => ((a[r.end] = (a[r.end] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
    out.push([who.padEnd(8), String(g.length).padStart(6), String(w).padStart(5), (x.pct + '%').padStart(6), `(${x.lo}-${x.hi})`.padStart(13), `${t[0]}-${t[1]}%`.padStart(8), String(Math.round((100 * g.filter((r) => r.campus).length) / g.length)).padStart(8),
      String(avg(g.map((r) => r.months))).padStart(7), (g.reduce((n, r) => n + r.fortnights, 0) / g.length).toFixed(1).padStart(11), String(avg(g.filter((r) => r.at36).map((r) => r.at36))).padStart(16), ' ' + ends].join(' '));
  }
  out.push('', 'wins by sector (of the games each player had there)');
  out.push('sector     ' + PLAYERS.map((p) => p.padStart(10)).join(''));
  for (const sec of sectors) out.push(sec.padEnd(11) + PLAYERS.map((p) => { const g = rows.filter((r) => r.sector === sec && r.who === p); return `${g.filter((r) => r.win).length}/${g.length}`.padStart(10); }).join(''));
  const logs = [...new Set(rows.flatMap((r) => r.log))].slice(0, 8);
  if (logs.length) out.push('', 'refused: ' + logs.join(' | '));
  return out.join('\n');
}
export const readAll = (dir = DIR): Row[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jsonl')).flatMap((f) => readFileSync(`${dir}/${f}`, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))) : []);

if (process.argv[1] && process.argv[1].endsWith('win-rates.ts')) {
  const [a2, a3, a4] = process.argv.slice(2);
  if (a2 === 'read') console.log(summary(readAll()));
  else {
    const seeds = Number(a2 || 17), cap = Number(a3 || 150);
    const sectors = (E.SECTORS as any[]).map((s) => s.id);
    if (!a4) {
      // the whole run: two processes, each playing every other game
      rmSync(DIR, { recursive: true, force: true });
      mkdirSync(DIR, { recursive: true });
      const kids = [1, 2].map((k) => new Promise<void>((done) => spawn(process.execPath, [...process.execArgv, process.argv[1], String(seeds), String(cap), `${k}/2`], { stdio: 'inherit', env: process.env }).on('exit', () => done())));
      await Promise.all(kids);
      console.log(summary(readAll()));
    } else {
      const [k, of] = a4.split('/').map(Number), file = `${DIR}/part-${k}.jsonl`;
      mkdirSync(DIR, { recursive: true });
      writeFileSync(file, '');
      let i = 0;
      // WIN_RATES_ONLY=skilled plays one kind of player only
      const only = process.env.WIN_RATES_ONLY;
      for (let s = 0; s < seeds; s++) for (const sector of sectors) for (const who of PLAYERS) if ((!only || only === who) && i++ % of === k - 1) appendFileSync(file, JSON.stringify(game(5000 + s, sector, who, cap)) + '\n');
    }
  }
}
