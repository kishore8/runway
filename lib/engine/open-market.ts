/*
 * the open market: other founders' companies as your rival
 *
 * A league friend who runs the same kind of company in the same city is your rival, at their real price and size
 * (systems/turf-war.ts, `friendHere`). Most founders have no such friend, so their rival was always an invented one.
 * This file chooses a real company for them from the ones the server finds in the same city and the same kind of
 * business: a company as its founder last left it, whether or not they are playing now.
 *
 * The choice only. What a real rival does to a company is the same rule a friend's company already follows; nothing
 * here makes a game harder or easier on purpose, and there are no dice.
 *
 *   - It has to be a real business: a name fit to show, and customers.
 *   - About your size: within BAND times yours either way. Smaller or larger than that and the invented rival stays,
 *     because a rival you cannot lose to or cannot catch is not competition.
 *   - The same trade before the same kind of business, then the nearest in size.
 *   - The rival you have stays your rival while it is within STAY times your size, so it does not change from one
 *     visit to the next.
 *
 * Pure rules. Finding the companies is lib/game/open-market.ts.
 */
import { cleanName } from './foes.ts';

/** A company on offer as a rival. `id` is its game id: for the server only, never sent to a browser. */
export type Listed = { id: string; co: string; sector: string; users: number; price: number };
export type Me = { sector: string; users: number; /** the real rival this company has now, if any */ rival?: string };

/** How many times your size a new rival may be, either way. */
export const BAND = 4;
/** How far the rival you already have may drift before another takes its place. */
export const STAY = 8;
/** A company with fewer customers than this is not a rival yet, and has none of its own. */
export const FLOOR = 50;

const ratio = (a: number, b: number) => Math.max(a, b) / Math.max(1, Math.min(a, b));
const fit = (x: any): x is Listed =>
  !!x &&
  typeof x.id === 'string' &&
  !!x.id &&
  cleanName(x.co).length >= 2 &&
  Number.isFinite(x.users) &&
  x.users >= FLOOR &&
  Number.isFinite(x.price) &&
  x.price > 0;

/** The company that becomes your rival, or null when nobody fits and the invented rival stays. */
export function pick(me: Me, list: Listed[]): Listed | null {
  if (!(me.users >= FLOOR)) return null;
  const all = (Array.isArray(list) ? list : []).filter(fit);
  const kept = me.rival ? all.find((x) => cleanName(x.co) === me.rival && ratio(x.users, me.users) <= STAY) : null;
  if (kept) return kept;
  const near = all.filter((x) => ratio(x.users, me.users) <= BAND);
  if (!near.length) return null;
  const same = near.filter((x) => x.sector === me.sector);
  return (same.length ? same : near).sort(
    (a, b) => ratio(a.users, me.users) - ratio(b.users, me.users) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )[0];
}

/* ---- what a real rival is called ---- */
/** Who runs a company from the open market, wherever a friend's name would go. Its founder is never named. */
export const STRANGER = 'Another founder';
type Named = { n: string; fr?: string; open?: 1 };
/** In a line of news: a friend's company by whose it is; a company from the open market by its own name. */
export const called = (r: Named) => (r.open || !r.fr ? r.n : `${r.fr}'s ${r.n}`);
/** On the Finances screen, where there is room to say what it is. */
export const label = (r: Named) =>
  !r.fr ? r.n : r.open ? `${r.n} (another founder’s company)` : `${r.fr}'s ${r.n} (your friend)`;
