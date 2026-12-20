/*
 * Which results stop the game, and which go to the feed.
 *
 * The choice is the interruption. Its result is usually not: the founder picked "Pay the vendor",
 * the vendor got paid. Stopping the game to have that acknowledged was 42% of all interruptions.
 *
 * A result still stops the game when the founder could not have known it from the card:
 *   - it was a bet, and this is how it landed;
 *   - it opens a next step (a term sheet to review, a city to visit);
 *   - it brought a loan or a bridge note;
 *   - it hit harder than the card said: a tenth of the cash beyond its price, a big drop in morale it did not show,
 *     equity it did not mention;
 *   - the clock ran out and the game chose for them;
 *   - it is the first result of a run, so a new player sees once what a result looks like.
 * Everything else lands in the feed, with the same words and numbers, one tap from the full screen.
 *
 * Pure: no game state, no random numbers.
 */
export type Outcome = {
  bet: boolean;
  /** a next step hangs off the result */
  next: boolean;
  /** money on the side: a loan or a bridge note */
  side: boolean;
  timedOut?: boolean;
  /** results the founder has already seen in this run */
  seen: number;
  /** cash lost beyond the price on the card (0 or negative), and the cash on hand before it */
  cash: number; cashBefore: number;
  /** morale lost beyond what the card showed (0 or negative) */
  morale: number;
  /** percent of the company given up that the card did not show */
  own?: number;
};
export const TEACH = 1, HARD_CASH = 0.1, HARD_MORALE = -8;

export function interrupts(o: Outcome): boolean {
  if (o.bet || o.next || o.side || o.timedOut) return true;
  if (o.seen < TEACH) return true;
  if ((o.own || 0) < 0) return true;
  if (o.morale <= HARD_MORALE) return true;
  if (o.cash < 0 && o.cashBefore > 0 && -o.cash >= o.cashBefore * HARD_CASH) return true;
  return false;
}

/** One line for the feed: what the founder chose, then what happened. */
export const line = (title: string, text: string, why = '') => `${title}: ${[why, text].filter(Boolean).join(' ')}`.trim();
