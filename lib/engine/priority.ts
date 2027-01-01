/* What a department works for when it cannot do everything: the academy, marketing and the finance people.

   Each of these only ever did one thing, more of it at each level. Here the founder can say what comes first, and the
   other things it could have done get less. Three ways for each, one at a time, and a department told a new thing
   starts on it next month and keeps to it for half a year. With nothing said it does what it always did, and nothing
   here changes any figure. Rules and words only; the game is read in systems/priority.ts. Sizes are first guesses. */

export type Dept = 'acad' | 'mkt' | 'fin';
export const DEPTS: Dept[] = ['acad', 'mkt', 'fin'];
export const isDept = (t: any): t is Dept => DEPTS.includes(t);
/** What a priority can change: a multiplier on one of the company's figures. */
export type What = 'hire' | 'learn' | 'leads' | 'churn' | 'costs' | 'raise';
/** And what moves a little every month it is kept. */
export type Drift = { morale?: number; hype?: number; trust?: number };
export type Way = {
  k: string;
  n: string;
  line: string;
  more: string;
  less: string;
  worth: Partial<Record<What, number>>;
  drift?: Drift;
};
/** How long a department keeps to what it was told, in months, before it can be told something else. */
export const HOLD = 6;

export const WAYS: Record<Dept, { ask: string; ways: Way[] }> = {
  acad: {
    ask: 'Who is the academy for?',
    ways: [
      {
        k: 'new',
        n: 'The people who are about to join',
        line: 'Every room is booked for first weeks.',
        more: 'The academy takes half as much again off the cost of hiring',
        less: 'Your named people learn at half speed',
        worth: { hire: 1.5, learn: 0.5 },
      },
      {
        k: 'teach',
        n: 'The people who are already here',
        line: 'Your longest-serving people teach two mornings a week.',
        more: 'Your named people learn half as fast again',
        less: 'The academy takes nothing off the cost of hiring',
        worth: { hire: 0, learn: 1.5 },
      },
      {
        k: 'stay',
        n: 'The people you cannot afford to lose',
        line: 'Small rooms, long conversations, no slides.',
        more: 'Every named person trusts you a little more each month',
        less: 'Running costs are 1% higher, and the academy takes half as much off hiring',
        worth: { hire: 0.5, costs: 1.01 },
        drift: { trust: 1 },
      },
    ],
  },
  mkt: {
    ask: 'Who is marketing talking to?',
    ways: [
      {
        k: 'now',
        n: 'People who could buy this week',
        line: 'Every poster has a date on it.',
        more: 'Marketing brings 10% more customers',
        less: 'For every 100 customers who would have left, 105 do',
        worth: { leads: 1.1, churn: 1.05 },
      },
      {
        k: 'name',
        n: 'People who have never heard of you',
        line: 'No price on anything. Only the name.',
        more: 'Hype rises by 1 each month',
        less: 'Marketing brings 10% fewer customers',
        worth: { leads: 0.9 },
        drift: { hype: 1 },
      },
      {
        k: 'own',
        n: 'People who already buy from you',
        line: 'Letters to customers, written by people who have met some.',
        more: 'For every 100 customers who would have left, 95 do',
        less: 'Marketing brings 10% fewer customers',
        worth: { leads: 0.9, churn: 0.95 },
      },
    ],
  },
  fin: {
    ask: 'What does finance look at first?',
    ways: [
      {
        k: 'spend',
        n: 'What goes out',
        line: 'Every bill is read twice.',
        more: 'Running costs are 2% lower',
        less: 'Morale falls by 1 each month: people have to ask for things',
        worth: { costs: 0.98 },
        drift: { morale: -1 },
      },
      {
        k: 'raise',
        n: 'What an investor will ask',
        line: 'The figures are ready before anybody wants them.',
        more: 'A pitch values the company 3% higher',
        less: 'Running costs are 1% higher: two auditors and a lawyer',
        worth: { raise: 1.03, costs: 1.01 },
      },
      {
        k: 'time',
        n: 'Who is waiting to be paid',
        line: 'Salaries, claims and suppliers, on the day.',
        more: 'Morale rises by 1 each month',
        less: 'Running costs are 1.5% higher: nothing is paid late any more',
        worth: { costs: 1.015 },
        drift: { morale: 1 },
      },
    ],
  },
};
export type Told = { k: string; from: number };
export const way = (t: Dept, k: any): Way | undefined => WAYS[t].ways.find((w) => w.k === k);
/** What the departments that have been told something do to one figure, this month. */
export const worth = (
  what: What,
  told: Partial<Record<Dept, Told>> | undefined,
  month: number,
  open: (t: Dept) => boolean,
): number => {
  let x = 1;
  for (const t of DEPTS) {
    const at = told?.[t];
    if (at && month >= at.from && open(t)) x *= way(t, at.k)?.worth[what] ?? 1;
  }
  return x;
};
/** Months before it can be told something else; 0 when it can. */
export const held = (at: Told | undefined, month: number) => (at ? Math.max(0, at.from + HOLD - month) : 0);
