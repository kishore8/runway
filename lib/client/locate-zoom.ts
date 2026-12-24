/*
 * "Show in city" from the Buildings list.
 *
 * The camera used to slide to the building and stay at whole-campus height, where one building among thirty is a few
 * pixels on a phone. It now also comes down to about two fifths of that height, close enough to see which one is meant.
 * A camera already closer than that is left alone: the player chose that height.
 */
export const LOCATE_ZOOM = 0.42;
/** now = the camera's distance at the moment, whole = the distance that shows the whole campus. */
export function locateDist(now: number, whole: number): number {
  if (!(whole > 0)) return now;
  const near = whole * LOCATE_ZOOM;
  return now > 0 ? Math.min(now, near) : near;
}

/*
 * Holding it. Closing the list and showing the toast both change what part of the screen the city has to itself, and
 * the game answers any such change by going back to whole-campus height. In a real browser that undid the move a moment
 * after it began. So the close-up is remembered for a few seconds, and a layout change inside that time keeps it.
 */
export const HOLD_MS = 6000;
export type Near = { d: number; until: number } | null | undefined;
/** The distance a layout change should ask for: the whole campus, unless a close-up was asked for a moment ago. */
export function heldDist(whole: number, near: Near, now: number): number {
  return near && now < near.until && near.d > 0 ? Math.min(whole, near.d) : whole;
}
