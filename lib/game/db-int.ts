/**
 * A money amount as the database can keep it.
 *
 * The game itself has no ceiling: its numbers are floating point and stay finite far past anything a player can reach. The
 * ranking columns (worth, peak_arr, value) are Postgres bigint, and a number too big for one makes the whole save fail. So
 * what is written stops at the largest whole number JavaScript reads back exactly, about ₹9,007 lakh crore. The company's own
 * state is not touched: only its place in a ranking is capped there.
 */
export const dbInt = (n: unknown): number => {
  const v = Math.round(Number(n));
  return Number.isNaN(v) ? 0 : Math.max(-Number.MAX_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, v));
};
