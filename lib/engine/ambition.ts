/* What the company is for: one long aim, chosen by the founder, that takes years.

   The rounds end, and after the fifth year nothing was left to reach: measured over 24 ten-year games, a company passed
   fewer than one goal in its fourth year and none at all from its sixth. An aim fills those years with something the
   founder picked and can lose.

   An aim is a standard the company keeps, month after month, measured on the company itself: nobody important is
   unhappy, the company pays its own way, people stay, the product is the best in the trade, every city is well run.
   A month that meets the standard moves it forward; a month that does not moves it back. It has three stages, the last
   after more than two years of good months. Each stage reached changes the company for good, a little, and brings a
   decision that only a company this far along would face.

   It costs something while it is kept (all but one: paying your own way costs the money you do not raise), so having
   no aim is a fair choice. One at a time. Giving one up keeps the stages reached and costs the team's belief.

   Nothing here reads the game: it takes the facts of a month and returns what changed. The sizes are first guesses. */

export type Kind = 'keep' | 'own' | 'place' | 'craft' | 'reach';
export const KINDS: Kind[] = ['keep', 'own', 'place', 'craft', 'reach'];
/** Good months, in all, at which each stage is reached. */
export const STAGES = [6, 15, 27];
/** Months after the company opens its doors before it can have one: the first two years have goals of their own. */
export const FROM = 24;
/** Months to wait after finishing or giving up before another. */
export const REST = 6;

export type Aim = {
  k: Kind;
  at: number;
  /** good months, less bad ones; never below the last stage reached */
  n: number;
  stage: number;
  /** bad months in a row */
  bad: number;
  /** cities when it was chosen ('reach') */
  c0?: number;
  /** the named people last month ('place') */
  who?: string[];
  /** the month its trouble was last put to the founder */
  told?: number;
  last?: 'met' | 'missed';
};
export type Facts = {
  /** satisfaction of the least happy key customer, and how much of the customer base support can answer */
  worst: number | null;
  support: number;
  /** last month's profit, unusual items aside, and whether money was raised last month */
  net: number;
  raised: boolean;
  morale: number;
  people: string[];
  quality: number;
  cities: number;
  /** the worst-run branch, 0 to 1 */
  cityWorst: number;
};

type Def = {
  n: string;
  /** what it means, as the founder would say it */
  line: string;
  standard: string;
  /** what it costs while it is kept: a share of a month's costs */
  cost: number;
  costs: string;
  /** what each stage is worth, and what it changes */
  gives: string;
  lasts: Lasting;
  step: number;
};
export type Lasting = 'churn' | 'costs' | 'pay' | 'quality' | 'leads';
export const AIMS: Record<Kind, Def> = {
  keep: {
    n: 'Nobody leaves unhappy',
    line: 'The company people stay with.',
    standard: 'no key customer below 55, and support able to answer at least 85% of customers',
    cost: 0.015,
    costs: '1.5% of costs every month, on calls, visits and putting things right',
    gives: 'fewer customers leave, by 2% a stage',
    lasts: 'churn',
    step: -0.02,
  },
  own: {
    n: 'Pay our own way',
    line: 'The company that never needs anybody’s money.',
    standard: 'a profit in the month, and no money raised',
    cost: 0,
    costs: 'the money you do not raise: a round sets it back to the last stage',
    gives: 'running costs fall, by 1% a stage',
    lasts: 'costs',
    step: -0.01,
  },
  place: {
    n: 'The place people stay',
    line: 'The company nobody quits.',
    standard: 'the team’s mood at 60 or more, and none of your named people leaving',
    cost: 0.02,
    costs: '2% of costs every month, on time off, training and better chairs',
    gives: 'salaries cost less, by 1% a stage',
    lasts: 'pay',
    step: -0.01,
  },
  craft: {
    n: 'The best there is',
    line: 'The company whose product the others copy.',
    standard: 'product quality at 105 or more',
    cost: 0.02,
    costs: '2% of costs every month, on work no customer has asked for',
    gives: 'the product is better, by 1% a stage',
    lasts: 'quality',
    step: 0.01,
  },
  reach: {
    n: 'In every city that matters',
    line: 'The company you can find wherever you move.',
    standard: 'one more city than when you began for each stage, and no branch badly run',
    cost: 0.015,
    costs: '1.5% of costs every month, on flights, rent deposits and local people',
    gives: 'marketing brings more customers, by 2% a stage',
    lasts: 'leads',
    step: 0.02,
  },
};
export const isKind = (k: any): k is Kind => KINDS.includes(k);

/** Did this month meet the standard? `stage` is the stage being worked towards, 1 to 3. */
export function met(k: Kind, f: Facts, a: Pick<Aim, 'c0' | 'who' | 'stage'>): boolean {
  switch (k) {
    case 'keep':
      return (f.worst == null || f.worst >= 55) && f.support >= 0.85;
    case 'own':
      return f.net > 0 && !f.raised;
    case 'place':
      return f.morale >= 60 && (a.who || []).every((id) => f.people.includes(id));
    case 'craft':
      return f.quality >= 1.05;
    case 'reach':
      return f.cities >= (a.c0 ?? f.cities) + Math.min(3, a.stage + 1) && f.cityWorst >= 0.5;
  }
}
/** Why the standard is not met now, in the company's own figures; '' when it is. */
export function short(k: Kind, f: Facts, a: Pick<Aim, 'c0' | 'who' | 'stage'>): string {
  const pct = (x: number) => Math.round(x * 100);
  switch (k) {
    case 'keep':
      if (f.worst != null && f.worst < 55) return `The least happy key customer is at ${Math.round(f.worst)}.`;
      return f.support < 0.85 ? `Support can answer ${pct(f.support)}% of customers.` : '';
    case 'own':
      return f.raised ? 'Money was raised last month.' : f.net > 0 ? '' : 'Last month did not make a profit.';
    case 'place':
      if (f.morale < 60) return `The team’s mood is ${Math.round(f.morale)}.`;
      return (a.who || []).every((id) => f.people.includes(id)) ? '' : 'Somebody you know by name has left.';
    case 'craft':
      return f.quality >= 1.05 ? '' : `Product quality is ${pct(f.quality)}.`;
    case 'reach': {
      const want = (a.c0 ?? f.cities) + Math.min(3, a.stage + 1);
      if (f.cities < want)
        return `You are in ${f.cities} ${f.cities === 1 ? 'city' : 'cities'}, and this stage needs ${want}.`;
      return f.cityWorst >= 0.5 ? '' : 'A branch is badly run.';
    }
  }
}

export const begin = (k: Kind, mi: number, f: Facts): Aim => ({
  k,
  at: mi,
  n: 0,
  stage: 0,
  bad: 0,
  ...(k === 'reach' ? { c0: f.cities } : {}),
  ...(k === 'place' ? { who: f.people.slice() } : {}),
});

/** One month closed. Returns the aim as it now stands and what happened: a stage reached, or trouble worth a word. */
export function month(a: Aim, f: Facts, mi: number): { aim: Aim; reached: number; trouble: boolean } {
  const ok = met(a.k, f, a),
    floor = a.stage ? STAGES[a.stage - 1] : 0;
  let n = ok ? a.n + 1 : Math.max(floor, a.n - 1);
  // money raised is the one thing paying your own way cannot absorb
  if (a.k === 'own' && f.raised) n = floor;
  const stage = a.stage < 3 && n >= STAGES[a.stage] ? a.stage + 1 : a.stage,
    bad = ok ? 0 : a.bad + 1,
    trouble = bad === 3 && mi - (a.told ?? -99) >= 12;
  return {
    aim: {
      ...a,
      n,
      stage,
      bad,
      last: ok ? 'met' : 'missed',
      ...(a.k === 'place' ? { who: f.people.slice() } : {}),
      ...(trouble ? { told: mi } : {}),
    },
    reached: stage > a.stage ? stage : 0,
    trouble,
  };
}

/** What the stages reached so far do to one thing, as a multiplier: 1 with none. `done` are aims finished or given up. */
export function lasting(what: Lasting, aims: { k: Kind; stage: number }[]): number {
  let m = 1;
  for (const a of aims) if (AIMS[a.k]?.lasts === what) m += AIMS[a.k].step * a.stage;
  return m;
}

/* ---- the decisions ---- */
type Words = { co: string; people: string; rival: string; month: number; money: (n: number) => string };
type Option = { l: string; fx: Record<string, number>; acctAll?: number; t: string };
export type Card = { title: string; text: string; c: Option[]; learn?: string };
/** The decision that comes with each stage. `w.month` is a month of costs, so a price fits the company. */
export function card(k: Kind, stage: number, w: Words): Card {
  const pay = (share: number) => Math.max(10000, Math.round((w.month * share) / 10000) * 10000),
    m = (share: number) => w.money(pay(share));
  const C: Record<Kind, Card[]> = {
    keep: [
      {
        title: 'They have started sending their friends',
        text: `Half a year without an unhappy customer, and the phone rings with people who were told to call. There are more of them than the support desk has names for.`,
        c: [
          {
            l: 'Take them all now',
            fx: { usersPct: 4, morale: -6 },
            t: 'The desk works through lunch for a month. Every one of them gets an answer.',
          },
          {
            l: `Take them in a queue, and call each one first · ${m(0.1)}`,
            fx: { cash: -pay(0.1), usersPct: 2, hype: 2 },
            t: 'Some wait three weeks. They talk about being called back.',
          },
          {
            l: 'Look after the ones you have',
            fx: { morale: 3, hype: -2 },
            acctAll: 4,
            t: 'The new people are told to try again in spring. Nobody already here notices anything.',
          },
        ],
      },
      {
        title: 'A customer wants it in writing',
        text: `Your oldest account has never had a bad month with ${w.co}. Their new finance head wants that promised in the contract, with money back if it ever happens.`,
        c: [
          {
            l: 'Sign it, for everyone',
            fx: { hype: 6, cash: -pay(0.25) },
            acctAll: 5,
            t: `The promise goes on the website. Two old complaints are paid out under it in the first week.`,
          },
          {
            l: 'Sign it for them alone',
            fx: { morale: -2 },
            acctAll: 2,
            t: 'They frame it. Two other customers hear of it and ask why not them.',
          },
          {
            l: 'Say your record is the promise',
            fx: { hype: -2, morale: 3 },
            acctAll: -3,
            t: 'The finance head writes down that you would not sign. The old contact still sends sweets.',
          },
        ],
      },
      {
        title: `${w.people} who came in the first year are still here`,
        text: 'Somebody on the team counted. Most of the people who bought in the first year still do. Nobody else in the trade can say it, and the trade has noticed.',
        c: [
          {
            l: `Invite them all to one evening · ${m(0.4)}`,
            fx: { cash: -pay(0.4), hype: 8, morale: 5 },
            acctAll: 6,
            t: 'People who have never met stand in a hall comparing the day they signed up.',
          },
          {
            l: 'Put the number on everything you print',
            fx: { hype: 10, morale: -3 },
            t: 'It is the only line in the advert. The support desk now has to keep it true.',
          },
          {
            l: 'Raise prices for people who join from now on',
            fx: { cash: pay(0.5), hype: -4 },
            acctAll: 3,
            t: 'The old customers pay what they always paid. New ones ask why, and are told.',
          },
        ],
      },
    ],
    own: [
      {
        title: 'The bank has stopped calling',
        text: 'Six months in profit. The relationship manager who used to ring every Friday sends a calendar with your logo on it. There is money in the account that nobody is owed.',
        c: [
          {
            l: 'Leave it there',
            fx: { cash: pay(0.1), hype: -2, morale: -2 },
            t: 'It earns a little interest. Two people ask why the chairs are still broken.',
          },
          {
            l: `Pay every supplier early · ${m(0.3)}`,
            fx: { cash: -pay(0.3), morale: 2, hype: 3 },
            t: 'Three of them call to check it is not a mistake.',
          },
          {
            l: `Share some of it with the team · ${m(0.4)}`,
            fx: { cash: -pay(0.4), morale: 9 },
            t: 'It arrives on a Tuesday with no explanation. By Wednesday everybody has one.',
          },
        ],
      },
      {
        title: 'Investors who said no are saying yes',
        text: `More than a year of living on what ${w.co} earns. Two funds that passed on you have written. They would like to put money into a company that does not need it.`,
        c: [
          {
            l: 'Turn them down in public',
            fx: { hype: 7, morale: 2, usersPct: -1 },
            t: 'The post is shared a great deal. A customer wonders whether you can afford to grow with them.',
          },
          {
            l: 'Have lunch, and sign nothing',
            fx: { hype: -1, morale: -2 },
            acctAll: 2,
            t: 'They tell you which of your competitors is running out of money. The team hears there was a lunch.',
          },
          {
            l: `Ask them to send customers and keep the money · ${m(0.1)}`,
            fx: { cash: -pay(0.1), usersPct: 2, morale: -3 },
            t: 'They send four companies their way. Each one wants special treatment.',
          },
        ],
      },
      {
        title: 'You could run for two years without a sale',
        text: 'Your accountant says it twice. Nobody you started out with is in this position. The question is what a company does when it does not have to do anything.',
        c: [
          {
            l: `Buy the building · ${m(1)}`,
            fx: { cash: -pay(1), morale: 8, hype: 3 },
            t: 'The landlord hands over the keys he has been asking about for years.',
          },
          {
            l: 'Cut prices, because you can',
            fx: { cash: -pay(0.5), usersPct: 5, hype: 2 },
            t: `${w.rival || 'The nearest rival'} cannot follow, and says so to anyone who will listen.`,
          },
          {
            l: 'Change nothing',
            fx: { morale: -4, cash: pay(0.3) },
            t: 'The money grows. Two good people say they came here to build something.',
          },
        ],
      },
    ],
    place: [
      {
        title: 'Nobody has left in half a year',
        text: 'The desk by the door that always had a leaving cake on it has a plant on it now. People from other companies have started asking your team, quietly, what it is like.',
        c: [
          {
            l: 'Let them bring their friends in',
            fx: { morale: 4, cash: -pay(0.15) },
            t: 'Five people join on the word of somebody they used to sit next to.',
          },
          {
            l: 'Ask for a little more from a happy team',
            fx: { usersPct: 3, morale: -7 },
            t: 'They do it. One of them writes the date on the wall.',
          },
          {
            l: 'Say nothing and keep going',
            fx: { hype: -1, morale: 1 },
            t: 'The plant needs water. Somebody makes a list.',
          },
        ],
      },
      {
        title: 'They want to choose their own hours',
        text: 'More than a year with the same faces. They have a proposal, written down, with a table: everybody picks their own hours, and customers see no difference.',
        c: [
          {
            l: 'Try it for everybody',
            fx: { morale: 9, usersPct: -2 },
            acctAll: -2,
            t: 'Mondays are strange for a while. Two customers learn who to call before ten.',
          },
          {
            l: 'Everybody except the people customers talk to',
            fx: { morale: 2 },
            acctAll: 1,
            t: 'The support desk reads the word “except” several times.',
          },
          {
            l: `No, and here is a raise · ${m(0.35)}`,
            fx: { cash: -pay(0.35), morale: 4 },
            t: 'They take it. The table stays on the shared drive.',
          },
        ],
      },
      {
        title: 'Your first hire has been here longer than anyone stays',
        text: 'People in the trade now list the two places they would work, and this is one of them. Your longest-serving people are asking what comes after this.',
        c: [
          {
            l: `Give them a share of the company’s profit · ${m(0.6)}`,
            fx: { cash: -pay(0.6), morale: 10, hype: 3 },
            t: 'One of them brings his parents to see the office.',
          },
          {
            l: 'Put them in charge of training everyone else',
            fx: { morale: 4, usersPct: -1, hype: 3 },
            t: 'The new people learn fast. The old people do less of what they were best at.',
          },
          {
            l: 'Help them start companies of their own',
            fx: { hype: 8, morale: -5 },
            t: 'Two go, with your blessing and your phone number. Their desks are very tidy.',
          },
        ],
      },
    ],
    craft: [
      {
        title: 'Somebody has taken yours apart to see how it works',
        text: `A video shows a stranger going through what ${w.co} makes, piece by piece, and stopping at a detail nobody was meant to notice. A great many people have watched it.`,
        c: [
          {
            l: 'Answer every question in public',
            fx: { hype: 7, morale: -2 },
            t: `Your people are online until midnight. So is ${w.rival || 'a rival'}, taking notes.`,
          },
          {
            l: `Fix the one thing he did not like · ${m(0.2)}`,
            fx: { cash: -pay(0.2), morale: 4, hype: 2 },
            t: 'It takes three weeks. He makes a second video, eleven seconds long.',
          },
          {
            l: 'Keep working',
            fx: { morale: 2, hype: -2 },
            t: 'The comments ask whether anybody from the company has seen it.',
          },
        ],
      },
      {
        title: 'A good enough version would sell twice as fast',
        text: 'The plan has been on the table for a month: the same thing, plainer, ready by the end of the quarter. The people who would make it do not want to put the name on it.',
        c: [
          {
            l: 'Make the plain one',
            fx: { usersPct: 5, morale: -6, hype: -2 },
            t: 'It sells. In the workshop they call it “the other one”.',
          },
          {
            l: 'Make it under a different name',
            fx: { usersPct: 2, cash: -pay(0.3) },
            t: 'It takes a week for somebody to work out who makes it.',
          },
          {
            l: 'Tear the plan up',
            fx: { morale: 7, usersPct: -1 },
            t: 'The quarter is slow. Nobody in the workshop goes home early.',
          },
        ],
      },
      {
        title: 'They teach yours in a classroom now',
        text: `A college has asked to use ${w.co} as the example. Students will be shown how it is done by people who have never met you.`,
        c: [
          {
            l: 'Give them everything, drawings and all',
            fx: { hype: 10, usersPct: -2 },
            t: 'Some of those students will work for you. Some will work for somebody else.',
          },
          {
            l: `Send your own people to teach it · ${m(0.3)}`,
            fx: { cash: -pay(0.3), morale: 6, hype: 4 },
            t: 'Your quietest engineer turns out to be very good in front of a room.',
          },
          {
            l: 'Say no',
            fx: { morale: -3 },
            acctAll: 2,
            t: 'They use the company down the road. A customer is glad to hear you kept it to yourself.',
          },
        ],
      },
    ],
    reach: [
      {
        title: 'The second city has its own way of doing it',
        text: 'The branch has dropped two of your rules and made up three of its own. Its numbers are good. People at the head office have noticed the rules, and not the numbers.',
        c: [
          {
            l: 'One company, one way',
            fx: { morale: -5, hype: 2 },
            acctAll: 3,
            t: 'The manual goes out by courier. The branch manager reads it standing up.',
          },
          {
            l: 'Let every branch decide for itself',
            fx: { morale: 5, hype: -3 },
            acctAll: -2,
            t: 'Customers who move between cities notice that it is not quite the same.',
          },
          {
            l: `Bring everybody together for a week · ${m(0.35)}`,
            fx: { cash: -pay(0.35), morale: 6 },
            t: 'They argue until Wednesday. On Friday there are four rules.',
          },
        ],
      },
      {
        title: 'Half the company has never met the founder',
        text: 'You counted on the flight home. Most of the people who work for you have seen you only on a screen. In the newest branch somebody asked whether you were real.',
        c: [
          {
            l: 'Spend the next months on the road',
            fx: { morale: 8, usersPct: -2 },
            t: 'You learn forty names a week. At head office three decisions wait for you to land.',
          },
          {
            l: 'Make the branch managers the face of it',
            fx: { morale: -2, hype: 4 },
            t: 'Their photographs go up. Yours comes down in two cities.',
          },
          {
            l: `Film it and send it round · ${m(0.2)}`,
            fx: { cash: -pay(0.2), morale: 2, hype: 2 },
            t: 'It is a good film. People ask who did the lighting.',
          },
        ],
      },
      {
        title: 'A town too small for you has written a letter',
        text: `Two hundred signatures, collected at a bus stand, asking ${w.co} to open there. It would lose money for years. The other cities would not notice.`,
        c: [
          {
            l: `Open there · ${m(0.7)}`,
            fx: { cash: -pay(0.7), hype: 10, morale: 5 },
            t: 'The whole town comes to the opening. You shake hands until it is dark.',
          },
          {
            l: 'Serve it from the nearest branch',
            fx: { usersPct: 2, morale: -4 },
            t: 'It is ninety minutes each way. The same two people always end up driving.',
          },
          {
            l: 'Write back, and say why not',
            fx: { hype: -3, morale: 1, cash: pay(0.1) },
            t: 'They pin your letter up at the bus stand, next to theirs.',
          },
        ],
      },
    ],
  };
  return C[k][Math.max(1, Math.min(3, stage)) - 1];
}
/** Three bad months in a row: the one time a year the founder is asked about it. */
export function troubleCard(k: Kind, why: string, w: Words): Card {
  const pay = Math.max(10000, Math.round((w.month * 0.3) / 10000) * 10000);
  return {
    title: `“${AIMS[k].n}” is slipping`,
    text: `Three months now that ${w.co} has not been what you said it would be. ${why} The team has noticed that nobody mentions it in meetings any more.`,
    c: [
      {
        l: `Put money and people on it · ${w.money(pay)}`,
        fx: { cash: -pay, morale: 5, usersPct: -1 },
        t: 'Two people are taken off new work. It is on every agenda again.',
      },
      {
        l: 'Say it out loud, and say it is late',
        fx: { morale: 2, hype: -4 },
        t: 'You say it to everybody at once. Somebody outside hears it too.',
      },
      {
        l: 'Let the month pass',
        fx: { morale: -4, usersPct: 1 },
        t: 'The work that was going to be dropped gets done.',
      },
    ],
  };
}
