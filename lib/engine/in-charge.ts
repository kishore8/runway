/* A named person in charge of the company's works.

   Every business has one monthly operating decision, made in its works (works.ts): the dark store's stock, the
   roastery's batch, the underwriting desk's checks. The founder can put one of the named people in charge there. They
   stay until told otherwise, and the kind of person they are shows in each month's result: it gives something and it
   costs something, so nobody in charge is a fair choice too and no one person is the right answer for every company.

   What they give depends on where they stand with the founder. Someone who trusts the founder gives it in full,
   someone unsure gives half, and someone who does not trust the founder gives nothing; what they cost is the same
   either way. After six months in the job they are better at it. So how people were treated earlier, and leaving
   someone in place, both count.

   Each gives in one thing and costs in another (customers, unsolved problems, the team's mood, the month's receipts),
   so which of them suits depends on the company: one that is short of cash, one that is stretched, one with a tired
   team and one that is growing would each choose differently.

   Nothing here reads the game: it takes a month's result and a person, and returns the changes. The sizes are first
   guesses, measured with paired games in the pull request that added them and not tuned to any win rate. */

export type Trait = 'ambitious' | 'restless' | 'perfectionist' | 'loyal' | 'steady';

/** Trust at which a person gives the job their best, and at which they give half. Below that they give nothing. */
export const FULL = 60;
export const HALF = 40;
/** Months in the job after which they are better at it, and by how much. */
export const SEASONED = 6;
export const SEASON = 1.25;

/* ambitious: pushes the month, and wants to be paid for it. More customers won; a share of the month's receipts as a
   bonus. */
export const PUSH = 0.15;
export const PUSH_PAID = 0.15;
/* perfectionist: does it properly. Problems are cleared; fewer customers are won. */
export const PROPER_DEBT = 2;
export const PROPER_SLOWER = 0.12;
/* steady: holds things together. A month that loses customers loses half as many; a good month is a little smaller. */
export const HOLD = 0.5;
export const HOLD_SMALLER = 0.06;
/* loyal: looks after the people. The team's mood lifts each month; fewer customers are won. */
export const CARE_MORALE = 1;
export const CARE_SLOWER = 0.08;
/* restless: brings in what they saw elsewhere. More customers won; the team is unsettled. */
export const NEW = 0.1;
export const NEW_MORALE = -1;

export const STYLE: Record<Trait, { n: string; give: string; take: string }> = {
  ambitious: {
    n: 'Pushes the month',
    give: 'wins 15% more customers in a month that wins any',
    take: 'takes 15% of the month’s receipts as a bonus',
  },
  perfectionist: {
    n: 'Does it properly',
    give: 'clears two problems every month',
    take: 'wins 12% fewer customers in a month that wins any',
  },
  steady: {
    n: 'Holds things together',
    give: 'a month that loses customers loses half as many',
    take: 'a month that wins customers wins 6% fewer',
  },
  loyal: {
    n: 'Looks after the people',
    give: 'the team’s mood lifts by one every month',
    take: 'wins 8% fewer customers in a month that wins any',
  },
  restless: {
    n: 'Brings in what they saw elsewhere',
    give: 'wins 10% more customers in a month that wins any',
    take: 'the team’s mood drops by one every month',
  },
};

export const can = (tr: string): tr is Trait => Object.prototype.hasOwnProperty.call(STYLE, tr);

/** How much of what they can give a person gives: 1, 0.5 or 0 by trust, and a quarter more once seasoned. */
export function heart(trust: number, months: number): number {
  const base = trust >= FULL ? 1 : trust >= HALF ? 0.5 : 0;
  return base * (months >= SEASONED ? SEASON : 1);
}

export type Who = { n: string; tr: string; trust: number; /** whole months in the job so far */ months: number };
export type Month = { users: number; debt: number; sales: number };
export type Tilt = {
  users: number;
  debt: number;
  morale: number;
  sales: number;
  /** in words, for the month's summary */ note: string;
};

/** What this person in charge changes in this month's result. Null for someone who cannot hold the job. */
export function tilt(r: Month, w: Who, money: (n: number) => string = String): Tilt | null {
  if (!can(w.tr)) return null;
  const g = heart(w.trust, w.months),
    won = Math.max(0, r.users),
    lost = Math.max(0, -r.users);
  let users = 0,
    debt = 0,
    morale = 0,
    sales = 0;
  switch (w.tr) {
    case 'ambitious':
      users = Math.round(won * PUSH * g);
      sales = 0 - Math.round(Math.max(0, r.sales) * PUSH_PAID);
      break;
    case 'perfectionist':
      debt = 0 - Math.round(PROPER_DEBT * g);
      users = 0 - Math.round(won * PROPER_SLOWER);
      break;
    case 'steady':
      users = Math.round(lost * HOLD * Math.min(1, g)) - Math.round(won * HOLD_SMALLER);
      break;
    case 'loyal':
      morale = Math.round(CARE_MORALE * g);
      users = 0 - Math.round(won * CARE_SLOWER);
      break;
    case 'restless':
      users = Math.round(won * NEW * g);
      morale = NEW_MORALE;
      break;
  }
  const sign = (n: number) => (n > 0 ? '+' : '') + n;
  const parts = [
    users ? `${sign(users)} customers` : '',
    debt ? `${sign(debt)} operations debt` : '',
    morale ? `${sign(morale)} morale` : '',
    sales ? `${money(-sales)} of the receipts as a bonus` : '',
  ].filter(Boolean);
  return {
    users,
    debt,
    morale,
    sales,
    note: `${w.n} in charge: ${parts.length ? parts.join(', ') : 'no change this month'}`,
  };
}
