// Everything the play screen needs in one object, computed on the server from the full state.
// The client never sees hidden numbers; it gets the public state plus ready-made readings.
import type { GameState } from './state.ts';
import { publicView, month } from './api.ts';
import { forecast } from './forecast.ts';
import * as E from './econ.ts';
import { fundingOf } from './systems/funding.ts';
import { monthsInfo, paceOf, KINDS, SOONER, WINDOW_MS } from './systems/pace.ts';
import { rawOf, HABIT_WORDS } from './systems/events.ts';
import { ROUNDS, CLIMATES, IPO } from './data/rounds.ts';
import { ROLES, ROLE_IDS } from './data/roles.ts';
import { SECTORS } from './data/sectors.ts';
import { CAST } from './content/cast.ts';
import { MVP_QUALITY } from './systems/product.ts';
import * as B from '../brain/index.ts';

const HABIT_NAMES: Record<string, string> = { buffer: 'Cash cushion', gamble: 'Appetite for risk', promise: 'Keeping your word', market: 'Marketing nerve', automate: 'People or machines', reply: 'Customer replies', care: 'Looking after people', capex: 'Big spending', curious: 'Experimenting', craft: 'Attention to detail' };
const GOOD: Record<string, 'lo' | 'hi' | ''> = { buffer: 'hi', gamble: '', promise: 'hi', market: 'hi', automate: '', reply: 'hi', care: 'hi', capex: '', curious: 'hi', craft: '' };

export function view(s: GameState, now: number) {
  const f = fundingOf(s), m = monthsInfo(s, now), p = paceOf(s), win = Math.floor(now / WINDOW_MS);
  const read = B.readCompany(rawOf(s));
  const habits = Object.keys(HABIT_NAMES).filter((k) => (s.brain.hbN[k] || 0) >= 2).map((k) => {
    const v = s.brain.hb[k] ?? 0.5, side = v < 0.35 ? 'lo' : v > 0.68 ? 'hi' : '';
    return { k, name: HABIT_NAMES[k], v: Math.round(v * 100), side, says: side ? HABIT_WORDS[k][side === 'lo' ? 0 : 1] : '', tone: !side ? '' : !GOOD[k] ? 'mixed' : side === GOOD[k] ? 'good' : 'bad', moves: s.brain.hbN[k] };
  });
  const nextRound = ROUNDS[f.round];
  return {
    state: publicView(s),
    sector: SECTORS[s.sector],
    numbers: {
      revenue: E.revenue(s), costs: E.costs(s), net: E.net(s), runway: E.runway(s), growth: E.growth(s), price: E.price(s), gm: E.grossMargin(s),
      payroll: E.payroll(s), rent: E.rent(s), support: E.supportCover(s), load: E.load(s), headcount: E.headcount(s), arr: E.revenue(s) * 12,
    },
    product: { quality: Math.round(s.product.quality), mvp: MVP_QUALITY },
    roles: ROLE_IDS.map((r) => ({ ...ROLES[r], n: s.team.n[r] })),
    funding: {
      stake: f.stake, esop: f.esop, raised: f.raised, climate: CLIMATES[f.climate].name, raising: f.ask ? { round: ROUNDS[f.ask.round].name, waiting: f.ask.left.length } : null,
      offers: f.offers, acq: f.acq, next: nextRound ? { name: nextRound.name, arr: nextRound.arr, size: nextRound.size, floor: Math.round(nextRound.arr * 0.3) } : null,
      ipo: { arr: IPO.arr, profitMonths: IPO.profitMonths, run: f.profitRun },
    },
    months: m,
    activities: { left: KINDS.filter((k) => p.win !== win || !p.done.includes(k)), minutes: SOONER, nextWindow: (win + 1) * WINDOW_MS, cur: publicView(s).pace?.cur ?? null, last: p.last },
    brain: { pressures: read.pressures.slice(0, 3), strengths: read.strengths.slice(0, 3), habits },
    cast: CAST,
    forecast: s.launched && s.phase !== 'over' ? forecast(s, (c) => month(c, now).state) : null,
  };
}
export type View = ReturnType<typeof view>;
