/*
 * How the camera looks at a milestone. Every one of them had the same small push towards headquarters. Each kind now has
 * a shot of its own: where it looks, how long, closer or further, and a little round the building. It always ends where
 * it began, so a founder never loses their place. Numbers only; lib/client/game-ui.ts moves the camera, and only when
 * nobody is moving it and motion is not turned off. tests/milestone-shot.test.ts
 */
export type Shot = {
  /** what it looks at: a kind of building, the first that stands */ at: string[];
  secs: number;
  /** closer (above 0) or further back, as a share of the distance */ near: number;
  /** how far round, in radians */ round: number;
  /** up (above 0) or down */ tilt: number;
};
const HQ = ['hq'];
const SHOTS: Record<string, Shot> = {
  round: { at: HQ, secs: 3.2, near: 0.28, round: 0.18, tilt: -0.06 },
  floors: { at: HQ, secs: 4.4, near: 0.34, round: 0.5, tilt: -0.2 },
  join: { at: ['sales', 'hq'], secs: 3.6, near: -0.22, round: 0.3, tilt: 0.1 },
  handover: { at: HQ, secs: 4.6, near: 0.4, round: -0.24, tilt: -0.14 },
  team: { at: ['cafe', 'acad', 'hq'], secs: 3.6, near: 0.36, round: 0.26, tilt: -0.08 },
  away: { at: HQ, secs: 4, near: -0.3, round: 0.36, tilt: 0.06 },
  long: { at: HQ, secs: 5, near: -0.34, round: 0.7, tilt: 0.04 },
  left: { at: ['lab', 'hq'], secs: 4.6, near: -0.18, round: 0, tilt: 0 },
  plain: { at: HQ, secs: 2.5, near: 0.19, round: 0, tilt: 0 },
};
const WHICH: Record<string, keyof typeof SHOTS> = {
  round: 'round',
  listed: 'round',
  exit: 'round',
  spin: 'round',
  arr: 'round',
  hq: 'floors',
  tower: 'floors',
  main: 'floors',
  acq: 'join',
  merge: 'join',
  rebrand: 'join',
  priv: 'join',
  pact: 'join',
  succ: 'handover',
  team: 'team',
  abroad: 'away',
  global: 'away',
  venture: 'away',
  aim: 'long',
  unicorn: 'long',
  turf: 'long',
  left: 'left',
};
export const shotOf = (kind: string): Shot => SHOTS[WHICH[kind] || 'plain'];
/** Where the camera is when `left` seconds of the shot remain: nothing at either end, the whole of it in the middle. */
export function pose(s: Shot, left: number): { near: number; round: number; tilt: number } {
  const p = Math.max(0, Math.min(1, left / s.secs)),
    k = Math.sin(Math.PI * p) ** 2;
  return { near: s.near * k, round: s.round * k, tilt: s.tilt * k };
}
