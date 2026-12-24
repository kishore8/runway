/*
 * A product people like gets talked about.
 *
 * pulse.ts says hype settles where the product can back it up, and that a decision moves it away from there for a few
 * months. That was true only from above. Hype under what the product had earned kept fading too, down to 15, and whatever a
 * decision took off below 15 never came back. So a hype cost on a card was a cost for the rest of the game. Measured on 30
 * careful companies from their fifth year on: hype averaged 27 with a product that had earned 56, it stood under 20 in 54% of
 * months, and "being known" was what mattered most in 18% of them.
 *
 * Now a name rests a little under what the product has earned. Below that, customers talk and it comes back, a tenth of
 * the way each month, so a hype cost is paid for most of a year and then it is over. Above that it fades as before, and
 * stops there instead of at 15. The last stretch, up to what the product has earned, still takes work: a studio, or the
 * answers on a card.
 *
 * Pure, no dice: core.ts passes the numbers in. A campus month is 120 seconds.
 */
import { hypeStep } from './pulse.ts';

/** How far under what the product has earned the name rests when nobody works on it. */
export const QUIET = 10;
/** The share of the way back it comes each month. */
export const BACK = 0.1;

/** Where the name rests on word of mouth alone. Never under the old floor of 15. */
export const talkedAbout = (earned: number) => Math.max(15, earned - QUIET);

/** Hype after dt seconds: pulse.ts above the resting level, word of mouth below it. */
export function hypeNext(now: number, earned: number, studios: number, dt: number): number {
  const next = hypeStep(now, earned, studios, dt),
    rest = talkedAbout(earned);
  if (now >= rest) return Math.max(rest, next);
  return Math.max(next, now + (rest - now) * (1 - Math.pow(1 - BACK, dt / 120)));
}
