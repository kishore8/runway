/* Who runs the company next, and what it costs depends on the company they are given.

   There were three successors and each did the same thing to every company. Now what a successor does is worked out
   from what is being handed over: whether it makes money, whether the co-founder still trusts the founder, whether it
   has an aim its people believe in. There is a fourth: one of the people who built it. And a year later the company
   is looked at again, on what it made before and after.

   Nothing here reads the game. The founder is told who each one is and how they stand to the company, and not how it
   will go; what changed is told once it has. The sizes are first guesses. */

export type Who = 'child' | 'partner' | 'inside' | 'outside';
export type Given = {
  /** the last year made a profit, more often than not (handed-on.ts, inProfit) */
  profit: boolean;
  listed: boolean;
  /** the co-founder's or chief operating officer's trust in the founder */
  partner: number;
  /** how many other named people wanted the job: ambitious ones */
  passed: number;
  /** the company has an aim (ambition.ts) */
  aim: boolean;
};
export type Does = {
  morale: number;
  hype: number;
  /** the share price, in percent; only for a listed company */
  px: number;
  /** trust in the founder's chair: for every named person, and for the ambitious ones passed over */
  trust: number;
  passed: number;
  /** an outsider starts the company's aim again from the last stage reached */
  aim: 'kept' | 'back';
};
/** How long somebody must have been here, and how much they must trust the founder, to be handed the company. */
export const INSIDE = { months: 24, trust: 60 };

export function does(who: Who, g: Given): Does {
  const d: Does = { morale: 0, hype: 0, px: 0, trust: 0, passed: 0, aim: 'kept' };
  if (who === 'child') {
    d.hype = 4;
    // people will wait for a young boss to learn while the company is safe, and not while it is losing money
    d.morale = g.profit ? -3 : -9;
    d.trust = -3;
  }
  if (who === 'partner') {
    d.hype = -2;
    d.morale = g.partner >= 50 ? 2 : -5;
  }
  if (who === 'inside') {
    d.morale = 5;
    d.hype = -3;
    d.passed = g.passed ? -12 : 0;
  }
  if (who === 'outside') {
    d.morale = -8;
    d.trust = -8;
    d.hype = g.profit ? 6 : 2;
    // investors read the same appointment two ways: a steady hand, or somebody sent to clear up
    if (g.listed) d.px = g.profit ? 6 : -5;
    if (g.aim) d.aim = 'back';
  }
  return d;
}
/** What the new person in charge changed, in words, for the log once it has happened. */
export function says(d: Does): string {
  const s = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n);
  return [
    d.morale ? `morale ${s(d.morale)}` : '',
    d.hype ? `hype ${s(d.hype)}` : '',
    d.px ? `share price ${s(d.px)}%` : '',
    d.trust ? `every named person’s trust ${s(d.trust)}` : '',
    d.passed ? `trust ${s(d.passed)} from the ambitious people passed over` : '',
    d.aim === 'back' ? 'the company’s aim goes back to its last stage' : '',
  ]
    .filter(Boolean)
    .join(', ');
}
/** Who they are and how they stand to this company today. Facts only: an option never says how it will turn out
    (docs/hard-choices.md), so what came of it is told afterwards, by `says`. */
export function reads(who: Who, g: Given): string {
  const books = g.profit
    ? 'The company they would take over makes a profit.'
    : 'The company they would take over is losing money.';
  switch (who) {
    case 'child':
      return `Has never run a company. ${books}`;
    case 'partner':
      return g.partner >= 50
        ? 'Has been in the room for most of what was decided here.'
        : 'Has been in the room for most of what was decided here, and has argued with a good deal of it lately.';
    case 'inside':
      return `Came up through the company.${g.passed === 1 ? ' Somebody else here has been asking for more to run.' : g.passed ? ` ${g.passed} others here have been asking for more to run.` : ''}`;
    case 'outside':
      return `Has run two larger companies and has met nobody here.${g.aim ? ' Wants to go through what the company is for before keeping to it.' : ''}`;
  }
}

/* ---- a year later ---- */
export type Mark = { at: number; who: Who; name: string; rev: number; profit: number };
export type YearOn = { grew: number | null; profit: number; better: boolean };
/** The first year set beside the year before it: revenue and profit, each a whole year's. */
export function yearOn(m: Mark, rev: number, profit: number): YearOn {
  const grew = m.rev > 0 ? rev / m.rev - 1 : null;
  return { grew, profit, better: profit > m.profit && (grew == null || grew > 0) };
}
type Words = { co: string; money: (n: number) => string; month: number };
export function yearCard(m: Mark, y: YearOn, w: Words) {
  const pay = Math.max(10000, Math.round((w.month * 0.3) / 10000) * 10000),
    first = m.name.split(' ')[0],
    sales =
      y.grew == null
        ? ''
        : ` Sales are ${Math.abs(Math.round(y.grew * 100))}% ${y.grew >= 0 ? 'higher' : 'lower'} than in the year before.`,
    made = y.profit >= 0 ? `made ${w.money(y.profit)}` : `lost ${w.money(-y.profit)}`,
    before = m.profit >= 0 ? `made ${w.money(m.profit)}` : `lost ${w.money(-m.profit)}`;
  return {
    title: `${first}’s first year`,
    why: 'Why now: twelve months since the company changed hands.',
    text: `${w.co} ${made} in the year since ${m.name} took over. It ${before} in the year before.${sales} The people who were here before are waiting to hear what you make of it.`,
    c: y.better
      ? [
          {
            l: 'Say in public that it was the right choice',
            fx: { hype: 6, morale: -2 },
            t: 'It is quoted everywhere. Two people who were passed over read it twice.',
          },
          {
            l: 'Tell the team that the year was theirs',
            fx: { morale: 6, hype: -1 },
            t: 'You read out eleven names. It takes longer than the figures did.',
          },
          {
            l: `Put the year’s gain back into the business · ${w.money(pay)}`,
            fx: { cash: -pay, usersPct: 3 },
            t: 'Nobody gets a party. The list of things waiting for money gets shorter.',
          },
        ]
      : [
          {
            l: 'Stand in front of everyone and take the blame',
            fx: { morale: 6, hype: -5 },
            t: 'You say the year was yours. Outside, that is the headline.',
          },
          {
            l: `Bring in somebody to help · ${w.money(pay)}`,
            fx: { cash: -pay, usersPct: 2, morale: -1 },
            t: 'She starts on a Monday with a list. Some of it was on your list too.',
          },
          {
            l: 'Say it takes longer than a year',
            fx: { hype: 2, morale: -4 },
            t: 'The investors nod. Down the corridor somebody does the sum for two years.',
          },
        ],
  };
}
