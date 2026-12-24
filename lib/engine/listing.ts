/*
 * A smaller listing: the founder's own way out of the investors' clock.
 *
 * When the fund that backed the company has to return its money, the board pushes for a sale. Until now the
 * only answers were to sell, to buy the investors out, or to fight the vote. A company with a real profit record
 * has a fourth: list a quarter of itself on the exchange's board for smaller companies (NSE Emerge in India).
 * The investors can sell their shares in the market, the founder keeps the company, and the price is real:
 * a quarter of the company goes to the public, the bankers take their fee, and from then on every quarter is
 * reported in the open.
 *
 * It is a listing, not a win. It counts as one only once the company has reported four quarters and the share
 * price has held at or above the listing price.
 *
 * Pure rules: nothing here reads game state or random numbers.
 */

export const SME = {
  /** yearly revenue the exchange asks for, in rupees (₹10 crore) */
  minArr: 1e8,
  /** percent of the company sold to the public as new shares */
  float: 25,
  /** profitable months needed out of the last twelve, and out of the last three */
  minProfitable: 9,
  minRecent: 2,
  /** quarters reported, with the price at or above the listing price, before the listing counts as a win */
  provenQuarters: 4,
  feeRate: 0.03,
  minFee: 2_500_000,
} as const;

export type ListingRecord = { arr: number; mult: number; months: number; profitable: number; recent: number; /** the exchange's minimum yearly revenue in the home currency; ₹10 crore when left out */ minArr?: number; /** cash after debts: the listing is never priced below it */ floor?: number };
/** why a listing is not open: too small, too short a history, not enough profitable months, or a weak last quarter */
export type Shortfall = '' | 'small' | 'history' | 'record' | 'recent';
export type Offer = { ok: boolean; why: Shortfall; value: number; raise: number; fee: number };

export const fee = (raise: number) => Math.max(SME.minFee, Math.round(raise * SME.feeRate));

/** What the company is worth to the market at listing, what a quarter of it raises, and whether the exchange would take it. */
export function offer(r: ListingRecord): Offer {
  const value = Math.max(0, Math.round(r.floor || 0), Math.round(r.arr * r.mult)), raise = Math.round((value * SME.float) / 100);
  const why: Shortfall = r.arr < (r.minArr ?? SME.minArr) ? 'small' : r.months < 12 ? 'history' : r.profitable < SME.minProfitable ? 'record' : r.recent < SME.minRecent ? 'recent' : '';
  return { ok: !why, why, value, raise, fee: fee(raise) };
}

/** Listing-day move in percent, from a number in [0,1): small boards open anywhere from 8% under to 25% over. */
export const pop = (u: number) => Math.round(-8 + Math.max(0, Math.min(0.999, u)) * 33);

/** A smaller listing has proved itself: four quarters reported and the price at or above where it listed. */
export const proven = (quarters: number, price: number, listedAt: number) => quarters >= SME.provenQuarters && price >= listedAt;

/** What is still missing, in the founder's words. */
export const missing = (why: Shortfall, minArrText: string) =>
  why === 'small' ? `The exchange asks for ${minArrText} of yearly revenue.`
  : why === 'history' ? 'The exchange asks for a full year of accounts.'
  : why === 'record' ? `It asks for a profit in ${SME.minProfitable} of the last 12 months.`
  : why === 'recent' ? `It asks for a profit in ${SME.minRecent} of the last 3 months.` : '';
