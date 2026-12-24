// The camera's arrival in a city. The first time a city opens in a session the camera does not just appear at its
// resting place: it starts a little further out, lower and swung round to one side, and glides in over a couple of
// seconds, the way a game opens a level. Plain numbers in and out (tests/arrive.test.ts); loop3D in game-ui.ts runs it.
//
// It never takes the camera away from the player: a touch, a zoom button, a tour or film mode ends it at once
// (game-ui.ts decides that), and with reduced motion it does not start.

export type Pose = { yaw: number; pitch: number; dist: number };

/** How long the glide lasts, in seconds. */
export const ARRIVE_SECONDS = 1.8;
const SWING = 0.5, // radians the camera starts round to the side
  DROP = 0.24, // how much lower the camera starts (pitch, in radians)
  LOWEST = 0.34, // never start below this pitch: under it the camera looks along the ground
  BACK = 0.45; // how much further out it starts, as a share of the resting distance

/** 0 to 1, slow at both ends. */
export const glideEase = (k: number) => {
  const x = Math.min(1, Math.max(0, k));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/**
 * Where the camera is `seconds` into its arrival, given where it will rest. At 0 it is at the starting place, and
 * from ARRIVE_SECONDS on it is exactly at rest.
 */
export function arrivePose(rest: Pose, seconds: number): Pose {
  const left = 1 - glideEase(seconds / ARRIVE_SECONDS);
  if (left <= 0) return { yaw: rest.yaw, pitch: rest.pitch, dist: rest.dist };
  return {
    yaw: rest.yaw - SWING * left,
    pitch: rest.pitch - Math.max(0, Math.min(DROP, rest.pitch - LOWEST)) * left,
    dist: rest.dist * (1 + BACK * left),
  };
}
