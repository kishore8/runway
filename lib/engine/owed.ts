/*
 * Promises made in words on a card, and the day they come due.
 *
 * The decision audit (docs/decision-audit.md) found options whose own text says something lasts ("They sign on your
 * promise, with a clause to leave if you miss it") after which the game never came back. A promise the game forgets
 * teaches that promises are free.
 *
 * An option, or the outcome of one, can now carry `owe: { months, k }`. That many months later the card named `k`
 * here is put in front of the founder. It is by rule, not by roll: the same promise comes due in the same month
 * every time. The card is looked up here when it is due, so a save holds only the key, the month and, where a
 * price was agreed, the price: `off` is the discount the customer signed at, in percent (0 = the full price).
 *
 * The terms are kept because a renewal can change them. A contract signed at 12% off and later renewed at the full
 * price is, two years on, a contract at the full price: the card that comes due says so and offers what follows from
 * that (it used to say "12% off" whatever had been agreed since). See `card()`.
 *
 * Each card states what was agreed, what it costs to keep and what happens if it is not kept. None says which to pick.
 */
/** `off`: the discount agreed, in percent. `who`: 'large' when the contract is with a large customer that is not the
    biggest one (a deal won on the day); absent, it is the biggest customer. */
export type Owe = { months: number; k: string; off?: number; who?: string };

export const OWED: Record<string, any> = {
  /* "A European chain wants security proof" → "Promise the audit next year" */
  audit: {
    title: 'The German chain asks for the audit you promised',
    text: 'A year ago a chain of forty stores signed on your promise of a SOC 2 audit, with a clause to leave if it was missed. Their security team has written to ask where it is. The audit still takes months and costs about $30,000.',
    c: [
      {
        l: 'Start the audit now (about $30,000)',
        fx: { cash: -2500000 },
        t: 'Four months of paperwork, a year late. They stay.',
      },
      {
        l: 'Ask them for six more months',
        odds: 0.4,
        win: { fx: {}, owe: { months: 6, k: 'auditLast' }, t: 'They agree in writing: six months, and no more.' },
        lose: { fx: { usersPct: -2, hype: -2 }, t: 'They use the clause and leave. Their partners hear why.' },
      },
      { l: 'Tell them it is not coming', fx: { usersPct: -2, hype: -1 }, t: 'They use the clause and leave.' },
    ],
  },
  auditLast: {
    title: 'The six months you asked the German chain for are up',
    text: 'They gave you six more months for the SOC 2 audit, in writing, and no more. Today is the day. The audit costs about $30,000.',
    c: [
      {
        l: 'Start the audit now (about $30,000)',
        fx: { cash: -2500000 },
        t: 'It is under way. They stay, and do not forget how long it took.',
      },
      {
        l: 'Tell them it is not coming',
        fx: { usersPct: -2, hype: -2 },
        t: 'They use the clause and leave. Their partners hear why.',
      },
    ],
  },
  /* "Your biggest customer threatens to leave" → "Offer a 12% discount for a 2-year contract" */
  term: {
    title: 'The two-year contract with your biggest customer is up',
    text: 'Two years ago they signed for two years at 12% off. The term ends this month, and they have asked what the price will be from here.',
    c: [
      {
        l: 'Two more years at the same 12% off',
        fx: { hype: 1 },
        owe: { months: 24, k: 'term', off: 12 },
        t: 'They sign again. The discount is now what they pay.',
      },
      {
        l: 'Two more years at the full price',
        odds: 0.5,
        win: { fx: { cashPct: 3 }, owe: { months: 24, k: 'term', off: 0 }, t: 'They stay, at the full price.' },
        lose: { fx: { usersPct: -8, cashPct: -4 }, t: 'They move to a rival who matched the old price.' },
      },
      {
        l: 'No contract: month to month at the full price',
        fx: { cashPct: 1, morale: -2 },
        t: 'They stay for now, free to go in any month. Sales watches the account every week.',
      },
    ],
  },
  /* The same contract, once it has been renewed at the full price. Reached through `card()`, never owed by name. */
  termFull: {
    title: 'The two-year contract with your biggest customer is up',
    text: 'Two years ago they renewed for two years at the full price. The term ends this month, and they have asked what the price will be from here.',
    c: [
      {
        l: 'Two more years at the full price',
        fx: { hype: 1 },
        owe: { months: 24, k: 'term', off: 0 },
        t: 'They sign again, at the price they have been paying.',
      },
      {
        l: 'Two more years at 12% off, for every team of theirs',
        fx: { usersPct: 2, cashPct: -2 },
        owe: { months: 24, k: 'term', off: 12 },
        t: 'The teams that were holding back come onto it. The discount is now what they pay.',
      },
      {
        l: 'No contract: month to month at the full price',
        fx: { cashPct: 1, morale: -2 },
        t: 'They stay for now, free to go in any month. Sales watches the account every week.',
      },
    ],
  },
};

/** What is waiting, as the save holds it. */
export type Waiting = { at: number; k: string; off?: number; who?: string };
/** Record a promise, with the price agreed where there is one. */
export const owe = (list: Waiting[] | undefined, o: Owe, mi: number): Waiting[] => [
  ...(list || []),
  { at: mi + o.months, k: o.k, ...(typeof o.off === 'number' ? { off: o.off } : {}), ...(o.who ? { who: o.who } : {}) },
];
/** The card for what is waiting, by the terms that were agreed. A contract with no price recorded (the first signing,
    and any save from before prices were kept) is the 12% contract every one of them began as. */
export function card(w: Waiting): any {
  if (w.k === 'term') return contract(w);
  return OWED[w.k];
}
/* A two-year contract at whatever was agreed, with whoever agreed it. The two cards above are written for the biggest
   customer at 12% off and at the full price; a contract at another discount (15% on the day a big customer decided,
   7% after a counter-offer) or with another large customer is the same card with those words changed, and every
   renewal on it carries the same customer and its own price forward. */
function contract(w: Waiting): any {
  const off = w.off ?? 12,
    large = w.who === 'large',
    base = off === 0 ? OWED.termFull : OWED.term;
  if (!large && (off === 0 || off === 12)) return base;
  const words = (s: string) => {
    const t = off === 0 ? s : s.replace(/12% off/g, off + '% off');
    return large ? t.replace('your biggest customer', 'a large customer') : t;
  };
  const price = (o: any) =>
    o && o.k === 'term'
      ? { ...o, ...(off !== 0 && o.off === 12 ? { off } : {}), ...(large ? { who: 'large' } : {}) }
      : o;
  const side = (x: any) =>
    x ? { ...x, ...(x.t ? { t: words(x.t) } : {}), ...(x.owe ? { owe: price(x.owe) } : {}) } : x;
  return {
    ...base,
    title: words(base.title),
    text: words(base.text),
    c: base.c.map((c: any) => ({
      ...side(c),
      l: words(c.l),
      ...(c.win ? { win: side(c.win) } : {}),
      ...(c.lose ? { lose: side(c.lose) } : {}),
    })),
  };
}
/** Split what is waiting into what is due this month and what is not. Unknown keys (a card since removed) are dropped. */
export function due(list: Waiting[] | undefined, mi: number): { now: any[]; later: Waiting[] } {
  const all = list || [];
  return { now: all.filter((x) => mi >= x.at && card(x)).map((x) => card(x)), later: all.filter((x) => mi < x.at) };
}
