/* People go to where they work.

   On the campus an engineer walks to the lab, a sales rep to the sales office, operations to the company's works, and
   stands there a while facing it; then takes a short stroll and comes back. With nowhere of their own built yet, they
   work from headquarters. (They used to wander the streets at random, whatever their job.)

   Nothing here draws anything or knows about the 3D scene: it answers "which building?" and "which way next?", and
   lib/client/game-ui.ts moves the figures. That keeps it testable (tests/workplace.test.ts). */

/* Where each role works: the first of these that stands in the city being looked at, else headquarters. 'works' is the
   company's works (lib/engine/works.ts), whatever that is called in its industry. */
export const WORKPLACE: Record<string, string[]> = {
  eng: ['lab', 'farm'],
  des: ['lab', 'studio'],
  pm: ['lab'],
  rep: ['sales'],
  mkt: ['mkt', 'studio'],
  sup: ['hub'],
  ops: ['works', 'wh', 'farm', 'hub'],
  law: ['shield'],
  sec: ['shield', 'farm'],
  hr: ['acad'],
  cfo: ['hq'],
  fin: ['hq'],
  founder: ['hq'],
};

export type Built = { i: number; t: string; lvl: number };

/* The building a role works in, out of the finished buildings in this city. The highest level of a kind wins, then
   the oldest plot. `works` is the plot of the company's works, when it is not headquarters. */
export function workplaceOf(role: string, here: Built[], works?: number | null): Built | null {
  const done = here.filter((b) => b.lvl > 0);
  const best = (t: string) =>
    t === 'works'
      ? done.find((b) => works != null && b.i === works && b.t !== 'hq')
      : done.filter((b) => b.t === t).sort((a, b) => b.lvl - a.lvl || a.i - b.i)[0];
  for (const t of [...(WORKPLACE[role] || []), 'hq']) {
    const at = best(t);
    if (at) return at;
  }
  return null;
}

export type Walker = {
  xi: number;
  zi: number;
  stop?: number;
  shift?: number;
  wander?: number;
  pause?: number;
  look?: number;
  sx?: number;
  sz?: number;
};

/* One decision at a street corner. Returns the step to take ([0, 0] = stay) and, on arriving, sets how long to stand,
   which way to face and where to stand. `xs`/`zs` are the street grid; `pick` chooses among options while strolling. */
export function stepToWork(
  u: Walker,
  options: number[][],
  goal: { x: number; z: number },
  xs: number[],
  zs: number[],
  pick: (n: number) => number,
): number[] {
  if ((u.wander || 0) > 0) {
    u.wander = (u.wander || 0) - 1;
    return options.length ? options[pick(options.length)] : [0, 0];
  }
  const far = ([dx, dz]: number[]) => Math.hypot(xs[u.xi + dx] - goal.x, zs[u.zi + dz] - goal.z);
  const best = options.length ? options.reduce((a, b) => (far(a) < far(b) ? a : b)) : [0, 0];
  if (far(best) < far([0, 0]) - 0.001) return best;
  // at work: the corner nearest their building. Each stays a different length, so a crowd does not move as one.
  const who = u.stop || 0;
  u.shift = (u.shift || 0) + 1;
  u.pause = 9 + (who % 5) * 2.5;
  u.wander = 1 + ((who + u.shift) % 3);
  const tx = goal.x - xs[u.xi],
    tz = goal.z - zs[u.zi],
    len = Math.hypot(tx, tz) || 1,
    side = ((who * 3) % 7) - 3;
  u.look = Math.atan2(tx, tz);
  // a step in from the corner towards the building, and spread along its front: colleagues stand side by side
  u.sx = (tx / len) * 0.34 - (tz / len) * side * 0.17;
  u.sz = (tz / len) * 0.34 + (tx / len) * side * 0.17;
  return [0, 0];
}
