/*
 * The tower: what comes after HQ level 7.
 *
 * Level 7 used to be the end of building. Now the flagship keeps growing a floor at a time, for as long as the company
 * can pay. A floor is a decision: the architects bring three plans, each does one thing for the company and costs it
 * another, and the same kind of floor is worth less each time. Every fifth floor lets all the other buildings go one
 * level higher, so the campus keeps growing under it.
 *
 * Pure rules: core.ts keeps S.tower = { f: kinds built, at: the month the next one may start } and reads the totals.
 */
export type FloorKind = 'lab' | 'care' | 'line' | 'school' | 'deck' | 'rent' | 'desks';
export type Tower = { f: FloorKind[]; at: number };
type Def = { n: string; l: string; pro: string; con: string; t: string; now: { morale?: number; hype?: number; usersPct?: number }; /** upkeep, as a share of monthly revenue */ keep: number };

export const FLOORS: Record<FloorKind, Def> = {
  lab: { n: 'Research floor', l: 'A research floor, doors shut', pro: 'the product gets better', con: 'the dearest floor to run', t: 'Nobody knows what they are building up there. In three months, everybody will.', now: {}, keep: 0.005 },
  care: { n: 'Customer floor', l: 'A floor that only answers customers', pro: 'support reaches more customers', con: 'morale falls while teams move upstairs', t: 'Two hundred headsets, one rule: nobody transfers a call twice.', now: { morale: -4 }, keep: 0.003 },
  line: { n: 'Operations floor', l: 'A control room for the whole operation', pro: 'you can serve more customers', con: 'a few customers wait during the switch', t: 'One wall of screens. For the first time, everyone sees the same problem at the same moment.', now: { usersPct: -2 }, keep: 0.003 },
  school: { n: 'Training floor', l: 'A school for your own people', pro: 'morale climbs every month', con: 'hype dips while your best people teach', t: 'Your third hire teaches the first class. Forty people come. Six bring notebooks.', now: { hype: -5 }, keep: 0.003 },
  deck: { n: 'Open deck', l: 'A deck the whole city can visit', pro: 'people talk about you every month', con: 'the team works among tourists', t: 'Children press their faces to the glass and look for their own roofs.', now: { morale: -4 }, keep: 0.0025 },
  rent: { n: 'Tenant floor', l: 'Rent the floor to other startups', pro: 'rent comes in every month', con: 'strangers in the lift, and one of them is learning from you', t: 'Eleven people move in with one sofa. You remember that sofa.', now: { morale: -2, hype: -2 }, keep: -0.004 },
  desks: { n: 'Team floor', l: 'Desks, daylight and a good kitchen', pro: 'room for eight more people', con: 'empty desks still cost money', t: 'The first thing anyone does is argue about who gets the window.', now: {}, keep: 0.003 },
};
export const KINDS = Object.keys(FLOORS) as FloorKind[];
/** months between one floor and the next; floors that lift the campus */
export const GAP = 2, LIFT = 5;

export const floorsOf = (t: Tower | null | undefined) => t?.f?.length || 0;
/** What the next floor costs: a share of the level 7 bill, a little more each time. */
export const floorCost = (level7: number, built: number) => Math.round((level7 * 0.3 * 1.15 ** built) / 1e5) * 1e5;
/** How much all floors of one kind are worth, in floors: 1, then a half, then a third, and so on. */
export function worth(t: Tower | null | undefined, k: FloorKind): number {
  let n = 0, w = 0;
  for (const x of t?.f || []) if (x === k) w += 1 / ++n;
  return w;
}
/** Extra levels for every other building. */
export const lift = (t: Tower | null | undefined) => Math.floor(floorsOf(t) / LIFT);
/** Monthly upkeep of the whole tower as a share of revenue; tenants pay some of it back, less for each one after the first. */
export function keep(t: Tower | null | undefined): number {
  const seen: Partial<Record<FloorKind, number>> = {};
  let v = 0;
  for (const k of t?.f || []) {
    const n = (seen[k] = (seen[k] || 0) + 1);
    v += FLOORS[k].keep < 0 ? FLOORS[k].keep / n : FLOORS[k].keep;
  }
  return v;
}
/** The three plans on the table: never the kind just built, and a different set each time. */
export function plans(t: Tower | null | undefined, seed: number): FloorKind[] {
  const last = t?.f?.[t.f.length - 1], pool = KINDS.filter((k) => k !== last), at = Math.abs(seed + floorsOf(t) * 3) % pool.length, step = 1 + (Math.abs(seed >> 3) % 2);
  const out: FloorKind[] = [];
  for (let i = 0; out.length < 3; i++) { const k = pool[(at + i * step) % pool.length]; if (!out.includes(k)) out.push(k); else out.push(pool.find((x) => !out.includes(x))!); }
  return out;
}
/** Names a tower earns, for the feed and for sharing. */
export const TITLES: Record<number, string> = { 5: 'the tallest office on the street', 10: 'a landmark', 15: 'on the postcards', 25: 'the tallest building in the city', 40: 'the tallest building in the country', 60: 'visible from the next city' };
