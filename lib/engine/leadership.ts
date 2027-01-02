/* The leadership table: six seats, and what the people in them believe a company is for.

   Everyone senior wants one thing first: profit, growth, quality, or the people who work here. They do not say so in a
   label. They say things, and the founder works it out; after three months in a seat it is plain. Each belief gives the
   company one thing and costs it another, whoever holds it.

   They judge the founder by what the company does, not by what the founder says. A month that went the way they
   believe in earns a little trust, and one that went against it costs more. So a finance chief who wants profit beside
   a founder who spends to grow is a quarrel that builds by itself.

   Two beliefs can be opposed. While that is kept in hand it is worth having: each catches what the other would do too
   much of, and both costs are halved. Left alone it grows until both are at odds, and then one of them goes. A table
   where everybody believes the same is calm, and nobody says stop: what they cost is half as much again.

   Nothing here reads the game: it takes the seats and a month, and returns the changes. The sizes are first guesses,
   measured with paired games in the pull request that added them, and not tuned to any win rate. */
import { heart } from './in-charge.ts';

export type Seat = 'cfo' | 'cto' | 'coo' | 'cpo' | 'cro' | 'chro';
export type Want = 'profit' | 'growth' | 'quality' | 'people';
export const WANTS: Want[] = ['profit', 'growth', 'quality', 'people'];

export type SeatRule = {
  key: Seat; title: string; name: string; goal: string;
  /** who can be promoted into it, and the job an outsider is listed under */
  roles: string[]; as: string;
  /** the headquarters level that opens it */
  opens: number;
  /** pay, as a share of a CFO's salary */
  pay: number;
  /** has a say in the month's plan for the works */
  votes: boolean;
  score: (r: any) => number;
};
export const SEATS: SeatRule[] = [
  { key: 'cfo', title: 'CFO', name: 'Money', goal: 'Keep the company safe', roles: ['cfo', 'fin'], as: 'fin', opens: 2, pay: 1, votes: true, score: (r) => r.sales - r.fee * 2 },
  { key: 'cto', title: 'CTO', name: 'Product and technology', goal: 'Protect reliability', roles: ['eng', 'sec'], as: 'eng', opens: 1, pay: 1, votes: true, score: (r) => -r.debt * 20 + r.quality * 3 + r.users * 0.01 },
  { key: 'coo', title: 'COO', name: 'Operations', goal: 'Maximise net receipts', roles: ['ops', 'sup', 'rep'], as: 'ops', opens: 1, pay: 0.9, votes: true, score: (r) => r.sales - r.fee },
  { key: 'cpo', title: 'CPO', name: 'Customers and product', goal: 'Grow the customer base', roles: ['des', 'mkt', 'eng', 'pm'], as: 'pm', opens: 1, pay: 0.9, votes: true, score: (r) => r.users },
  { key: 'cro', title: 'CRO', name: 'Sales and marketing', goal: 'Bring in more sales', roles: ['rep', 'mkt'], as: 'rep', opens: 3, pay: 0.9, votes: true, score: (r) => r.sales },
  { key: 'chro', title: 'CHRO', name: 'People', goal: 'Keep the team together', roles: ['hr', 'sup'], as: 'hr', opens: 4, pay: 0.7, votes: false, score: () => 0 },
];
/** What somebody inside needs before they can be promoted into a seat. */
export const READY = { trust: 60, xp: 6 };
export const seatRule = (key: any) => SEATS.find((s) => s.key === key);

/* What somebody in this line of work tends to believe. The first is twice as likely as it would be by chance. */
const LEAN: Record<string, Want> = { fin: 'profit', cfo: 'profit', law: 'profit', ops: 'profit', eng: 'quality', sec: 'quality', des: 'quality', rep: 'growth', mkt: 'growth', pm: 'growth', hr: 'people', sup: 'people' };
/** What this person wants first. `h` is a number of their own that never changes. */
export function wantOf(role: string, h: number): Want {
  const lean = LEAN[role], n = h % 5;
  return n < 2 && lean ? lean : WANTS[n % 4];
}
export const SAID: Record<Want, string[]> = {
  profit: ['My last company grew until the morning it could not pay people.', 'Show me a month that paid for itself. Then we can talk about the next one.', 'I keep every receipt. You would be surprised how often that matters.'],
  growth: ['The bigger one wins. I have been on both sides of that.', 'Nobody remembers the company that was careful.', 'I left my last job because they kept asking me to wait.'],
  quality: ['I would rather be late than sorry.', 'People forgive a price. They do not forgive the third breakdown.', 'I read the complaints first, and the sales after.'],
  people: ['I have hired four hundred people. I remember the ones who left.', 'Ask who went home late this week, and how often.', 'A tired team makes the same mistake twice.'],
};
export const PLAIN: Record<Want, string> = {
  profit: 'wants the company to pay for itself',
  growth: 'wants more customers, whatever it costs this month',
  quality: 'wants it to work, every time',
  people: 'wants the people here to be all right',
};
/** Months in a seat after which what they want is plain. */
export const KNOWN = 3;

/** The month that closed, as the table sees it. `users` is the change in customers, as a fraction; null when not known. */
export type MonthSeen = { net: number; runway: number; users: number | null; health: number; morale: number };
/** Did the month go the way this person believes in? 1, 0 or -1. */
export function judge(w: Want, m: MonthSeen): number {
  if (w === 'profit') return m.net >= 0 ? 1 : m.runway < 12 ? -1 : 0;
  if (w === 'growth') return m.users == null ? 0 : m.users >= 0.04 ? 1 : m.users < 0.01 ? -1 : 0;
  if (w === 'quality') return m.health >= 70 ? 1 : m.health < 50 ? -1 : 0;
  return m.morale >= 65 ? 1 : m.morale < 45 ? -1 : 0;
}
export const PLEASED = 2, AGAINST = -3;
/** What they say about a month that went against them. */
export const GRUMBLE: Record<Want, string> = {
  profit: 'Another month that did not pay for itself',
  growth: 'We are standing still',
  quality: 'Too much is breaking',
  people: 'People are worn out',
};

/** `cash` is a share of the month's revenue, `users` a fraction of customers, `debt` unsolved problems, `morale` points. */
export type Part = { cash: number; users: number; debt: number; morale: number };
const part = (p: Partial<Part>): Part => ({ cash: 0, users: 0, debt: 0, morale: 0, ...p });
export const GIVES: Record<Want, Part> = {
  profit: part({ cash: 0.03 }),
  growth: part({ users: 0.006 }),
  quality: part({ debt: -1 }),
  people: part({ morale: 1.5 }),
};
export const COSTS: Record<Want, Part> = {
  profit: part({ users: -0.003 }),
  growth: part({ cash: -0.03 }),
  quality: part({ users: -0.002, cash: -0.005 }),
  people: part({ cash: -0.015 }),
};

const OPPOSED: [Want, Want][] = [['profit', 'growth'], ['growth', 'quality'], ['profit', 'people']];
export const opposed = (a: Want, b: Want) => OPPOSED.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
export type Sitting = { key: Seat; want: Want; trust: number; months: number };
/** Tension at which two people are at odds, and at which one of them goes. */
export const ODDS = 50, BREAK = 100;
export const pairKey = (a: string, b: string) => [a, b].sort().join('|');
/** Everyone who disagrees with somebody, two by two. */
export const pairs = (t: Sitting[]): [Sitting, Sitting][] => t.flatMap((a, i) => t.slice(i + 1).filter((b) => opposed(a.want, b.want)).map((b): [Sitting, Sitting] => [a, b]));
/** How a quarrel moves in a month: faster when the month pleased one and not the other, down when it pleased both. */
export function drift(a: Sitting, b: Sitting, m: MonthSeen, calm: boolean): number {
  const x = judge(a.want, m), y = judge(b.want, m);
  if (x > 0 && y > 0) return -12;
  const up = 6 + (x !== y ? 5 : 0) + (x < 0 && y < 0 ? 3 : 0);
  return calm ? up / 2 : up;
}

export type Mood = 'alone' | 'same' | 'argue' | 'odds' | 'plain';
/** How the table stands for one person. */
export function moodOf(s: Sitting, t: Sitting[], tension: Record<string, number>): Mood {
  if (t.length < 2) return 'alone';
  const mine = pairs(t).filter(([a, b]) => a.key === s.key || b.key === s.key);
  if (mine.some(([a, b]) => (tension[pairKey(a.key, b.key)] || 0) >= ODDS)) return 'odds';
  if (mine.length) return 'argue';
  return t.every((x) => x.want === s.want) ? 'same' : 'plain';
}
/** What one person's month comes to. */
export function monthOf(s: Sitting, mood: Mood): Part {
  const g = heart(s.trust, s.months) * (mood === 'odds' ? 0.5 : 1),
    c = mood === 'argue' ? 0.5 : mood === 'same' ? 1.5 : 1,
    out = part({});
  for (const k of ['cash', 'users', 'debt', 'morale'] as const) out[k] = GIVES[s.want][k] * g + COSTS[s.want][k] * c;
  if (mood === 'odds') out.morale -= 1;
  return out;
}

/** What the founder can do about a quarrel, once a month. */
export const BACK = { win: 6, lose: -8, calm: -40 };
export const TALK = { calm: -25, hype: -3 };
