/*
 * Customers you can look at.
 *
 * Two lists, in the building where customers are looked after. The key customers by name: each opens to what they are
 * worth, how they feel and why, what they care about most, what they have asked for, and when their contract comes up
 * (`accountsInfo()`, from lib/engine/accounts.ts). And the customers who have a problem now: how many are waiting,
 * what support hears, and, once somebody has asked them, what they said (`customerTrouble()` in
 * lib/engine/systems/fortnight.ts).
 *
 * It says what is so and never what to do about it. Words and layout only; nothing here can be pressed but the
 * names. Styles: `.cust` and `.trouble` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
export type Customer = {
  id: string;
  n: string;
  sat: number;
  rev: number;
  share: number;
  why: string;
  /** what they have asked the company to build, in words, or '' */
  asks: string;
  care: string;
  /** months with the company, and months until the contract comes up */
  months: number;
  due: number;
  /** inside a signed term, at the price it was signed at */
  fixed: boolean;
  deals: number;
  last: string;
  notices: number;
};
export type Trouble = {
  open: number;
  cases: string;
  who: string;
  symptom: string;
  from: string;
  heard: { from: string; text: string } | null;
  pilot: boolean;
  fixed: boolean;
  times: number;
};

const CARE: Record<string, string> = {
  quality: 'How good the product is',
  support: 'How fast somebody answers',
  price: 'What they pay for what they get',
  ops: 'Things arriving on time, and working',
};
const LAST: Record<string, string> = {
  up: 'They paid a higher price.',
  flat: 'The price was held for them.',
  held: 'They stayed, at the price they had.',
  cut: 'They stayed because you matched a rival’s price.',
};
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const howLong = (m: number) =>
  m < 12 ? count(m, 'month') : count(Math.floor(m / 12), 'year') + (m % 12 ? ' and ' + count(m % 12, 'month') : '');

export function customersHere(list: Customer[] | null | undefined, { esc, money }: Kit): string {
  if (!list || !list.length) return '';
  const one = (a: Customer) => {
    const row = (k: string, v: string) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '');
    const feels = a.why ? a.why[0].toUpperCase() + a.why.slice(1) + '.' : 'Nothing in particular, good or bad.';
    return `<details><summary><b>${esc(a.n)}</b><span>${esc(money(a.rev))}/month</span><span class="${a.sat < 40 ? 'bad' : a.sat > 75 ? 'good' : ''}">satisfaction ${a.sat}</span></summary><dl>${[
      row(a.sat < 45 ? 'Why they are unhappy' : 'What they say', feels),
      row('What they care about most', CARE[a.care] || ''),
      row('What they have asked for', a.asks ? a.asks[0].toUpperCase() + a.asks.slice(1) + '.' : ''),
      row('With you', `${a.months ? howLong(a.months) : 'Since this month'}. About ${a.share}% of what you earn.`),
      row(
        'Contract',
        `Comes up in ${howLong(a.due)}.${a.fixed ? ' Until then they pay the price they signed at.' : ''}${a.deals && LAST[a.last] ? ' Last time: ' + LAST[a.last] : ''}`,
      ),
      row(
        'Notice',
        a.notices
          ? `They have given notice ${a.notices === 1 ? 'once' : a.notices === 2 ? 'twice' : a.notices + ' times'}.`
          : '',
      ),
    ].join('')}</dl></details>`;
  };
  return `<section class="trail cust"><b>Key customers</b><p class="muted">The accounts that matter most. Satisfaction follows what you deliver: product, support, operations and price.</p>${list.map(one).join('')}</section>`;
}

export function troubleHere(t: Trouble | null | undefined, { esc }: Kit): string {
  if (!t) return '';
  const say = (from: string, text: string) => `<blockquote><small>${esc(from)}</small>${esc(text)}</blockquote>`;
  const state = t.fixed
    ? 'The cause is fixed.'
    : t.pilot
      ? 'The cause is fixed for some of them.'
      : t.heard
        ? 'The cause is known, and it is still there.'
        : 'Nobody has asked them why yet.';
  return `<section class="fh trouble" aria-label="Customers with a problem"><small>${esc(t.who[0].toUpperCase() + t.who.slice(1))} with a problem</small><p><b>${t.open}</b> ${esc(t.cases)} open. ${state}</p>${say(t.from, t.symptom)}${t.heard ? say(t.heard.from, '“' + t.heard.text + '”') : ''}</section>`;
}
