/* A named person at the head of the sales office, or of marketing.

   Two kinds of building make something of their own all month: the sales offices close deals and the marketing studios
   bring customers. The founder can put one named person at the head of each. As with the works (in-charge.ts), the
   kind of person they are gives one thing and costs another, what they give follows their trust in the founder and
   grows after six months, and what they cost does not. Nobody at the head is a fair choice too.

   Here the give or the cost is in how much the building makes, and the other side is in something slower: how the key
   customers feel, what people say about the company, the team's mood. So the same person can be right for a company
   with happy customers and little money, and wrong for one that is losing its largest account.

   The two sides are not felt at the same time: what the building makes runs all month, the rest is counted when the
   month closes. So a head starts on the first of a month, and one who is taken off mid-month leaves that month's cost
   behind (`close` with `leaving`), or a founder could have the one without the other.

   Nothing here reads the game. The sizes are first guesses, not tuned to any win rate. */
import { heart, type Trait } from './in-charge.ts';

export type Office = 'sales' | 'mkt';
export const OFFICES: Office[] = ['sales', 'mkt'];
/** `make`: what the building makes, as a share more or less. The rest is counted once a month. */
type Part = { make?: number; sat?: number; hype?: number; morale?: number };
type Style = {
  n: string;
  give: string;
  take: string;
  gives: Part;
  costs: Part;
  /** what they give to the building's work counts only while the company's income is falling; what they cost, only while it is not */
  falling?: true;
};

const SALES: Record<Trait, Style> = {
  ambitious: {
    n: 'Chases every deal',
    give: 'the sales offices close 20% more',
    take: 'promises are made to close them: key customers’ satisfaction drops by two every month',
    gives: { make: 0.2 },
    costs: { sat: -2 },
  },
  perfectionist: {
    n: 'Sells only what will work',
    give: 'key customers’ satisfaction rises by two every month',
    take: 'the sales offices close 15% less',
    gives: { sat: 2 },
    costs: { make: -0.15 },
  },
  steady: {
    n: 'Keeps the old accounts close',
    give: 'while income is falling the sales offices close 30% more',
    take: 'while it is not, they close 6% less',
    gives: { make: 0.3 },
    costs: { make: -0.06 },
    falling: true,
  },
  loyal: {
    n: 'Looks after the sales people',
    give: 'the team’s mood lifts by one every month',
    take: 'the sales offices close 10% less',
    gives: { morale: 1 },
    costs: { make: -0.1 },
  },
  restless: {
    n: 'Tries a new way to sell every month',
    give: 'the sales offices close 12% more',
    take: 'the team’s mood drops by one every month',
    gives: { make: 0.12 },
    costs: { morale: -1 },
  },
};
const MKT: Record<Trait, Style> = {
  ambitious: {
    n: 'Puts the name everywhere',
    give: 'the studios bring 20% more customers',
    take: 'people tire of seeing it: hype drops by one every month',
    gives: { make: 0.2 },
    costs: { hype: -1 },
  },
  perfectionist: {
    n: 'Runs fewer, better campaigns',
    give: 'hype rises by one every month',
    take: 'the studios bring 15% fewer customers',
    gives: { hype: 1 },
    costs: { make: -0.15 },
  },
  steady: {
    n: 'Sticks to what has worked',
    give: 'while income is falling the studios bring 30% more customers',
    take: 'while it is not, they bring 6% fewer',
    gives: { make: 0.3 },
    costs: { make: -0.06 },
    falling: true,
  },
  loyal: {
    n: 'Looks after the marketing people',
    give: 'the team’s mood lifts by one every month',
    take: 'the studios bring 10% fewer customers',
    gives: { morale: 1 },
    costs: { make: -0.1 },
  },
  restless: {
    n: 'Starts a new campaign every month',
    give: 'the studios bring 12% more customers',
    take: 'the team’s mood drops by one every month',
    gives: { make: 0.12 },
    costs: { morale: -1 },
  },
};
export const HEADS: Record<Office, Record<Trait, Style>> = { sales: SALES, mkt: MKT };

export type Head = { tr: string; trust: number; /** whole months in the job so far */ months: number };
const styleOf = (o: Office, h: Head): Style | null =>
  Object.prototype.hasOwnProperty.call(HEADS[o], h.tr) ? HEADS[o][h.tr as Trait] : null;

/** How much the office makes with this person at its head, where 1 is with nobody. `falling`: income fell last month. */
export function makes(o: Office, h: Head, falling: boolean): number {
  const s = styleOf(o, h);
  if (!s) return 1;
  const give = (s.gives.make || 0) * heart(h.trust, h.months),
    cost = s.costs.make || 0;
  if (s.falling) return 1 + (falling ? give : cost);
  return 1 + give + cost;
}

export type Close = { sat: number; hype: number; morale: number };
/** What a month with this person at the head comes to when it closes. `leaving`: taken off before the end, so the
    month's cost is felt and what they would have given is not. */
export function close(o: Office, h: Head, leaving = false): Close {
  const s = styleOf(o, h),
    out: Close = { sat: 0, hype: 0, morale: 0 };
  if (!s) return out;
  const g = leaving ? 0 : heart(h.trust, h.months);
  for (const k of ['sat', 'hype', 'morale'] as const) out[k] = Math.round((s.gives[k] || 0) * g) + (s.costs[k] || 0);
  return out;
}
