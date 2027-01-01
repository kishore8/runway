/* A card that has come before.

   In a long game the same few cards came round every year or two in the same words with the same answers, as if nobody
   in the company remembered: from the sixth year half of what a founder was asked had been asked before. The first time
   a card comes it is as it always was. When it comes again it is about the last time: what the founder said then, who
   remembers it, and a different decision.

   Only the cards measured to come back most. What the card does on the day (customers gone, costs up) is not here and is
   the same every time. An answer costs about what the first card's answers cost: a card that comes again is not a present
   (the first sizes were kinder, and 1,020 paired games showed it). Words, options and sizes only; core.ts, the board and the rival's tricks ask for them. */

export type Kind = 'reg' | 'rival' | 'slump' | 'story' | 'stall';
/** What was answered last time: how many times it has come, the month, and the words on the button. */
export type Before = { n: number; at: number; l: string };
export type Words = {
  co: string;
  rival: string;
  people: string;
  money: (n: number) => string;
  /** so many months of the company's revenue, as a cost */
  spend: (months: number) => number;
  /** the founder's answer last time came so long ago, in words */
  ago: string;
};
type Opt = {
  l: string;
  fx?: Record<string, number | undefined>;
  t?: string;
  odds?: number;
  win?: any;
  lose?: any;
  board?: number;
  bp?: string;
  turf?: any;
};
export type Again = { title: string; text: string; c: Opt[] };

const Up = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const clean = (l: string) =>
  l
    .replace(/\s*\([^()]*\d[^()]*\)\s*$/, '')
    .replace(/\s*·\s*[^·]*\d[^·]*$/, '')
    .trim();
const V: Record<Kind, ((w: Words, said: string) => Again)[]> = {
  reg: [
    (w, said) => ({
      title: 'The rule you dealt with has a second part',
      text: `${Up(w.ago)} a new rule came in and you said “${said}”. The second part starts now, and costs are up again. The officer who wrote it is asking companies what would work, and has room for one more at the table.`,
      c: [
        {
          l: 'Go and help write it',
          fx: { cash: -w.spend(0.6), morale: -4, usersPct: -2, opsPct: -4 },
          t: 'Six meetings in a room with one window. Two of the forms turn out to be the same form.',
        },
        {
          l: 'Share a compliance team with two smaller companies',
          fx: { opsPct: -6, hype: -5, usersPct: -3 },
          t: 'It costs a third each. It also means two other companies know what you were missing.',
        },
        {
          l: 'Pay for the whole thing now and be done',
          fx: { cash: -w.spend(1.6), usersPct: 1 },
          t: 'It is finished in May. Everybody else is still asking what it means.',
        },
      ],
    }),
    (w, said) => ({
      title: 'An inspector asks for the file from last time',
      text: `“${said}”: that was your answer ${w.ago}. Now there is one more requirement, and the inspector would like to see how the last one was met before explaining this one.`,
      c: [
        {
          l: 'Hand over everything, gaps included',
          fx: { cash: -w.spend(1.1), morale: 1 },
          t: 'She finds three things. She writes down that you showed her where they were.',
        },
        {
          l: 'Ask for a month, and use it',
          fx: { cash: -w.spend(0.3), usersPct: -4, morale: -3, opsPct: -3 },
          t: 'Nothing new ships. The file is handed over in a box with a label on it.',
        },
        {
          l: 'Send the lawyer with what is ready',
          odds: 0.5,
          win: { fx: { hype: 2 }, t: 'The lawyer is back before lunch. Nobody asks for page nine.' },
          lose: { fx: { cash: -w.spend(2.5), hype: -8 }, t: 'They ask for page nine.' },
        },
      ],
    }),
  ],
  rival: [
    (w, said) => ({
      title: 'The cheap competitor from last time is short of money',
      text: `${Up(w.ago)} a newly funded company gave your product away and you said “${said}”. Another one is doing it now. The first one has stopped paying its suppliers, and its people are sending you their CVs.`,
      c: [
        {
          l: 'Hire the five who know the customers',
          fx: { cash: -w.spend(1.5), usersPct: 5, morale: -3 },
          t: 'They arrive with a list of names. Your own people notice what they are paid.',
        },
        {
          l: 'Write to every customer it is about to let down',
          fx: { usersPct: 1, hype: -6 },
          t: 'Some come. A reporter asks whether you wrote to them before or after the rumour.',
        },
        {
          l: 'Leave them to it, and keep your own house in order',
          fx: { morale: 2, usersPct: -5 },
          t: 'You say no to all five CVs yourself. Their customers go to whoever rang first.',
        },
      ],
    }),
    (w, said) => ({
      title: 'Another company is giving it away',
      text: `It is the same offer with a different name on it. Last time, ${w.ago}, your answer was “${said}”. Your sales people have already asked whether it is the answer again.`,
      c: [
        {
          l: 'Give your longest customers two years at today’s price',
          fx: { usersPct: 5, cash: -w.spend(1.6) },
          t: 'They sign in a week. You have sold two years of price rises to keep them.',
        },
        {
          l: 'Tell people what half price leaves out',
          fx: { hype: 2, usersPct: -5 },
          t: 'It is the most read thing you have ever written. It is mostly read by people who stay anyway.',
        },
        {
          l: 'Make a smaller, cheaper one of your own',
          fx: { usersPct: 2, morale: -6 },
          t: 'It takes the team five weeks. Some of your own customers move down to it.',
        },
      ],
    }),
  ],
  slump: [
    (w, said) => ({
      title: 'Customers are asking for last time’s terms',
      text: `Budgets are being cut again. ${Up(w.ago)} you said “${said}”, and your customers remember how that went for them. Three of the larger ones have asked, in almost the same words, for whatever they had then.`,
      c: [
        {
          l: 'Let them pay quarterly instead of up front',
          fx: { cash: -w.spend(1.2), usersPct: 3 },
          t: 'Nobody leaves. The bank account looks as though somebody did.',
        },
        {
          l: 'Keep the terms, and lend them your people',
          fx: { morale: -7, usersPct: 2 },
          t: 'Two of your team spend a month in other people’s offices. It is noticed on both sides.',
        },
        {
          l: 'Say no, and help them buy less',
          fx: { usersPct: -4, hype: 2 },
          t: 'They buy less. One of them tells a conference that you were the only one who said so.',
        },
      ],
    }),
    (w, said) => ({
      title: 'A slow year, and your people have seen one before',
      text: `The market is slowing. The ones who were here ${w.ago} remember “${said}” and are watching your door. The ones who were not are asking them about it.`,
      c: [
        {
          l: 'Four-day weeks for everyone until it turns',
          fx: { opsPct: -5, morale: -5, usersPct: -2 },
          t: 'Fridays are quiet. Somebody in accounts learns to sail.',
        },
        {
          l: 'Say that nobody goes, and stop hiring',
          fx: { morale: 3, hype: -4 },
          t: 'You say it standing on a chair. The plan for next year gets shorter that evening.',
        },
        {
          l: 'Spend while the others are not',
          fx: { cash: -w.spend(1.2), hype: 4 },
          t: 'Advertising is cheap when nobody is buying it. So, it turns out, are customers.',
        },
      ],
    }),
  ],
  story: [
    (w, said) => ({
      title: 'The customer from the bad story is back',
      text: `${Up(w.ago)} a story about one terrible day went everywhere and you said “${said}”. The same customer has had another one. This time a reporter called before it was posted, and ${w.rival} has offered to comment.`,
      c: [
        {
          l: 'Ring the customer yourself, tonight',
          fx: { hype: -3, morale: -2 },
          turf: { f: 'service', v: 6 },
          t: 'You talk for an hour. The piece runs, with a last paragraph that was not in the first version.',
        },
        {
          l: 'Give the reporter the whole record',
          odds: 0.5,
          win: {
            fx: { hype: 7 },
            turf: { f: 'name', v: 7 },
            t: 'It is a duller story with the dates in it. It is moved to page eleven.',
          },
          lose: {
            fx: { hype: -9 },
            turf: { f: 'name', v: -7 },
            t: 'The dates are worse than you remembered. They print them as a table.',
          },
        },
        {
          l: 'Pay them back for both days and close the account',
          fx: { usersPct: -3, cash: -w.spend(0.1) },
          turf: { f: 'name', v: 2 },
          t: 'It is quiet by Friday. Your support people ask who else can have that.',
        },
      ],
    }),
    (w, said) => ({
      title: 'Somebody has put your bad days in one list',
      text: `A page with every complaint about ${w.co} in date order is going round. It includes the one ${w.ago}, and under it, your answer: “${said}”. It is fair, and it is long.`,
      c: [
        {
          l: 'Publish your own list, with what was fixed',
          fx: { hype: -4, morale: 3 },
          turf: { f: 'service', v: 7 },
          t: 'Yours is longer. That is what people talk about.',
        },
        {
          l: 'Fix the three that come up most before saying anything',
          fx: { usersPct: -3, morale: -3 },
          turf: { f: 'product', v: 7 },
          t: 'Five weeks of silence. Then somebody adds a line to the page that says “fixed”.',
        },
        {
          l: 'Invite whoever wrote it to come in',
          odds: 0.5,
          win: {
            fx: { hype: 6 },
            turf: { f: 'name', v: 6 },
            t: 'She brings a colleague and a printout. She leaves with a job offer and declines it politely.',
          },
          lose: {
            fx: { hype: -7 },
            turf: { f: 'name', v: -6 },
            t: 'She writes about the visit too. It is the last entry on the page, for now.',
          },
        },
      ],
    }),
  ],
  stall: [
    (w, said) => ({
      title: 'Quarterly board meeting: the same question',
      text: `Growth has stopped again. ${Up(w.ago)} it was on this table and you said “${said}”. Somebody has brought the minutes.`,
      c: [
        {
          l: 'Give them a date, and your name next to it',
          fx: { morale: -5, hype: 3 },
          board: 2,
          bp: 'growth',
          t: 'It goes in the minutes in bold. The sales team hears the date before you have told them.',
        },
        {
          l: 'Go through the costs with them line by line',
          fx: { opsPct: -5, morale: -4, usersPct: -2 },
          board: 3,
          bp: 'profit',
          t: 'Four hours. A director asks what the plants cost, and then whether they are real.',
        },
        {
          l: 'Tell them this may be the right size for it',
          fx: { morale: 4, hype: -3 },
          board: -5,
          t: 'Nobody speaks. Then somebody asks what it earns at this size, which is a different meeting.',
        },
      ],
    }),
    (w, said) => ({
      title: 'Quarterly board meeting: whose turn to speak',
      text: `Revenue is where it was. The last answer, ${w.ago}, was “${said}”. One director thinks it was right and was not done for long enough. Another thinks it was never going to work. They would both like you to say which.`,
      c: [
        {
          l: 'Do the same again, for twice as long',
          fx: { morale: 3, usersPct: -2 },
          board: -4,
          bp: 'growth',
          t: 'One director closes her folder. The other underlines something.',
        },
        {
          l: 'Put everything into the part that is still growing',
          fx: { usersPct: -4, opsPct: -6 },
          board: 3,
          t: 'Two products are switched off by the end of the month. One of them had a fan club.',
        },
        {
          l: 'Ask them to put in more, or to stop asking',
          odds: 0.45,
          win: { fx: { hype: 5 }, t: 'They look at each other. Then one of them asks how much.' },
          lose: {
            fx: { hype: -4, morale: -3 },
            t: 'They look at each other. The next meeting is moved forward a month.',
          },
          board: -2,
        },
      ],
    }),
  ],
};
/** The card for the second time and after; null the first time, when it is the card it always was. */
export function again(k: Kind, before: Before | undefined, w: Words): Again | null {
  if (!before || before.n < 1 || !before.l) return null;
  return V[k][(before.n - 1) % V[k].length](w, clean(before.l));
}
/** Every version, for the checks. */
export const all = (w: Words, said: string) =>
  (Object.keys(V) as Kind[]).flatMap((k) => V[k].map((f, i) => ({ k, i, card: f(w, said) })));
const NUM = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** How long ago, in words that fit inside a sentence. */
export const agoWords = (months: number): string =>
  months < 2
    ? 'last month'
    : months < 12
      ? `${NUM[months] || months} months ago`
      : months < 24
        ? 'last year'
        : `${NUM[Math.floor(months / 12)] || Math.floor(months / 12)} years ago`;
