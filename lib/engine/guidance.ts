/*
 * What a listed company promises, and what the market makes of it.
 *
 * Promising 3% every quarter used to be right for everyone: the price only looked at how far the promise was beaten, so
 * the lowest promise always paid most. Now a promise is itself news. A timid one costs the price the day it is made and
 * leaves little to be surprised by; a bold one lifts the price, pays more when kept, and hurts more when broken.
 * Which one is right depends on how fast the company is really growing.
 *
 * Pure rules: core.ts applies them.
 */
export const PROMISES = [0.03, 0.06, 0.1] as const;
/** on the day: hype points, and what the share price does */
export const DAY = [
  { hype: -2, px: -0.05 },
  { hype: 0, px: 0 },
  { hype: 4, px: 0.03 },
] as const;
const KEPT = [0.02, 0.05, 0.08], BROKEN = [-0.06, -0.07, -0.11], ROOM = [0.05, 0.13, 0.22];
const which = (promise: number) => (promise <= 0.045 ? 0 : promise <= 0.08 ? 1 : 2);
/** The share price's move on results day, as a fraction, before anything else is counted. */
export function resultsMove(growth: number, promise: number): number {
  const k = which(promise), gap = growth - promise;
  return gap >= 0 ? KEPT[k] + Math.min(ROOM[k], gap * 1.5) : BROKEN[k] + Math.max(-0.25, gap * 1.5);
}
/** Months between two buybacks: the exchange and the board want to see the last one land first. */
export const BUYBACK_EVERY = 6;
