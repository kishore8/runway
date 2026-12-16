/*
 * Runway (India): the game state. One plain object, saved as JSON. Every system reads it and changes its own part.
 * Money is in whole rupees. Time is counted in weeks from the day the company starts (week 0).
 */
import type { SectorId } from './data/sectors.ts';
import type { RoleId } from './data/roles.ts';
import type { BuildingId } from './data/buildings.ts';
import type { FilingId } from './data/filings.ts';
import type { OriginId } from './data/origins.ts';

export const STATE_VERSION = 3;
/** Founder hours in a week. A real founder week is 60 to 70 hours; 60 leaves room to choose what to drop. */
export const WEEK_HOURS = 60;

export type Person = {
  id: string;
  name: string;
  role: RoleId;
  salary: number; // monthly cost to company (CTC), rupees
  joinsWeek: number; // the week they start; before that they are serving notice elsewhere
  morale: number; // 0..100
};

export type Building = {
  id: string;
  type: BuildingId;
  level: number; // 1.. maxLevel
  readyWeek: number; // the week the current level is finished; before that it is under construction
};

export type ChainLink = {
  option: string; // ChainOption id within the stage
  readyWeek: number; // week the partner is live (setup time)
  deal: number; // 0..0.3: share of the partner's cut negotiated away
  extra: number; // price rises the partner has added since, as a share of revenue
  triedWeek: number; // last negotiation; a partner will not reopen terms within 8 weeks
};

export type FilingState = {
  status: 'filed' | 'done';
  doneWeek: number; // week it is approved (or was approved)
  via: 'self' | 'ca';
};

/** A choice in a message. Besides its effect now, it can leave a lasting change and set up something that happens later. */
export type Choice = {
  label: string; hours?: number; cash?: number; effect: Partial<Effect>; result: string;
  tags?: Tag[]; // what this choice says about how you run the company; they add up to your reputation
  lasting?: Lasting[]; // changes that stay for a while
  later?: { weeks: number; effect: Partial<Effect>; text: string; lasting?: Lasting[] }[]; // a consequence that lands later
};
/** How a founder tends to decide, counted from choices. Shapes who trusts you, what lands in your inbox, and investors. */
export type Tag = 'people' | 'frugal' | 'customer' | 'growth' | 'risk' | 'careful' | 'fair' | 'hard' | 'honest' | 'shortcut';
/** A lasting change to how the company works, with where it came from. */
export type Mod = {
  kind: 'churn' | 'cac' | 'margin' | 'product' | 'morale' | 'brand' | 'hours';
  value: number; // churn and cac: multiplier (1.2 = 20% more); margin: share of revenue (+0.01); product, morale, brand: change per week; hours: per week
  weeks: number; // how long it lasts
  label: string; // shown wherever the number is explained
  until: number; // week it ends
  source: string; // decision id
};
export type Lasting = Omit<Mod, 'until' | 'source'>;
/** Everything the founder decided, in order. The screens explain numbers by pointing here. */
export type Decision = {
  id: string; week: number; kind: 'message' | 'action';
  title: string; choice: string; result: string; from?: string;
  cash: number; // what it cost (negative) or brought in, at the time
  tags: Tag[];
  effects: string[]; // what it changed, in words, including what is still to come
};
export type Effect = {
  cash: number;
  customers: number; // below 1 in size: a share of customers (0.04 = +4%); otherwise a number of customers
  product: number; brand: number; morale: number; energy: number;
  trust: number; // how the sender feels about you, remembered against their name
  raise: [string, number]; // person id, pay rise as a share (0.15 = 15%)
  leave: string; // person id who leaves
  cut: [string, number]; // chain stage id, change to that partner's cut (a price rise is positive)
  equity: { investor: string; stage: string; pct: number; amount: number }; // sell pct% of the company for amount
  sell: number; // sell the whole company for this much
};
export type Message = {
  id: string;
  key: string; // the message template it came from
  from: string; // a name
  title: string;
  text: string;
  choices: Choice[];
  week: number;
  expiresWeek: number; // unanswered by then, the last choice happens
  why?: string; // why it arrived now, from the brain
  answered?: { choice: number; result: string; late: boolean };
};

export type MonthBooks = {
  label: string; // "Jan 2027"
  revenue: number;
  cogs: number; // cost of what was sold: partner cuts, ingredients, delivery
  salaries: number;
  rent: number; // buildings and coworking
  chainFixed: number; // partner minimums and in-house running costs
  marketing: number;
  fees: number; // filings, CA, penalties, severance, one-offs
  net: number;
  cashEnd: number;
  customersEnd: number;
  items: { label: string; amount: number; source?: string }[]; // one-off money in and out this month, each with its reason
};

export type GameEvent = { kind: 'info' | 'good' | 'bad' | 'month' | 'end'; text: string };

export type Ending = { kind: 'broke' | 'shutdown' | 'acquired' | 'ipo' | 'burnout'; week: number; text: string; payout: number };

export type GameState = {
  v: typeof STATE_VERSION;
  seed: number;
  rng: number; // current random state (mulberry32)
  founder: { name: string; origin: OriginId; energy: number; longWeeks: number }; // longWeeks: weeks in a row over 55 hours
  company: { name: string; sector: SectorId; city: string };
  start: { year: number; month: number; day: number }; // real date of week 0 (month 0..11)
  week: number;
  hours: number; // founder hours left this week
  /** Real-time work in progress, one per busy builder. */
  tasks?: { id: string; kind: string; label: string; start: number; until: number; a: any; reserve: number }[];
  /** Takings waiting to be collected, and a running estimate of a week's takings (for the storage cap). */
  vault?: number; vaultWeek?: number;
  /** Size of your plot in squares (8 to start). */
  land?: number;
  /** The director's memory: profile, mood, goals, XP, rival (systems/director.ts). */
  brain?: any;
  cash: number;
  own: number; // founder's share, percent
  customers: number;
  product: number; // 0..100: how good the product is
  brand: number; // 0..100: how well known
  launched: boolean;
  price: number; // multiplier on the sector's list price, 0.7..1.5
  marketing: number; // rupees a week
  team: Person[];
  campus: Building[];
  chain: Partial<Record<string, ChainLink>>; // stage id -> link
  filings: Partial<Record<FilingId, FilingState>>;
  monthlyDone: boolean; // this month's returns (GST, TDS, PF) filed
  lateMonths: number; // months in a row the returns were late
  /** Money raised: each closed round. */
  raised: { stage: string; investor: string; amount: number; pct: number; week: number }[];
  /** The round being raised now: who you pitched and who still owes you an answer. */
  round?: { stage: string; week: number; pitched: string[]; waiting: { investor: string; week: number }[] };
  grants: Record<string, { status: 'applied' | 'won' | 'lost'; week: number; decide: number }>;
  ipo?: { start: number; ready: number };
  inbox: Message[];
  decisions: Decision[];
  mods: Mod[];
  later: { week: number; source: string; title: string; effect: Partial<Effect>; text: string; lasting?: Lasting[] }[];
  tags: Partial<Record<Tag, number>>;
  sent: Record<string, number>; // message template -> week it was last sent
  due: Partial<Record<FilingId, number>>; // filing -> week it became legally due
  lost: number; // customers turned away this month for lack of capacity
  trust: Record<string, number>; // person name -> -100..100, what they remember of you
  month: MonthBooks; // the month in progress
  books: MonthBooks[]; // closed months, oldest first
  unpaid: number; // months in a row payroll could not be paid in full
  ids: number; // counter for new ids
  log: { week: number; text: string; kind: GameEvent['kind'] }[];
  ended?: Ending;
};

/** Mulberry32: small, fast, and the same everywhere, so a seed replays the same game. */
export function rand(s: GameState): number {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T,>(s: GameState, list: readonly T[]): T => list[Math.floor(rand(s) * list.length)];
export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const newId = (s: GameState, p: string) => `${p}${++s.ids}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The real date a week starts on. */
export function dateOf(s: GameState, week = s.week): Date {
  return new Date(Date.UTC(s.start.year, s.start.month, s.start.day + week * 7));
}
export const monthLabel = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export const dateLabel = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

export const emptyMonth = (label: string): MonthBooks => ({
  label, revenue: 0, cogs: 0, salaries: 0, rent: 0, chainFixed: 0, marketing: 0, fees: 0, net: 0, cashEnd: 0, customersEnd: 0, items: [],
});

export function note(s: GameState, ev: GameEvent[], kind: GameEvent['kind'], text: string) {
  ev.push({ kind, text });
  s.log.push({ week: s.week, text, kind });
  if (s.log.length > 200) s.log.splice(0, s.log.length - 200);
}

/** Pay something now: takes the cash and books it under a heading of this month (one-offs also as a named line). */
export function spend(s: GameState, amount: number, head: 'fees' | 'marketing' | 'rent' | 'chainFixed' | 'salaries' | 'cogs', label?: string, source?: string) {
  s.cash -= amount;
  s.month[head] += amount;
  if (label && amount) s.month.items.push({ label, amount: -Math.round(amount), source });
}
/** Money in that is not sales (a grant, a refund, an investment is booked elsewhere). */
export function receive(s: GameState, amount: number, label: string, source?: string) {
  s.cash += amount;
  s.month.items.push({ label, amount: Math.round(amount), source });
}

/** People on the payroll this week (joined, not serving notice). */
export const active = (s: GameState) => s.team.filter((p) => p.joinsWeek <= s.week);
export const countRole = (s: GameState, r: RoleId) => active(s).filter((p) => p.role === r).length;
export const isDone = (s: GameState, f: FilingId) => s.filings[f]?.status === 'done' && (s.filings[f]!.doneWeek <= s.week);
