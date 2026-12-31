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

/* ---- news that travels back: what your company did in another founder's market ----
 *
 * Your company competes in other founders' games whether or not you are playing. Three things that happen there are
 * worth hearing about, and each is something a founder did, not something the game made up:
 *   met     their rival is now your company
 *   answer  you cut your price, and they answered: lowered theirs, spent on the product, or held
 *   ended   their company's story ended while yours was its rival
 * The other game keeps the facts on its rival (`since`, `said`); the server carries them (lib/game/open-market.ts);
 * the letters are written here. Letters only: nothing in your company moves because of them.
 */
export type How = 'price' | 'product' | 'held';
export type News = { k: 'met' | 'answer' | 'ended'; co: string; city: string; how?: string };
/** At most this many letters on one visit, however many companies had news. */
export const LETTERS = 3;

type Choice = { lev?: { price?: number }; fx?: Record<string, number> };
/** A real company's price cut is its founder's decision: the card does not invent a reason for it. */
export const realCut = (called: string) =>
  `${called} has lowered its price. It is a real company, and its founder decided that.`;
/** The card that tells a founder a real company cut its price is marked with that company's name. */
export const cutCard = <T extends object>(r: Named, card: T): T => (r.open ? { ...card, openCut: r.n } : card);
/** How a founder answered it, kept on their rival for the server to carry back. */
export function answered(
  r: (Named & { said?: { mi: number; how: How } }) | undefined,
  mi: number,
  card: any,
  choice: Choice,
) {
  if (!r?.open || !card?.openCut || card.openCut !== r.n || !choice) return;
  const how: How = choice.lev ? 'price' : (choice.fx?.cash || 0) < 0 ? 'product' : 'held';
  r.said = { mi, how };
}

const HOWS: How[] = ['price', 'product', 'held'];
const ENDED: Record<string, string> = {
  broke: 'ran out of money',
  acq: 'was sold',
  ipo: 'listed on the stock market',
  ousted: 'lost its founder to its own board',
  burnout: 'lost its founder to exhaustion',
  retire: 'was handed on by its founder',
};
/** What arrived, made safe: a name fit to show, a kind this file knows, one line of city. */
export function cleanNews(list: any[]): News[] {
  return (Array.isArray(list) ? list : [])
    .map((x) => ({
      k: x?.k,
      co: cleanName(x?.co),
      city: String(x?.city ?? '')
        .replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '')
        .trim()
        .slice(0, 40),
      how: typeof x?.how === 'string' ? x.how.slice(0, 20) : undefined,
    }))
    .filter((x) => (x.k === 'met' || x.k === 'answer' || x.k === 'ended') && x.co.length >= 2) as News[];
}
const names = (l: string[]) =>
  l.length <= 2 ? l.join(' and ') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
const where = (c: string) => (c ? ` in ${c}` : '');
/** The letters a founder gets, most telling first: an ending, then an answer, then who they now compete with. */
export function letters(list: any[], me: string): { title: string; from: string; text: string }[] {
  const all = cleanNews(list),
    out: { title: string; from: string; text: string }[] = [];
  for (const x of all.filter((y) => y.k === 'ended')) {
    const what = ENDED[x.how || ''] || 'closed';
    out.push({
      title: `${x.co} ${what}`,
      from: 'Market news',
      text: `${x.co}${where(x.city)} is another founder’s company, and ${me} was its rival. It ${what}. That happened in their game, by their decisions and yours; nothing in ${me} changes because of it.`,
    });
  }
  for (const x of all.filter((y) => y.k === 'answer' && HOWS.includes(y.how as How))) {
    const [title, did] =
      x.how === 'price'
        ? [`${x.co} cut its price to answer yours`, 'lowered its own price to keep its customers']
        : x.how === 'product'
          ? [`${x.co} answered your price with a better product`, 'kept its price and spent on its product instead']
          : [`${x.co} did not follow your price cut`, 'kept its price where it was'];
    out.push({
      title,
      from: 'Market news',
      text: `${me} is the rival in ${x.co}’s market${where(x.city)}. When your price came down, its founder ${did}. It is a real company, run by another founder.`,
    });
  }
  const met = [...new Set(all.filter((y) => y.k === 'met').map((y) => y.co))];
  if (met.length)
    out.push({
      title:
        met.length === 1
          ? `${me} is ${met[0]}’s rival now`
          : `${me} is the rival of ${met.length} other founders’ companies now`,
      from: 'Market news',
      text: `${names(met)} ${met.length === 1 ? 'is another founder’s company' : 'are other founders’ companies'}. In ${met.length === 1 ? 'its' : 'their'} market, ${me} competes at the price and size you last left it at, whether or not you are playing. You will hear when one of them answers something you did.`,
    });
  return out.slice(0, LETTERS);
}
