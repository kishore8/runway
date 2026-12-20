/*
 * Nerve: what caution and failed bets cost.
 *
 * Two things were free in the game and are not free in a company.
 *
 * Passing on bets. A story card that offers a fair bet (even odds or better) is a chance somebody will take.
 * Pass on three in a row and a rival takes one; pass on three more and the most ambitious person on the team
 * leaves for somewhere that moves faster; three more and the board asks where the growth will come from, and
 * the investors' patience shortens. Taking any bet, won or lost, clears the count. Passing on long shots never counts.
 *
 * Losing bets. A lost bet already has its own price on the card. It costs more when the company had under six
 * months of cash to absorb it, and a second loss in a row costs the board's confidence.
 *
 * Pure rules: no game state, no random numbers. The caller keeps the three counters and applies the cost.
 */

export type Nerve = { pass: number; fail: number; hits: number };
export const fresh = (): Nerve => ({ pass: 0, fail: 0, hits: 0 });

export type Turn = {
  /** the card offered at least one bet at even odds or better */
  offered: boolean;
  /** the founder took a bet (any odds) */
  bet: boolean;
  won: boolean;
  /** months of cash left at the current burn; 99 when the company is not burning */
  months: number;
};
export type Fx = Record<string, number>;
export type Cost = {
  id: 'rival' | 'talent' | 'board' | 'thin' | 'run';
  fx: Fx;
  /** change in board confidence */
  board?: number;
  /** months taken off the investors' deadline */
  clock?: number;
  /** a later message (title and sender) when the cost arrives next month instead of on the result */
  title?: string; from?: string;
  text: string;
};

export const FAIR = 0.45, PASSES = 3, THIN_MONTHS = 6;
const ORDER = ['rival', 'talent', 'board'] as const;

export function turn(n0: Nerve | null | undefined, t: Turn, names: { rival?: string; /** false when nobody outside holds shares: there is no board to lose patience */ investors?: boolean } = {}): { nerve: Nerve; now: Cost | null; later: Cost | null } {
  const n: Nerve = { pass: n0?.pass || 0, fail: n0?.fail || 0, hits: n0?.hits || 0 };
  if (t.bet) {
    n.pass = 0;
    if (t.won) { n.fail = 0; return { nerve: n, now: null, later: null }; }
    n.fail++;
    if (n.fail >= 2) return { nerve: n, later: null, now: { id: 'run', fx: { hype: -3 }, board: -4, text: 'That is two bets in a row that went wrong, and the board is counting.' } };
    if (t.months < THIN_MONTHS) return { nerve: n, later: null, now: { id: 'thin', fx: { morale: -3, cashPct: -4 }, board: -2, text: `It cost more than it should have: with under ${THIN_MONTHS} months of cash there was nothing to absorb it, and cleaning up took money too.` } };
    return { nerve: n, now: null, later: null };
  }
  if (!t.offered) return { nerve: n, now: null, later: null };
  n.pass++;
  if (n.pass % PASSES) return { nerve: n, now: null, later: null };
  const order = names.investors === false ? ORDER.filter((x) => x !== 'board') : ORDER;
  const id = order[n.hits % order.length], rival = names.rival || 'A rival';
  n.hits++;
  const later: Cost = id === 'rival'
    ? { id, fx: { usersPct: -3, hype: -3 }, title: `${rival} took the bet you passed on`, from: 'Your sales team',
        text: `You have passed on ${n.pass} fair bets in a row. ${rival} made one of those moves instead, and some of your buyers have gone to look.` }
    : id === 'talent'
    ? { id, fx: { morale: -5, hype: -2 }, title: 'One of your best people has resigned', from: 'Your team',
        text: `You have passed on ${n.pass} fair bets in a row. One of your most ambitious managers has left for a company that moves faster, and the team noticed who went.` }
    : { id, fx: { hype: -2 }, board: -4, clock: 3, title: 'The board asks where the growth will come from', from: 'Your board',
        text: `You have passed on ${n.pass} fair bets in a row. The board has stopped expecting a breakout, and your investors now want their way out three months sooner.` };
  return { nerve: n, now: null, later };
}
