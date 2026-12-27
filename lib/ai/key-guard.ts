/*
 * What the game does when the AI key is refused.
 *
 * On 26 and 27 December 2026 the live key was refused (401 invalid x-api-key) for hours. The game only asked whether a key was
 * set, so it kept offering typed moves that could not work, and every one ended in "try again". Now a refused key counts
 * as no key for ten minutes: typed moves are not offered, story cards come from the game's own, and then it looks again.
 *
 * A slow or busy AI is not a refused key and changes nothing here. Pure except for the one time it remembers, which each
 * server keeps for itself.
 */
export const PAUSE_MS = 10 * 60_000;
let refusedAt = -Infinity;
/** 401 and 403 are about the key or the account; nothing the player does can help. */
export const refused = (e: any) => e?.status === 401 || e?.status === 403;
/** Tell the guard about a failed call. True when the key was refused. */
export function noteFailure(e: any, now = Date.now()): boolean {
  if (!refused(e)) return false;
  refusedAt = now;
  return true;
}
/** Tell it about a call that worked: a corrected key is used at once. */
export const noteSuccess = () => void (refusedAt = -Infinity);
export const keyWorks = (now = Date.now()) => now - refusedAt >= PAUSE_MS;
