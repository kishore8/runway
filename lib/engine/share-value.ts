/*
 * What a listed company is worth when nobody is excited about it.
 *
 * The share price moves with results and mood. On its own that let a company with more cash in the bank than its
 * whole market value stay there for years, which no real market allows: someone buys the shares for the cash.
 * Every quarter, buyers close part of the gap between the price and what the company owns and earns. It only ever
 * lifts a price that has fallen too far, and slowly, so missing your promises still hurts.
 *
 * Pure rules: core.ts passes the numbers and applies the result.
 */
/** Years of profit a cautious buyer pays for. Real markets usually pay far more; this is a floor, not a fair price. */
export const PROFIT_YEARS = 4;
/** How much of the gap closes each quarter, and the most it can lift the price in one. */
export const CLOSE = 0.25,
  MOST = 0.12;

export type Books = { cash: number; owed: number; profit12: number };

/** Cash after debts, plus a few years of the last twelve months' profit. Losses add nothing. */
export function backing(b: Books): number {
  return Math.max(0, Math.round((b.cash || 0) - (b.owed || 0) + PROFIT_YEARS * Math.max(0, b.profit12 || 0)));
}

/** Operating profit over the last twelve closed months, or none until there is a full year to judge. */
export function profitOf(months: { net?: number; oneoff?: number }[] | null | undefined): number {
  const l = (months || []).slice(-12);
  return l.length < 12 ? 0 : l.reduce((a, x) => a + (x.net || 0) - (x.oneoff || 0), 0);
}

/** The lift value buyers give the price this quarter, as a share of it: 0 when the price already covers the backing. */
export function lift(marketValue: number, b: Books): number {
  const w = backing(b);
  if (!(marketValue > 0) || w <= marketValue) return 0;
  return Math.min(MOST, Math.round((w / marketValue - 1) * CLOSE * 1000) / 1000);
}
