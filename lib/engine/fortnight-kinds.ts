/*
 * How a fortnight works differently in each kind of business. The words are in fortnight-trades.ts; this is the part
 * that changes what a founder should do.
 *
 * A payments company and a scooter maker can both have a problem with an unfound cause, but:
 *   - a software fix reaches every customer the day it ships; a hardware fix changes what leaves the plant from now
 *     on and does nothing for what is already on the road, so the field workaround matters more than the redesign
 *   - a kitchen or a roastery changes how it works in a week; an engineering team needs both
 *   - a merchant with an unanswered complaint switches to another app; someone who has already bought a pair of shoes
 *     cannot leave, but tells everyone
 *   - an offer brings a consumer brand a crowd that mostly does not come back; it brings a software company a few
 *     trials that mostly stay
 *   - one account is a tenth of a snack maker's sales and a third of a drone maker's, and asks for the team's time
 *     twice as often
 *   - a sales person lent to support can reset a password; they cannot service a scooter or answer for a doctor
 *
 * Untuned: these are relative sizes chosen to make the kinds differ in the right direction, not measured balance.
 * tests/fortnight-kinds.test.ts checks each direction, and that the plan that does best is not the same everywhere.
 */
import { archFor, type Arch } from './business.ts';

export type Kind = {
  /** how much of the cause's problems the full fix stops in the fortnight it is built (1: all of them), and the narrow one */
  fixNow: number;
  narrowNow: number;
  /** working days the team is booked for the full fix, and the day it is done (0: the last day of the fortnight) */
  fixDays: 5 | 10;
  fixTakes: number;
  /** an unanswered problem: the share of those customers who leave, and what it does to the company's name */
  leave: number;
  repute: number;
  /** an offer: how many it brings, how many stay (and when the queue is behind), the problems it brings, a rival's bite */
  bring: number;
  keep: number;
  keepBehind: number;
  flood: number;
  bite: number;
  /** a large account: how much it grows when it gets what it asked for, and shrinks when kept waiting */
  grows: number;
  miss: number;
  /** how much two borrowed sales people add to what support closes */
  lend: number;
  /**
   * months between one large account asking for the team's time and the next: often where large accounts are the
   * business (software, hardware), seldom where the company sells to the public (a brand, a kitchen)
   */
  asks: number;
};

export const KINDS: Record<Arch, Kind> = {
  // ships to everyone at once; customers are locked in and slow to leave; a few trials, most stay; accounts are large
  software: { fixNow: 1, narrowNow: 0.625, fixDays: 10, fixTakes: 7, leave: 0.05, repute: 0.02, bring: 0.4, keep: 0.6, keepBehind: 0.35, flood: 0.3, bite: 0.5, grows: 0.3, miss: 0.2, lend: 0.4, asks: 8 },
  // switching is one tap, so an unanswered complaint is a lost customer; cashback brings crowds who leave with the cashback
  fintech: { fixNow: 1, narrowNow: 0.625, fixDays: 10, fixTakes: 7, leave: 0.15, repute: 0.03, bring: 1.5, keep: 0.15, keepBehind: 0.05, flood: 0.5, bite: 1, grows: 0.15, miss: 0.1, lend: 0.4, asks: 10 },
  // an offer fills the same riders and hubs that are already stretched; anyone can be put on the phones
  marketplace: { fixNow: 1, narrowNow: 0.5, fixDays: 10, fixTakes: 7, leave: 0.12, repute: 0.03, bring: 1, keep: 0.3, keepBehind: 0.1, flood: 0.9, bite: 1, grows: 0.2, miss: 0.15, lend: 0.5, asks: 10 },
  // a new formula or last reaches new orders first; buyers cannot leave but they review; offers bring many and keep few
  brand: { fixNow: 0.3, narrowNow: 0.6, fixDays: 10, fixTakes: 0, leave: 0.03, repute: 0.3, bring: 1.5, keep: 0.2, keepBehind: 0.08, flood: 0.4, bite: 1.5, grows: 0.1, miss: 0.05, lend: 0.3, asks: 16 },
  // a kitchen, roastery or packing line changes how it works in a week, so the narrow fix is not worth having
  food: { fixNow: 1, narrowNow: 0, fixDays: 5, fixTakes: 4, leave: 0.1, repute: 0.08, bring: 1.2, keep: 0.25, keepBehind: 0.1, flood: 0.7, bite: 1.2, grows: 0.15, miss: 0.1, lend: 0.2, asks: 14 },
  // a redesign changes what leaves the plant, not what is in the field; one fleet or government order is a third of sales
  hardware: { fixNow: 0, narrowNow: 0.8, fixDays: 10, fixTakes: 0, leave: 0.02, repute: 0.5, bring: 0.3, keep: 0.6, keepBehind: 0.4, flood: 0.2, bite: 0.5, grows: 0.35, miss: 0.3, lend: 0.15, asks: 8 },
  // trust: patients leave and talk; nobody from sales can answer for a doctor
  health: { fixNow: 1, narrowNow: 0.5, fixDays: 10, fixTakes: 7, leave: 0.12, repute: 0.1, bring: 0.8, keep: 0.4, keepBehind: 0.15, flood: 0.5, bite: 0.8, grows: 0.2, miss: 0.15, lend: 0.1, asks: 12 },
  edu: { fixNow: 1, narrowNow: 0.6, fixDays: 10, fixTakes: 7, leave: 0.1, repute: 0.08, bring: 0.8, keep: 0.4, keepBehind: 0.15, flood: 0.4, bite: 0.8, grows: 0.2, miss: 0.15, lend: 0.2, asks: 12 },
  // few, large deals: a developer's project is a big share, and a wasted visit is told to the whole building
  property: { fixNow: 1, narrowNow: 0.7, fixDays: 10, fixTakes: 7, leave: 0.06, repute: 0.1, bring: 0.5, keep: 0.5, keepBehind: 0.25, flood: 0.3, bite: 0.6, grows: 0.3, miss: 0.25, lend: 0.3, asks: 10 },
};
export const kindOf = (sector: string): Kind => KINDS[archFor(sector)];
export const kindName = (sector: string): Arch => archFor(sector);
