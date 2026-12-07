// Advisors: people in your story who answer questions about your company, using its real numbers.
import type { GameState } from '@/lib/engine2/game/state';
import { view } from '@/lib/engine2/game/view';

export const ADVISORS = {
  cofounder: { name: 'Ira Menon', role: 'Your co-founder and head of product' },
  investor: { name: 'Zoya Sheikh', role: 'Angel investor who sold her own company' },
  cfo: { name: 'Kulkarni Uncle', role: 'Your family CA, thirty years of company books' },
  mentor: { name: 'Neel Shah', role: 'Partner at Banyan Ventures, your mentor' },
} as const;
export type Who = keyof typeof ADVISORS;

const inr = (n: number) => (Math.abs(n) >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : Math.abs(n) >= 1e5 ? `₹${(n / 1e5).toFixed(1)} lakh` : `₹${Math.round(n).toLocaleString('en-IN')}`);

/** The facts an advisor may use. Only real numbers from the game; nothing hidden (no market fit, no odds). */
export function facts(s: GameState, now: number) {
  const v = view(s, now), n = v.numbers, f = v.funding;
  return {
    company: s.founder.co, founder: s.founder.name, city: s.founder.city, business: v.sector.name, months_in: s.mi,
    stage: !s.launched ? 'building the first version' : f.raised ? `raised ${inr(f.raised)}` : 'launched, not yet funded',
    cash: inr(s.cash), monthly_revenue: inr(n.revenue), monthly_costs: inr(n.costs), monthly_profit: inr(n.net),
    runway: n.runway >= 99 ? 'profitable' : `${Math.floor(n.runway)} months`, revenue_growth_last_month: `${Math.round(n.growth * 100)}%`,
    customers: s.market.users, price: inr(n.price), marketing_per_month: inr(s.market.marketing), team: v.roles.filter((r) => r.n).map((r) => `${r.n} ${r.name.toLowerCase()}`).join(', ') || 'no employees yet',
    team_morale: `${Math.round(s.team.morale)} of 100`, product_quality: `${v.product.quality} of 100`, founder_owns: `${Math.round(f.stake * 1000) / 10}%`,
    funding_climate: f.climate, raising_now: f.raising ? f.raising.round : 'no',
    pressures: v.brain.pressures.map((p) => p.why), strengths: v.brain.strengths.map((p) => p.why),
    habits: v.brain.habits.filter((h) => h.says).map((h) => h.says),
    ...(v.forecast ? { forecast_if_nothing_changes: { futures_with_cash_left_in_12_months: `${Math.round(v.forecast.alive * v.forecast.futures)} of ${v.forecast.futures}`, likely_monthly_revenue_in_12_months: inr(v.forecast.revenue[1]), likely_cash_in_12_months: inr(v.forecast.cash[1]), months_until_next_round_bar: v.forecast.roundReady ?? 'not within a year' } } : {}),
  };
}

/** The game's own answer when the AI is off: the most pressing thing, said plainly by that person. */
export function fallback(s: GameState, who: Who, now: number) {
  const v = view(s, now), top = v.brain.pressures[0], n = v.numbers;
  const lines: Record<Who, string> = {
    cofounder: top ? `Honestly? ${cap(top.why)}. That is what I would fix first, before anything new.` : s.launched ? `The product is at ${v.product.quality} of 100. Let us keep listening to customers and ship the thing they keep asking for.` : `We are at ${v.product.quality} of ${v.product.mvp}. Let us get it into real hands as soon as it is good enough.`,
    investor: n.runway < 9 ? `With ${n.runway >= 99 ? 'profits' : Math.floor(n.runway) + ' months'} of runway, start raising now. Investors smell a deadline.` : `Raise when your growth story is clear, not when you need money. Right now you have time; use it to grow.`,
    cfo: n.net < 0 ? `You are losing ${inr(-n.net)} a month. Every rupee you cut buys time. Look at marketing and anything you would not miss.` : `You are making ${inr(n.net)} a month. Keep six months of costs in the bank and pay your taxes on time.`,
    mentor: top ? `The game is telling you something: ${top.why}. Founders who deal with the hard thing early survive.` : `Good position. Pick one number to grow this quarter and say no to everything that does not move it.`,
  };
  return { who: ADVISORS[who], text: lines[who] };
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
