/*
 * Buying a rival: the purchase closes on a day, the customers come over across months, and how many stay depends on
 * the company they arrive at.
 *
 * Before this, buying a rival added its customers the moment the board said yes. A founder with no support team, a
 * failing service or no room got exactly what a well-run one got. Now:
 *   - some of the rival's customers already buy from you, so they are not new. How many depends on the kind of
 *     business: people keep two delivery apps and one accounting tool
 *   - the rest move over in equal parts across six months
 *   - of each month's part, the share that stays is the weaker of two things: how much of your customers' questions
 *     your support answers, and how well the service is holding. A customer moved to a company that cannot answer
 *     them or serve them leaves, and does not come back
 *   - nobody can stay where there is no room for them
 *
 * No dice anywhere: the same company in the same month keeps the same customers. Nothing here is a bonus for a
 * choice; it is the company's own numbers on the day, which the founder can see and change before buying.
 *
 * Untuned: the shares are first values. tests/merger.test.ts checks the directions.
 */
import { archFor, type Arch } from './business.ts';

export const MERGE = {
  /** months the rival's customers take to move over */
  months: 6,
  /** even a badly run move keeps this share: some customers have nowhere else to go */
  floor: 0.2,
};

/** Share of a rival's customers who already buy from you too, by kind of business. */
export const SHARED: Record<Arch, number> = {
  software: 0.1,
  fintech: 0.2,
  marketplace: 0.4,
  brand: 0.3,
  food: 0.4,
  hardware: 0.1,
  health: 0.15,
  edu: 0.15,
  property: 0.1,
};

export type Move = {
  /** the company bought */
  n: string;
  /** the month it was bought */
  at: number;
  /** customers who are new to you, all told */
  pool: number;
  /** share of the rival's customers who were already yours */
  shared: number;
  /** months done */
  done: number;
  came: number;
  stayed: number;
  /** what held the last month back, for the screen */
  limit?: Limit | null;
};
export type Limit = 'support' | 'service' | 'room';

/** What a purchase brings, before anyone has moved. `theirs` is the rival's customers, counted the old way. */
export function plan(n: string, theirs: number, sector: string, mi: number): Move {
  const shared = SHARED[archFor(sector)] ?? 0.2;
  return { n, at: mi, pool: Math.max(0, Math.round(theirs * (1 - shared))), shared, done: 0, came: 0, stayed: 0 };
}

export type Company = {
  /** share of customers' questions support answers, 0 to 1 */
  support: number;
  /** how well the service holds, 0 to 1 */
  service: number;
  /** customers the company still has room for */
  room: number;
};

/** One month of the move. Returns how many came, how many stayed, and what held it back (null: nothing did). */
export function month(m: Move, c: Company): { come: number; stay: number; limit: Limit | null } {
  const left = MERGE.months - m.done;
  if (left <= 0) return { come: 0, stay: 0, limit: null };
  const come = left === 1 ? m.pool - m.came : Math.round(m.pool / MERGE.months);
  const support = Math.max(0, Math.min(1, c.support)),
    service = Math.max(0, Math.min(1, c.service));
  const rate = Math.max(MERGE.floor, Math.min(support, service));
  const wanted = Math.round(come * rate),
    stay = Math.max(0, Math.min(wanted, Math.floor(c.room)));
  const limit: Limit | null = stay < wanted ? 'room' : rate >= 0.95 ? null : support <= service ? 'support' : 'service';
  return { come, stay, limit };
}

/** The same, applied: the move after this month. */
export function after(m: Move, r: { come: number; stay: number; limit: Limit | null }): Move {
  return { ...m, done: m.done + 1, came: m.came + r.come, stayed: m.stayed + r.stay, limit: r.limit };
}
export const over = (m: Move) => m.done >= MERGE.months;
