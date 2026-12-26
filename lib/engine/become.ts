/*
 * What a company becomes once its headquarters is finished.
 *
 * The founder picks one path, for good. The three paths are played differently: one is paid for the districts it holds,
 * one is stronger everywhere and costs more to run, one is paid by its rivals. Every trade has its own names for them
 * (a fintech becomes a bank, a super-app or a payments network).
 *
 * Then the city: four landmarks, one of each, in a district the company holds. Each makes it better at one thing for
 * as long as it holds that district, and the rival knows it. They raise the company's own house, floor by floor, and
 * when it stands a giant of the trade buys the rival. Driving the giant out is the ending of the path. The city can
 * still be lost afterwards.
 *
 * Pure rules: systems/become.ts applies them, lib/client/become-screens.ts shows them, lib/client/landmarks.ts draws them.
 */
import type { Focus, Strength } from './turf.ts';
export type Path = 'deep' | 'wide' | 'rails';
export type Mark = 'metro' | 'stadium' | 'school' | 'hospital';
/** A landmark: where it stands, and the month it was started. `left` months of work remain; none left means it stands. */
export type Work = { d: string; left: number; paid: number };
export type Become = {
  p: Path; at: number;
  /** the district the company's own house stands in, and how many floors of it are done, 1 to 3 */
  d: string; lvl: number; left?: number;
  marks: Partial<Record<Mark, Work>>;
  /** the giant has come; and the month it was driven out */
  giant?: string; done?: number;
};
type Words = { n: string; line: string; house: string; giant: string; end: string };
const FAM: Record<string, 'money' | 'trade' | 'soft' | 'made' | 'build'> = {
  upi: 'money', insure: 'money', qcom: 'trade', food: 'trade', logistics: 'trade', agri: 'trade', saas: 'soft', aiglobal: 'soft', edtech: 'soft', health: 'soft', gaming: 'soft',
  ev: 'made', skincare: 'made', chips: 'made', coffee: 'made', shoes: 'made', razor: 'made', prop: 'build', solar: 'build', deeptech: 'build',
};
/* the giants are invented, like every company in the game that is not a player's */
const WORDS: Record<(typeof FAM)[string], Record<Path, Words>> = {
  money: {
    deep: { n: 'A bank', line: 'People will keep their life savings with you. Behave like it.', house: 'The Vault', giant: 'Imperial Trust Bank', end: 'Grandmothers say your name when they mean the bank.' },
    wide: { n: 'The one app for money', line: 'Salary, rent, gold, loans and the neighbour you owe four hundred rupees.', house: 'The Counter', giant: 'Omni One', end: 'Half the phones in the country open you before they open their messages.' },
    rails: { n: 'The payments network', line: 'Every shop, every bank, every rival. All of it runs through you.', house: 'The Exchange', giant: 'WorldSwitch', end: 'Nobody sees you, and nothing moves without you.' },
  },
  trade: {
    deep: { n: 'A shop on every street', line: 'You own the street corner, the lights and the person who knows everyone’s name.', house: 'The Grand Bazaar', giant: 'Royal Provision Stores', end: 'People give directions by your shops.' },
    wide: { n: 'Everything, in ten minutes', line: 'If it exists, somebody on a scooter is already bringing it.', house: 'The Dispatch', giant: 'Zip Continental', end: 'The city has forgotten how to run out of anything.' },
    rails: { n: 'Everybody’s warehouse', line: 'Your rivals sell. You store, sort and carry it for them.', house: 'The Depot', giant: 'Atlas Freight & Storage', end: 'Every parcel in the country has spent a night with you, whoever sold it.' },
  },
  soft: {
    deep: { n: 'The one the experts use', line: 'Fewer customers, who would close for the day without you.', house: 'The Institute', giant: 'Meridian Systems', end: 'You are taught in colleges, as the way it is done.' },
    wide: { n: 'The one everybody opens', line: 'First thing in the morning, last thing at night, and four times in between.', house: 'The Commons', giant: 'Everywhere Inc', end: 'You became a verb.' },
    rails: { n: 'What everyone else is built on', line: 'Every new company in your field starts by signing up with you.', house: 'The Engine Room', giant: 'Bedrock Global', end: 'Half your rivals would stop working if you did.' },
  },
  made: {
    deep: { n: 'A name worth paying more for', line: 'Fewer things, made better, sold by people who care.', house: 'The Atelier', giant: 'Maison Aurelle', end: 'People keep the box.' },
    wide: { n: 'In every home', line: 'The same good thing, on every shelf, in every town.', house: 'The Big Shop', giant: 'Unified Household', end: 'There is one of yours in every kitchen in the country, and nobody remembers buying it.' },
    rails: { n: 'The factory behind the brands', line: 'You make it. Forty other names are printed on the box.', house: 'The Works', giant: 'Pan-Asia Manufacturing', end: 'Your rivals fight each other with things you made.' },
  },
  build: {
    deep: { n: 'The one governments call', line: 'Slow meetings, long contracts, and things that stand for a hundred years.', house: 'The Secretariat', giant: 'Colossus Engineering', end: 'Your name is on a stone that a minister unveiled.' },
    wide: { n: 'On every roof', line: 'Not one big thing. A million small ones.', house: 'The Yard', giant: 'Titan Homes & Power', end: 'From a plane at night, the lights below are mostly yours.' },
    rails: { n: 'The grid', line: 'Others build. All of it plugs into you.', house: 'The Control Room', giant: 'National Gridworks', end: 'When you sneeze, the lights flicker in nine states.' },
  },
};
export const wordsFor = (sector: string, p: Path): Words => WORDS[FAM[sector] || 'soft'][p];

type PathDef = { pro: string; con: string; /** added to what the company brings to a fight */ s: Partial<Strength>; /** share of a month's revenue for each district held, for each the rival holds, and every month */ held: number; theirs: number; run: number; /** how much a showdown moves the company */ win: number; lose: number };
export const PATHS: Record<Path, PathDef> = {
  deep: { pro: 'every district you hold pays you each month, and your service is better', con: 'losing a district hurts half as much again, and you are never the cheap one', s: { service: 8, price: -8 }, held: 0.006, theirs: 0, run: 0, win: 1, lose: 1.5 },
  wide: { pro: 'you are stronger at everything, in every city', con: 'it costs 4% of revenue every month, won or lost', s: { price: 5, service: 5, product: 5, name: 5 }, held: 0, theirs: 0, run: 0.04, win: 1, lose: 1 },
  rails: { pro: 'every district your rival holds pays you, and your product is better', con: 'people do not know your name, and winning a district brings half as much', s: { product: 8, name: -12 }, held: 0, theirs: 0.01, run: 0, win: 0.5, lose: 0.6 },
};
export const PATH_IDS: Path[] = ['deep', 'wide', 'rails'];

export const MARKS: Record<Mark, { n: string; f: Focus; pro: string; con: string; t: string }> = {
  metro: { n: 'A metro station', f: 'price', pro: 'people reach you for ten rupees, so you are better on price', con: 'the road is dug up for six months, and service slips while it is', t: 'The first train stops at eleven minutes past six. Somebody cries.' },
  hospital: { n: 'A hospital', f: 'service', pro: 'the city learns that you look after people, and your service is better', con: 'it never makes a rupee', t: 'The first baby is named after the company. You ask them, gently, to think about it.' },
  school: { n: 'A college', f: 'product', pro: 'the best students want to work for you, so your product is better', con: 'your best people teach there two days a week, and morale dips', t: 'The first class is forty people and one very old computer.' },
  stadium: { n: 'A stadium', f: 'name', pro: 'your name is on every match, so everybody knows it', con: 'the dearest to keep, full or empty', t: 'Sixty thousand people say your name at once, and mean the goalkeeper.' },
};
export const MARK_IDS: Mark[] = ['metro', 'hospital', 'school', 'stadium'];
/** Better at its one thing by this much while the district is held; branch cities feel less than half of it. */
export const LIFT = 10, FAR = 0.4, MONTHS = 6, HOUSE_MONTHS = 4, TOP = 3;
/** What each floor of the house needs: so many landmarks standing. */
export const NEEDS: Record<number, number> = { 2: 2, 3: 4 };

export const standing = (b: Become | null | undefined, held: Record<string, string>, focusOnly?: Focus) =>
  !b ? [] : MARK_IDS.filter((m) => b.marks[m] && !b.marks[m]!.left && held[b.marks[m]!.d] === 'you' && (!focusOnly || MARKS[m].f === focusOnly));
export const built = (b: Become) => MARK_IDS.filter((m) => b.marks[m] && !b.marks[m]!.left).length;
/** What the path and the landmarks add to a fight. */
export function bonus(b: Become | null | undefined, held: Record<string, string>, home: boolean): Strength {
  const o: Strength = { price: 0, service: 0, product: 0, name: 0 };
  if (!b) return o;
  for (const f of Object.keys(o) as Focus[]) o[f] = (PATHS[b.p].s[f] || 0) + Math.round(standing(b, held, f).length * LIFT * (home ? 1 : FAR));
  /* each floor of the house after the first makes the best thing about the path a little better */
  const best: Focus = b.p === 'deep' ? 'service' : b.p === 'rails' ? 'product' : 'name';
  o[best] += (b.lvl - 1) * 3;
  if (home && b.marks.metro?.left) o.service -= 6;
  return o;
}
/** The next landmark costs more than the last: felt at any size. */
export const markPrice = (n: number, revenue: number, cash: number) => Math.max(5_000_000, Math.round((Math.max(revenue * 1.6, cash * 0.16) * (1 + n * 0.25)) / 1_000_000) * 1_000_000);
export const housePrice = (lvl: number, revenue: number, cash: number) => Math.round(markPrice(lvl, revenue, cash) * 0.8);
/** Money in or out every month, as a share of revenue: what the path pays, less what the landmarks cost to keep. */
export function monthly(b: Become, you: number, theirs: number): { pay: number; keep: number } {
  const d = PATHS[b.p];
  return { pay: d.held * you + d.theirs * theirs, keep: d.run + MARK_IDS.reduce((a, m) => a + (b.marks[m] && !b.marks[m]!.left ? (m === 'stadium' ? 0.008 : 0.005) : 0), 0) };
}
export const houseReady = (b: Become) => b.lvl < TOP && !b.left && built(b) >= NEEDS[b.lvl + 1];
