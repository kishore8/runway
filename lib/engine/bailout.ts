/*
 * One rescue per round.
 *
 * Existing investors used to wire a bridge every quarter, for 4% each time, however the company was doing. A company could
 * lose money for years and never run out: nothing was at stake. Now they rescue it once between two funding rounds, and the
 * price follows what the company is worth. After that the money has to come from somewhere else, or the costs have to go.
 *
 * Pure: no state, no dice.
 */
type Co = { goal?: number; bailAt?: number };
/** Will existing investors still wire a bridge? A new round, or a funding stage passed without one, opens the door again. */
export const open = (s: Co) => (s.goal || 0) >= 1 && s.bailAt !== s.goal;
/** What share they take for it, in percent: the money against eight times a year's sales. Never under 4, never over 25. */
export function share(amt: number, arr: number): number {
  const worth = Math.max(arr * 8, amt);
  return Math.max(4, Math.min(25, Math.round((amt / (worth + amt)) * 100)));
}
export const NO = 'Your investors said no: they have already rescued you once since your last round.';
