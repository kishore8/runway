/* What the founder has found out about their rival: five things, each learnt by something that happened between the two
   companies and not by waiting.

   A rival studied the founder from the first year and the founder learnt nothing back. Each of these is true of this
   rival today, because it is read from what the game has already decided: what they are building a copy of, where they
   open next, whom they call, when a plan can come, which habits they have used up. Once found out it stays known and is
   kept up to date; a new rival has to be learnt again. It gives warning and no orders.

   Rules and words only. The game is read in systems/rival-file.ts. */
export type Fact = 'building' | 'opening' | 'calls' | 'plans' | 'spent';
export const FACTS: Fact[] = ['building', 'opening', 'calls', 'plans', 'spent'];
export type Known = { k: Fact; /** the month it was found out */ mi: number; /** how it stands today */ t: string };
/** What the game knows, as it stands. */
export type True = {
  month: number;
  /** markets won from them at a review */
  won: number;
  /** agreements kept to the end with them */
  kept: number;
  /** they have tried to hire somebody from here */
  called: boolean;
  /** plans of theirs read right */
  read: number;
  /** times they have studied the founder */
  studied: number;
  /** what they are copying, and in how many months */
  copying: { n: string; in: number }[];
  /** cities they follow the founder into, and in how many months */
  cities: { n: string; in: number }[];
  /** who here they would call: named people who trust the founder too little */
  loose: string[];
  /** the month before which no new plan can come */
  next: number | null;
  /** habits they have answered, and the months before they can answer each again */
  used: { t: string; in: number }[];
};
/** What has to have happened for it to be found out. */
export const found = (k: Fact, x: True): boolean =>
  ({ building: x.won > 0, opening: x.kept > 0, calls: x.called, plans: x.read > 0, spent: x.studied > 1 })[k];
export const HEAD: Record<Fact, string> = {
  building: 'What they are building',
  opening: 'Where they open next',
  calls: 'Whom they call',
  plans: 'When a plan can come',
  spent: 'What they have used up',
};
/** How it could be found out, for the ones that are not. */
export const HOW: Record<Fact, string> = {
  building: 'Win a market from them, and the people who supplied them there will talk to you.',
  opening: 'They would tell you themselves, after a year of keeping an agreement with you.',
  calls: 'You will see it the first time they try to hire one of your people.',
  plans: 'Read one of their plans right, and you will know how long the next one takes.',
  spent: 'It shows once they have studied you twice.',
};
const inM = (n: number) => (n <= 1 ? 'next month' : `in about ${n} months`),
  list = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
/** How it stands today. */
export function says(k: Fact, x: True): string {
  if (k === 'building')
    return x.copying.length
      ? `The people who supply you both talk. They are looking hard at ${list(x.copying.map((c) => `your ${c.n} (${inM(c.in)})`))}. They do not finish everything they start.`
      : 'The people who supply you both talk. Nothing of yours is on their bench today.';
  if (k === 'opening')
    return x.cities.length
      ? `They have people looking at premises in ${list(x.cities.map((c) => `${c.n} (${inM(c.in)})`))}.`
      : 'They are not opening anywhere new.';
  if (k === 'calls')
    return x.loose.length
      ? `They only call people who have stopped believing in you. Today that is ${list(x.loose)}.`
      : 'They only call people who have stopped believing in you. Today there is nobody here they would call.';
  if (k === 'plans')
    return x.next != null && x.next > x.month
      ? `A plan takes them the better part of a year. The next one cannot come for ${x.next - x.month} month${x.next - x.month === 1 ? '' : 's'}.`
      : 'A plan takes them the better part of a year, and it has been that long.';
  const busy = x.used.filter((u) => u.in > 0);
  return busy.length
    ? `They do not use the same thing against you twice within a year and a half. Used: ${busy.map((u) => `“${u.t}” (${u.in} more month${u.in === 1 ? '' : 's'})`).join(', ')}.`
    : 'They do not use the same thing against you twice within a year and a half. Just now they have all of it to use.';
}
/** The month's reading: what was known, brought up to date, and anything found out this month. */
export function month(known: Known[], x: True): { known: Known[]; news: Fact[] } {
  const news = FACTS.filter((k) => !known.some((f) => f.k === k) && found(k, x));
  return {
    known: [...known, ...news.map((k) => ({ k, mi: x.month, t: '' }))].map((f) => ({
      ...f,
      t: says(f.k, x),
    })),
    news,
  };
}
