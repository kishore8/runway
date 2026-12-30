/*
 * What a fortnight leaves behind that the company then lives with every month.
 *
 * A fortnight used to be worth only what happened inside it. So a founder who read the company well ended three years
 * no better off than one who never opened the page (docs: pull request "Balance the nine kinds of business"). Now the
 * problem itself has a weight. Each fortnight that ends with it still there makes it heavier, a pilot takes most of
 * the weight off, and fixing it takes all of it off. The weight is not a penalty added on top of the game: it goes
 * through the game's own figures, the way the kind of business says it should (fortnight-kinds.ts):
 *   - customers leave a little faster every month (churn), most where leaving is one tap and least where the thing
 *     is already bought
 *   - what people say about the company slips every month (hype), most where customers cannot leave and so talk
 *   - a rival whose offer landed while the company was behind is a little stronger for good
 *
 * Nothing here pays anybody for playing well. A company that deals with its problem carries no weight, keeps its
 * customers at the rate the rest of the game gives it, and compounds from there. A company that does not falls behind
 * it by a little more each month.
 *
 * Pure: figures in, figures out. lib/engine/systems/fortnight.ts applies them. Tests: tests/fortnight-lasting.test.ts.
 */
import { kindOf } from './fortnight-kinds.ts';

/** What is carried between fortnights (S.fn.before). */
export type Left = { seen?: number; built?: string[]; open?: number };

export const LASTING = {
  /** each fortnight that ended with the problem unfixed adds this much to its weight, up to the cap */
  perLeft: 0.05,
  cap: 0.3,
  /** what is left of the weight once the narrow fix is running in the pilot */
  piloted: 0.4,
  /** complaints still open at the end of the last fortnight, per customer: a queue nobody answers weighs too */
  backlog: 0.3,
  backlogCap: 0.15,
  /** how the weight is felt: in customers where they can leave (a kind's `leave`, against this), in name where they talk */
  leaveAt: 0.1,
  leaveMin: 0.2,
  leaveMax: 1.5,
  namePerMonth: 10,
  /** a rival's strength (0 to 1) after a fortnight in which its offer ran */
  rivalTook: 0.03,
  rivalFoundYouBehind: 0.02,
  rivalWonNothing: -0.02,
  behindAt: 0.5,
};

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** How heavy the unsolved problem is: 0 for a company that has dealt with it, up to 0.45 for one that never has. */
export function weight(b: Left | undefined, customers: number): number {
  if (!b) return 0;
  const built = b.built || [];
  if (built.includes('fix')) return 0;
  const left = Math.min(LASTING.cap, (b.seen || 0) * LASTING.perLeft) * (built.includes('pilot') ? LASTING.piloted : 1);
  // the queue only weighs while the problem that fills it is still there, and only once it has been left at least once
  const queue = (b.seen || 0) > 0 ? Math.min(LASTING.backlogCap, ((b.open || 0) / Math.max(1, customers)) * LASTING.backlog) : 0;
  return Math.round((left + queue) * 1000) / 1000;
}

/** Share by which monthly churn is higher: 1 means no different. */
export function churnFactor(sector: string, b: Left | undefined, customers: number): number {
  const w = weight(b, customers);
  if (!w) return 1;
  return 1 + w * clamp(kindOf(sector).leave / LASTING.leaveAt, LASTING.leaveMin, LASTING.leaveMax);
}

/** Points of the company's name (out of 100) lost each month. */
export function nameLoss(sector: string, b: Left | undefined, customers: number): number {
  return Math.round(weight(b, customers) * kindOf(sector).repute * LASTING.namePerMonth * 100) / 100;
}

/** How a rival's strength moves after a fortnight in which it ran an offer. */
export function rivalShift(f: { ran: boolean; took: number; open: number; customers: number }): number {
  if (!f.ran) return 0;
  if (f.took > 0) return LASTING.rivalTook;
  return f.open / Math.max(1, f.customers) >= LASTING.behindAt ? LASTING.rivalFoundYouBehind : LASTING.rivalWonNothing;
}
