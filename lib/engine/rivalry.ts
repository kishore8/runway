/* What stands between the founder and their main rival: agreements they can keep for years, and what each side did
   with the last one.

   A rival learned the founder's habits and came back at them (systems/rivals.ts), and nothing the founder did could
   change how the two companies stood to each other. Now the founder can ask for one of three agreements. The rival
   answers from what kind of company it is and how the founder kept the last one. A year kept counts, for good: it
   makes the next one easier and, in the end, a price for the company. One broken counts longer.

   The rival can break one too, and never out of nowhere: it does it when the founder looks weak, and it goes quiet a
   month before. Rules and words only; the game is read in systems/rivalry.ts. Sizes are first guesses. None of the
   three is about prices: two companies agreeing what to charge is against the law in every country the game is in. */

export type Kind = 'truce' | 'share' | 'refer';
export const KINDS: Kind[] = ['truce', 'share', 'refer'];
export const isKind = (k: any): k is Kind => KINDS.includes(k);
export type Style = 'cutter' | 'copycat' | 'deep' | 'poacher';
export type Pact = { k: Kind; at: number; until: number; /** the month they went quiet */ quiet?: number };
export type Between = {
  with: string;
  kept: number;
  /** ended early by the founder */
  broke: number;
  /** the month of the last of those */
  brokeAt?: number;
  /** ended early by them */
  theirs: number;
  /** what happened, newest first */
  log: { mi: number; t: string }[];
  pact?: Pact;
  /** the last answer, when it was no */
  no?: { k: Kind; at: number; why: string };
};
/** Before this month there is nobody to talk to; after a no, they are not asked again for this long. */
export const FROM = 12,
  WAIT = 4,
  FADES = 24,
  YEAR = 12;

export const PACTS: Record<
  Kind,
  { n: string; line: string; binds: string; costs: string; gives: string; wordless: string }
> = {
  truce: {
    n: 'Leave each other’s name out of it',
    line: 'Neither company runs a campaign about the other for a year.',
    binds: 'You stop telling people why you are better than them',
    costs: 'Hype falls by 1 a month, and they grow a little faster with nobody answering them',
    gives: 'No price cuts aimed at you, no campaigns built on your habits, and no new plans against you',
    wordless: 'the promise to leave each other’s name out of it',
  },
  share: {
    n: 'Share what customers never see',
    line: 'One yard, one test bench, one contract for what both companies buy.',
    binds: 'Their people are in and out of a place you pay half of',
    costs: 'They save what you save, and grow stronger on it every month',
    gives: 'Your running costs are 2% lower',
    wordless: 'the shared contract',
  },
  refer: {
    n: 'Send each other the customers you cannot serve',
    line: 'A customer who is wrong for one of you hears the other one’s name.',
    binds: 'Your own people say their name out loud',
    costs: 'They have another number to call: for every 100 customers who would have left, 103 do',
    gives: 'Marketing brings 4% more customers',
    wordless: 'the arrangement over customers',
  },
};
/** What the agreement running now does to one of the company's figures; 1 for everything else. */
export const worth = (what: string, p?: Pact): number =>
  p?.k === 'share' && what === 'costs'
    ? 0.98
    : p?.k === 'refer'
      ? what === 'leads'
        ? 1.04
        : what === 'churn'
          ? 1.03
          : 1
      : 1;
/** How much stronger the rival gets in a month of it. */
export const grows = (k: Kind) => ({ truce: 0.004, share: 0.006, refer: 0.002 })[k];

/** What each kind of company will not sign with somebody it does not know. */
const SHY: Record<Style, { k: Kind; why: string } | null> = {
  cutter: {
    k: 'truce',
    why: 'Being cheaper than you is what their advertising says. Without your name in it there is not much left.',
  },
  deep: {
    k: 'share',
    why: 'They have the money to pay for their own, and their investors like to see it standing there.',
  },
  poacher: { k: 'refer', why: 'They would be glad of your customers. They were less clear about sending you theirs.' },
  copycat: null,
};
/** Their answer, and the reason they give. The same question in the same month always gets the same answer. */
export function answer(k: Kind, style: Style, b: Between, mi: number): { yes: boolean; why: string } {
  // a broken one is held against the founder for two years, unless more have been kept than broken
  if (b.broke > b.kept && mi - (b.brokeAt ?? -99) < FADES)
    return {
      yes: false,
      why: 'You ended the last one early. They would want to see somebody else’s signature next to yours.',
    };
  const shy = SHY[style];
  if (shy && shy.k === k && b.kept < 1) return { yes: false, why: shy.why };
  return { yes: true, why: '' };
}
export const fresh = (name: string): Between => ({ with: name, kept: 0, broke: 0, theirs: 0, log: [] });
export const noted = (b: Between, mi: number, t: string): Between => ({ ...b, log: [{ mi, t }, ...b.log].slice(0, 8) });

/** What makes the founder look weak from outside. Empty when nothing does. */
export type Seen = {
  morale: number;
  runway: number | null;
  /** months in a row below the service customers were promised */ misses: number;
};
export const weak = (s: Seen): string =>
  s.runway != null && s.runway < 6
    ? 'people can see you have less than six months of money'
    : s.morale < 40
      ? 'your people are telling other people how it is'
      : s.misses >= 2
        ? 'your customers are complaining where everybody can read it'
        : '';
/** One month of it: nothing, the rival goes quiet, speaks again, breaks it, or the year is up. A copycat never breaks one. */
export function month(
  p: Pact,
  style: Style,
  seen: string,
  mi: number,
): { pact?: Pact; did: '' | 'quiet' | 'back' | 'broke' | 'kept' } {
  if (mi >= p.until) return { did: 'kept' };
  const turns = style !== 'copycat' && !!seen;
  if (turns && p.quiet != null && mi - p.quiet >= 2) return { did: 'broke' };
  if (turns && p.quiet == null) return { pact: { ...p, quiet: mi }, did: 'quiet' };
  if (!turns && p.quiet != null) {
    const { quiet: _, ...rest } = p;
    return { pact: rest, did: 'back' };
  }
  return { pact: p, did: '' };
}
/** What years kept and broken do to a price for the company: a share of the asking price, and points on their answer. */
export const price = (b?: Between) => (b ? 1 - 0.05 * Math.min(3, b.kept) + 0.1 * Math.min(2, b.broke) : 1);
export const ear = (b?: Between) => (b ? 0.05 * Math.min(3, b.kept) - 0.1 * Math.min(2, b.broke) : 0);

/* ---- the two decisions it can bring ---- */
type W = { r: string; boss: string; co: string; people: string; money: (n: number) => string; month: number };
export function keptCard(k: Kind, n: number, w: W) {
  const pay = Math.max(10000, Math.round((w.month * 0.1) / 10000) * 10000);
  return {
    title: n === 1 ? `A year with ${w.r}` : `${n} years kept with ${w.r}`,
    why: `Why now: twelve months of ${PACTS[k].wordless}, and neither side broke it.`,
    text: `The year is up and both companies are still standing by it. ${w.boss} sends a short message: “Nobody here thought you would. Dinner?” It ends here unless you ask for another.`,
    c: [
      {
        l: `Go to dinner, and take the people who made it work · ${w.money(pay)}`,
        fx: { cash: -pay, morale: 4 },
        t: 'It is a long table. Two of them turn out to have gone to the same school.',
      },
      {
        l: 'Say so in public',
        fx: { hype: 5, morale: -2 },
        t: 'It reads well. Your sales people ask whose side you are on.',
      },
      {
        l: 'Send a polite answer and go back to work',
        fx: { morale: 1, hype: -1 },
        t: `${w.boss} replies with a thumb. Somebody in ${w.co} keeps the message.`,
      },
    ],
  };
}
export function brokeCard(k: Kind, seen: string, w: W) {
  const pay = Math.max(20000, Math.round((w.month * 0.2) / 10000) * 10000);
  return {
    title: `${w.r} has ended it`,
    why: `Why now: they went quiet two months ago, and ${seen}.`,
    text: `${w.r} is out of ${PACTS[k].wordless}, months before the year was up. ${w.boss} did not call. Your people found out from a customer.`,
    c: [
      {
        l: 'Tell everyone what they did',
        fx: { hype: 5, morale: -3 },
        t: 'It travels. So does the question of why they thought they could.',
      },
      {
        l: `Make good what it cost the ${w.people} caught in it · ${w.money(pay)}`,
        fx: { cash: -pay, usersPct: 2 },
        t: 'None of it was your doing. They remember who rang.',
      },
      {
        l: 'Say nothing, and tell your own people why',
        fx: { morale: 4, hype: -3 },
        t: 'You explain it standing up, in the canteen. Outside, only their side is told.',
      },
    ],
  };
}
