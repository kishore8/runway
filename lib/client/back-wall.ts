// The back of a building. Every company building was drawn from the front: sign, windows and doors on the side that
// faces the camera at rest, and a blank wall behind. Turn the camera, or watch the camera glide in, and a row of
// plain boxes looks back at you. This lays out a modest back wall for any building whose body is a plain box:
// a service door, one or two small windows and a drainpipe. Plain numbers in and out (tests/back-wall.test.ts);
// mkBld in game-ui.ts finds the body, asks for the plan and draws it.

/** The body of a building: where its back wall is (z), where the wall starts and ends, and how big it is. */
export type Body = { x: number; z: number; y0: number; w: number; h: number; d: number };
export type Part = {
  kind: 'door' | 'window' | 'pipe';
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  lit?: boolean;
};

/** Walls smaller than this are stalls and kiosks with no room for a door and a window: left alone. */
export const MIN_BODY = { w: 1.1, h: 0.5, d: 0.8 };
const THICK = 0.03;

/**
 * The parts to draw on the back wall, or null when the body is too small for any. `seed` is any whole number that
 * stays the same for the building (its plot), so the same building always gets the same back.
 * Positions are the middle of each part; every part lies flat against the wall at `body.z`.
 */
export function backWall(body: Body, seed: number): Part[] | null {
  if (!(body.w >= MIN_BODY.w && body.h >= MIN_BODY.h && body.d >= MIN_BODY.d)) return null;
  const s = Math.abs(Math.floor(seed)) || 0,
    side = s % 2 ? 1 : -1, // which end the door and the pipe are at
    z = body.z - THICK / 2 + 0.003,
    top = body.y0 + body.h;
  const parts: Part[] = [];
  const doorH = Math.min(0.42, body.h - 0.12),
    doorW = 0.26,
    doorX = body.x + side * body.w * 0.27;
  parts.push({ kind: 'door', x: doorX, y: body.y0 + doorH / 2, z, w: doorW, h: doorH });
  parts.push({ kind: 'pipe', x: body.x + side * (body.w / 2 - 0.07), y: body.y0 + body.h / 2, z, w: 0.04, h: body.h });
  /* windows take the other end of the wall, so they never sit on top of the door, however low the building is */
  const count = body.w >= 1.5 ? 2 : 1,
    winW = 0.28,
    winH = Math.min(0.2, body.h - 0.3),
    winY = Math.min(top - 0.09 - winH / 2, body.y0 + Math.max(0.36, body.h * 0.62));
  for (let k = 0; k < count; k++)
    parts.push({
      kind: 'window',
      x: body.x - side * (body.w * 0.08 + k * 0.36),
      y: winY,
      z,
      w: winW,
      h: winH,
      lit: (s >> (k + 1)) % 2 === 0,
    });
  return parts;
}
