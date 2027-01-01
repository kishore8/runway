/* What a founder can put on the table in an investor meeting: facts about this company, as it is today.

   Every question used to offer the same three kinds of answer, in different words. Now the straight answers are things
   the company can show: the customers who stayed, the month's profit, a named leader, the biggest client on the phone.
   Each is as strong as the fact is. It counts in full when it answers what was asked, for most of it when it is what
   this partner cares about, and for little when it is only the best-looking thing in the folder. Nothing is shown twice
   in one meeting, so what is used on the first question is gone for the third.

   Pure: core.ts reads the company. The labels state the fact and never say how it will land. */
import type { PQ } from './pitchq.ts';
export type Topic = 'money' | 'growth' | 'customers' | 'team';
export type Card = { k: string; t: Topic; l: string; s: number };
export type Facts = {
  money: (n: number) => string; U: string;
  growth: number | null; profit: number; rw: number; profitable: boolean; churn: number; cac: number; ltv: number; ltvcac: number;
  heads: number; leader: { n: string; title: string; trust: number; money: boolean } | null;
  top: { n: string; sat: number } | null; cities: string[]; led: number; disc: number; launched: string; morale: number; years: number;
};
const cl = (v: number) => Math.max(0.05, Math.min(1, Number.isFinite(v) ? v : 0.3));
export function cards(x: Facts): Card[] {
  const out: Card[] = [], add = (k: string, t: Topic, l: string, s: number) => out.push({ k, t, l, s: cl(s) });
  if (x.growth != null) add('growth', 'growth', x.growth >= 0 ? `Show the sales chart: up ${Math.round(x.growth * 100)}% last month` : `Show the sales chart: down ${Math.round(-x.growth * 100)}% last month`, 0.2 + x.growth * 6);
  add('stay', 'customers', `Show that ${Math.max(0, Math.round(100 - x.churn))} of every 100 ${x.U} stayed last month`, 1 - x.churn / 11);
  if (x.profitable) add('profit', 'money', `Open the books: ${x.money(x.profit)} kept last month`, 0.9);
  else add('runway', 'money', `Show the bank balance: ${Math.max(0, Math.round(x.rw))} months at today’s spending`, x.rw / 20);
  if (x.ltvcac > 0) add('unit', 'money', `Show what one customer costs and brings: ${x.money(x.cac)} and ${x.money(x.ltv)}`, x.ltvcac / 4);
  if (x.leader) add('leader', x.leader.money ? 'money' : 'team', `Let ${x.leader.n}, your ${x.leader.title}, answer this one`, x.leader.trust / 95);
  if (x.heads >= 3) add('people', 'team', `Introduce the ${x.heads} people who run it with you`, 0.2 + x.heads / 22 + (x.morale - 50) / 150);
  if (x.top) add('call', 'customers', `Put ${x.top.n} on the phone, now`, x.top.sat / 90);
  if (x.cities.length >= 2) add('city', 'growth', `Show how ${x.cities[x.cities.length - 1]} repeated what ${x.cities[0]} did`, 0.45 + x.cities.length * 0.08);
  if (x.led > 0) add('led', 'growth', `Show the ${x.led === 1 ? 'market' : x.led + ' markets'} you lead`, 0.35 + x.led * 0.1);
  if (x.disc === 0) add('price', 'customers', 'Show the price list: nobody gets a discount', 0.55);
  if (x.launched) add('ship', 'growth', `Open ${x.launched} on the table and let them use it`, 0.6);
  if (x.years >= 3) add('years', 'team', `Show ${x.years} years of monthly reports, the bad ones too`, 0.35 + x.years * 0.06);
  return out;
}
/** What each question is really about. */
const ABOUT: Record<string, Topic> = {
  late: 'money', why_now: 'money', profitable: 'money', burn: 'money', unit_bad: 'money', unit_good: 'money',
  slowing: 'growth', last_round: 'growth', use: 'growth', churn_hi: 'customers', concentration: 'customers', discount: 'customers', rival: 'customers', rival_knows: 'customers',
  /* the roadshow (roadshow.ts) */
  rs_again: 'money', rs_top: 'customers', rs_debt: 'money', rs_thin: 'money', rs_profit: 'money', rs_flat: 'growth', rs_rival: 'customers', rs_year: 'growth', rs_use: 'growth', rs_leave: 'customers', rs_sale: 'customers', rs_who: 'growth', rs_sell: 'money',
};
const CARES: Record<string, Topic> = { margin: 'money', customers: 'customers', team: 'team', growth: 'growth' };
export const fits = (c: Card, q: string, focus?: string) => ((ABOUT[q] || 'team') === c.t ? 1 : focus && CARES[focus] === c.t ? 0.7 : 0.35);

/** Gives each question what could be shown for it: the nearest fact, and the best-looking one left. Some questions are
    about something that went wrong or is missing; there the founder can also say so, as before. */
const OWN_UP = new Set(['decision', 'gap', 'layoffs', 'team_small', 'chain_weak', 'chain_unset', 'ai_agents', 'rival_knows', 'use', 'rs_again', 'rs_debt', 'rs_quarrel', 'rs_alone', 'rs_fired', 'rs_own', 'rs_sell', 'rs_use', 'rs_board']);
export function deal<Q extends PQ>(qs: Q[], all: Card[], focus?: string | ((q: Q) => string)): Q[] {
  const left = all.slice(), take = (by: (c: Card) => number) => { const c = left.slice().sort((a, b) => by(b) - by(a))[0]; if (c) left.splice(left.indexOf(c), 1); return c; };
  return qs.map((q) => {
    const show = (c: Card): PQ['a'][number] => [c.l, 0, 'plan', Math.round(c.s * fits(c, q.k, typeof focus === 'function' ? focus(q) : focus) * 100) / 100];
    const near = OWN_UP.has(q.k) ? null : take((c) => fits(c, q.k) * 10 + c.s), bright = take((c) => c.s);
    const rest = q.a.filter((a) => a[2] !== 'plan' || !near);
    return { ...q, a: [...(near ? [show(near)] : []), ...(bright ? [show(bright)] : []), ...rest] };
  });
}

/* ---- the same question, later ---- */
export type Asked = { mi: number; by: string; v?: number; n: number };
/** The figure behind a question, where there is one, and whether more of it is better. */
const FIGURE: Record<string, { v: (x: any) => number; up: boolean; say: (v: number) => string; what: string }> = {
  burn: { v: (x) => x.burnMult, up: false, say: (v) => v.toFixed(1), what: 'You burned this much for every 1 of new revenue' },
  churn_hi: { v: (x) => x.churn, up: false, say: (v) => Math.round(v) + '%', what: 'This many of your customers left in a month' },
  slowing: { v: (x) => x.growth * 100, up: true, say: (v) => Math.round(v) + '%', what: 'You were growing this fast in a month' },
  concentration: { v: (x) => x.topShare * 100, up: false, say: (v) => Math.round(v) + '%', what: 'One customer was this much of your sales' },
  late: { v: (x) => x.rw, up: true, say: (v) => Math.round(v) + ' months', what: 'You had this much cash left' },
  discount: { v: (x) => x.disc, up: false, say: (v) => Math.round(v) + '%', what: 'You were giving this much away' },
  unit_bad: { v: (x) => x.ltvcac, up: true, say: (v) => v.toFixed(1), what: 'A customer was worth this many times what they cost' },
};
export const figure = (k: string, x: any): number | undefined => FIGURE[k]?.v(x);
/** Investors talk. A question somebody asked months ago comes back as a comparison, and what changed since then counts. */
export function again(q: PQ, was: Asked | undefined, x: any, when: (mi: number) => string): PQ {
  const f = FIGURE[q.k];
  if (!was || !f || was.v == null) return q;
  const now = f.v(x), better = f.up ? now > was.v * 1.05 : now < was.v * 0.95, same = !better && Math.abs(now - was.v) <= Math.abs(was.v) * 0.05;
  return {
    ...q,
    s: cl(q.s + (better ? 0.2 : same ? 0 : -0.15)),
    q: `"${was.by} asked you this in ${when(was.mi)}. ${f.what}: ${f.say(was.v)}. Today it is ${f.say(now)}. ${better ? 'What did you do, and is it finished?' : same ? 'So nothing has changed?' : 'You told them it would get better.'}"`,
  };
}
