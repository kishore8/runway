/*
 * News that hits a whole trade: steel gets dearer, diesel gets cheaper, everyone suddenly wants what you sell.
 *
 * Sent from the admin page to the sectors it concerns. Each company meets it as a decision, and the decision depends on
 * where that company stands: one with cash in the bank can buy ahead, one that is nearly out of money cannot, and a
 * supplier gives way more easily to a big customer than to a small one in a hurry.
 *
 * Pure rules: core.ts reads the company, adds the card and keeps the effect (S.shock) in the running costs.
 */
import { storyChoices, type Every, type StoryCard } from './story-news.ts';
export type ShockKind = 'cost_up' | 'cost_down' | 'demand_up' | 'demand_down' | 'story';
export type Shock = { id: string; kind: ShockKind; title: string; text: string; /** 5..40: how far prices or demand move */ pct: number; /** 2..12 months */ months: number; sectors: string[]; /** a written scenario: its choices */ card?: StoryCard | null; every?: Every; stage?: 'campus' | 'garage' | 'all'; /** which week or month this is, for one that repeats; the id otherwise */ key?: string };
export type Standing = {
  co: string; users: string; cash: number; /** one month of the costs that move */ costs: number; runway: number; profitable: boolean;
  heads: number; price: number; rival: string; rivalStr: number; money: (n: number) => string;
};
/** running costs times (1 + pct/100) until the month given; negative when costs fall */
export type Hit = { pct: number; months: number };

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const half = (n: number) => Math.max(1, Math.round(n / 2));
export const TIGHT = 5;

/** The chance a supplier gives way: a big, steady customer has a hand to play; one short of cash or time does not. */
export function hand(w: Standing): number {
  return cl(0.42 + Math.min(0.2, w.heads / 250) + (w.profitable ? 0.12 : 0) + (w.runway >= 12 ? 0.08 : 0) - (w.runway < TIGHT ? 0.22 : 0), 0.15, 0.8);
}

export function shockCard(s: Shock, w: Standing): any {
  const pct = cl(Math.round(s.pct), 5, 40), months = cl(Math.round(s.months), 2, 12), tight = !w.profitable && w.runway < TIGHT;
  const base = { title: s.title, text: s.text, shock: s.id, nomore: 1 };
  if (s.kind === 'story') return { ...base, c: storyChoices(s.card || { c: [] }, w.costs) };
  if (s.kind === 'cost_up') {
    const ahead = Math.round((w.costs * months * 0.55) / 1000) * 1000, passed = Math.round(cl(w.price * (1 + (pct * 0.5) / 100), 0.5, 2) * 100) / 100;
    const c: any[] = [
      { l: 'Accept the new price', shock: { pct, months }, pro: ['supply never stops', 'your customers notice nothing'], t: `You sign. Every month for ${months} months, ${w.co} keeps less of what it earns.` },
      { l: tight ? 'Negotiate, though they can see you are in a hurry' : 'Negotiate', odds: hand(w),
        win: { shock: { pct: half(pct), months }, fx: {}, pro: ['half the increase'], t: 'They want to keep you. You meet in the middle.' },
        lose: { shock: { pct, months }, fx: { usersPct: -2 }, con: ['the full increase, and a late delivery'], t: 'They call your bluff, and your next delivery waits at the back of the queue.' } },
      { l: `Pass it on to your ${w.users}`, shock: { pct, months }, lev: { price: passed }, pro: ['your margin mostly survives'], con: [w.rivalStr > 0.45 && w.rival ? `${w.rival} is close enough to take the ones who leave` : 'some of them will look around'], t: `You raise your prices and say why. Most ${w.users} understand. Not all.` },
    ];
    if (!tight && w.cash > ahead * 1.6) c.push({ l: `Buy ahead at today’s price (${w.money(ahead)})`, fx: { cash: -ahead }, pro: ['no increase at all'], con: ['the money sits in a warehouse'], t: `You fill a warehouse at the old price. The rise passes ${w.co} by.` });
    else c.push({ l: 'Buy less and sell less until it passes', fx: { usersPct: -Math.round(cl(pct * 0.3, 3, 10)), morale: -2 }, pro: ['no increase, and no money spent'], t: 'You serve fewer people, and keep the lights on.' });
    return { ...base, c };
  }
  if (s.kind === 'cost_down') {
    return { ...base, c: [
      { l: 'Keep the saving', shock: { pct: -pct, months }, con: [w.rival ? `${w.rival} gets the same saving, and may cut prices with it` : 'your rivals get the same saving'], t: `For ${months} months, ${w.co} keeps more of what it earns.` },
      { l: `Give it to your ${w.users} as lower prices`, shock: { pct: -pct, months }, lev: { price: Math.round(cl(w.price * (1 - (pct * 0.5) / 100), 0.5, 2) * 100) / 100 }, pro: ['harder for rivals to follow'], t: `Your prices drop first. New ${w.users} notice.` },
      { l: 'Lock in the low price for longer', shock: { pct: -half(pct), months: months * 2 }, fx: { cash: -Math.round((w.costs * 0.4) / 1000) * 1000 }, pro: ['a smaller saving, for twice as long'], con: ['you pay a deposit now'], t: 'You sign a long contract while everyone else is celebrating.' },
    ] };
  }
  const up = s.kind === 'demand_up', u = Math.round(cl(pct * 0.5, 3, 18));
  if (up)
    return { ...base, c: [
      { l: 'Take every order', fx: { usersPct: u, morale: -7 }, con: ['quality slips if you are already stretched'], t: 'The phones do not stop. Neither does anybody else.' },
      { l: 'Take the orders you can serve well', fx: { usersPct: half(u), hype: 3 }, con: [w.rival ? `${w.rival} takes the rest` : 'someone else takes the rest'], t: `You say no more often than you would like. The ${w.users} you do take stay.` },
      { l: 'Raise prices while everyone is buying', lev: { price: Math.round(cl(w.price * 1.1, 0.5, 2) * 100) / 100 }, fx: { hype: -4 }, pro: ['more from every sale'], t: 'It works. People remember it, too.' },
    ] };
  return { ...base, c: [
    { l: 'Hold your price and wait it out', fx: { usersPct: -half(u) - 1 }, pro: ['your price still means something afterwards'], t: 'Some months are for surviving.' },
    { l: 'Cut your price until it passes', lev: { price: Math.round(cl(w.price * 0.88, 0.5, 2) * 100) / 100 }, fx: { hype: 2 }, con: ['raising it again is the hard part'], t: `You keep your ${w.users}. You keep less of their money.` },
    { l: 'Cut costs before you have to', shock: { pct: -half(pct), months }, fx: { morale: -8 }, t: 'Fewer extras, shorter lists, quieter lunches.' },
  ] };
}

/** Sectors this news is for: an empty list means every trade. */
export const concerns = (s: Pick<Shock, 'sectors'>, sector: string) => !s.sectors?.length || s.sectors.includes(sector);
/** Written scenarios can reach the garage; news about costs and demand needs a campus. */
export const reaches = (s: Pick<Shock, 'kind' | 'stage'>, phase: string) => (phase === 'hq' ? s.stage !== 'garage' : phase === 'garage' ? s.kind === 'story' && (s.stage === 'garage' || s.stage === 'all') : false);
/** How the running costs move this month. */
export const costMul = (h: { pct: number; until: number }[] | null | undefined, mi: number) => (h || []).reduce((m, x) => (x.until > mi ? m * (1 + x.pct / 100) : m), 1);
