// How close the desktop camera sits on a campus. A young campus is a few buildings in the middle of a lot of land,
// and framing all of the land made them small. So the camera starts on what is built, with most of a plot of room
// around it to build on, and only goes as wide as the whole of the land once the buildings fill it.
// Plain numbers in and out (tests/desk-frame.test.ts); game-ui.ts (viewD, homeView) uses it.

/** The block the buildings stand on: its middle, its width and depth on the ground, and its height. */
export type Built = { x: number; z: number; w: number; d: number; h: number };

/**
 * @param built  the block the buildings stand on
 * @param wide   the distance that shows all of the land (the old framing); the camera never sits further than this
 * @param aspect width of the clear part of the picture over its height
 * @param plot   the size of one plot
 * @returns dist: how far the camera sits. k: 1 while the close framing is well inside the wide one, falling to 0
 *          as the two meet; the camera's target slides from the middle of the buildings to the middle of the land by it.
 */
export function deskFrame(built: Built, wide: number, aspect: number, plot: number) {
  const span = Math.max(built.w, built.d) + 1.6 * plot,
    near = Math.max(18, span * Math.max(2.05, 2.3 / aspect) + built.h * 1.1);
  return { dist: Math.min(wide, near), k: Math.min(1, Math.max(0, (wide - near) / (wide * 0.2))) };
}
