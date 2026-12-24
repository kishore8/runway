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
