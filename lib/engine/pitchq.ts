/* Investor questions built from YOUR company: its numbers, its plans and the calls you made.

   Real investors do their homework. Before the meeting they read your numbers and your history, and they
   ask about what stands out: a short runway, slowing growth, a costly customer, a decision that went wrong,
   a rival that is catching up, a licence you still do not have. Each question here exists only when that
   thing is true for your company. Every question has the same three kinds of answer (pitch-stance.ts): straight,
   a promise, or a bold claim. None is right for everyone: what each is worth follows the company's real numbers.

   pitchQs(x) returns the questions that apply, most pressing first. Each answer is [label, 0, kind of answer]. */

import type { Stance } from './pitch-stance.ts';
import { monthsOf } from './story-words.ts';
/** s: how strong the company really is on this question, 0..1. The answers' effects come from pitch-stance.ts. */
export type PQ = { k: string; s: number; q: string; /** the fourth: how strong what is shown is on this question, when it is something the company can show (evidence.ts) */ a: [string, number, Stance, number?][]; w: number };
export type PitchCtx = {
  money: (n: number) => string; U: string; co: string;
  rw: number; profitable: boolean; burnMult: number; growth: number; growthPrev: number | null; seasonLow: boolean;
  ltvcac: number; cac: number; ltv: number; churn: number;
  own: number; raised: number; growthSinceRound: number | null;
  worst: { when: string; quote: string; mark: string } | null;
  fired12: number; disc: number;
  rival: { n: string; cheaper: boolean; strong: boolean; knows: string } | null;
  need: { ev: string; why: string } | null; // the brain's top pressure: what the money should fix
  gap: { n: string; why: string } | null;   // something this business cannot run without, still missing
  topShare: number; topName: string;       // the biggest customer's share of revenue
  cities: number; heads: number; /** a co-founder works alongside the founder */ cof?: boolean;
  chain?: { unset: string[]; weak: { t: string; n: string; fails: number } | null; agents: number; sector: string } | null; // the business chain and AI agents
};

const cl = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.5));
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** what the money should go to, for each kind of pressure */
const FIX: Record<string, string> = {
  outage: 'More capacity and reliability, before demand outgrows us', support: 'Support and service, so customers stop leaving',
  money: 'Runway: 18 months of cash so we can grow without panic', security: 'Security, before a breach costs us our customers',
  reg: 'Compliance and licences, so nothing can shut us down', rival: 'Product and service that make the rival irrelevant',
  people: 'Leaders and a team that can carry the next stage', media: 'Turning our attention into customers: sales and onboarding',
};

export function pitchQs(x: PitchCtx): PQ[] {
  const out: PQ[] = [], m = x.money;
  // the money: runway, burn, profit
  if (!x.profitable && x.rw < 9) out.push({ k: 'late', s: cl(x.rw / 9), w: 9 - x.rw + 6, q: `"You have about ${monthsOf(x.rw)} of cash. Why didn't you raise earlier?"`,
    a: [['Say you waited too long, and show the 18-month plan', 0, 'plan'], ['Promise to reach break-even before this money runs out', 0, 'promise'], ['Say the timing is deliberate: the best numbers are only just in', 0, 'bold']] });
  if (!x.profitable && x.rw >= 18) out.push({ k: 'why_now', s: 0.7, w: 4, q: `"You still have ${Math.round(x.rw)} months of cash. Why raise now?"`,
    a: [['Show what this money buys that time cannot', 0, 'plan'], ['Promise to double sales within a year of the cheque', 0, 'promise'], ['Say others are circling, and this price will not last', 0, 'bold']] });
  if (x.profitable) out.push({ k: 'profitable', s: 0.8, w: 5, q: '"You are profitable. Why take our money at all?"',
    a: [['Say profit alone is slower, and show both plans side by side', 0, 'plan'], ['Promise to stay profitable while growing twice as fast', 0, 'promise'], ['Say you do not need them, and let them sell themselves', 0, 'bold']] });
  if (!x.profitable && x.burnMult > 2) out.push({ k: 'burn', s: cl(1 - (x.burnMult - 1) / 4), w: Math.min(10, x.burnMult * 2), q: `"You burn ${x.burnMult.toFixed(1)} for every 1 of new revenue. Why should we fund that?"`,
    a: [['Go line by line: which costs end and when', 0, 'plan'], ['Promise to cut the burn by a third in two quarters', 0, 'promise'], ['Say this is the price of taking the market first', 0, 'bold']] });
  // growth
  if (x.growthPrev != null && x.growth < x.growthPrev - 0.03) out.push({ k: 'slowing', s: cl(x.growth / 0.1 + (x.seasonLow ? 0.3 : 0)), w: 8, q: `"Growth went from ${pct(x.growthPrev)} to ${pct(x.growth)} a month. What happened?"`,
    a: [[x.seasonLow ? 'Show last year\'s pattern: this month is always slow' : 'Explain the real cause, and what you already changed', 0, 'plan'], ['Promise growth will be back within two quarters', 0, 'promise'], ['Say you chose to slow down, to build something bigger', 0, 'bold']] });
  if (x.growthSinceRound != null && x.raised > 0) out.push({ k: 'last_round', s: cl(x.growthSinceRound || 0), w: 6, q: `"Since your last round, revenue grew ${pct(x.growthSinceRound)}. What did the money do?"`,
    a: [['Walk through what each part returned, including what failed', 0, 'plan'], ['Promise a monthly report on where all of it goes this time', 0, 'promise'], ['Say the real return is the lead you now have', 0, 'bold']] });
  // customers and unit economics
  if (x.ltvcac > 0 && x.ltvcac < 1.5) out.push({ k: 'unit_bad', s: cl(x.ltvcac / 3), w: 9, q: `"A customer costs you ${m(x.cac)} to win and is worth ${m(x.ltv)}. That loses money. Explain."`,
    a: [['Agree, and show the pricing and retention fixes you are testing', 0, 'plan'], ['Promise that every new customer pays back within a year', 0, 'promise'], ['Say scale turns these numbers around, and show the curve', 0, 'bold']] });
  if (x.ltvcac >= 3) out.push({ k: 'unit_good', s: 0.85, w: 4, q: `"Your ${x.U} are worth ${x.ltvcac.toFixed(1)} times what they cost to win. Why not spend more?"`,
    a: [['Show where the channels run out and what opening new ones costs', 0, 'plan'], ['Promise to triple spending and hold the same return', 0, 'promise'], ['Say you have found a machine, and it only needs fuel', 0, 'bold']] });
  if (x.churn > 5) out.push({ k: 'churn_hi', s: cl(1 - x.churn / 15), w: x.churn, q: `"About ${Math.round(x.churn)}% of your ${x.U} leave every month. Why?"`,
    a: [['Show why they leave, month by month, and the fixes', 0, 'plan'], ['Promise to halve the number who leave in six months', 0, 'promise'], ['Say the ones who stay are the only ones that matter', 0, 'bold']] });
  if (x.topShare >= 0.3) out.push({ k: 'concentration', s: cl(1 - x.topShare), w: 7, q: `"${x.topName} is ${pct(x.topShare)} of your revenue. What if they leave?"`,
    a: [['Show the contract, and what happens to you if they leave', 0, 'plan'], ['Promise that nobody will be over a fifth of revenue in a year', 0, 'promise'], ['Say winning them is proof, and others will follow', 0, 'bold']] });
  // the decisions you made
  if (x.worst) out.push({ k: 'decision', s: x.worst.mark === 'blunder' ? 0.3 : 0.45, w: x.worst.mark === 'blunder' ? 9 : 7, q: `"In ${x.worst.when} you chose '${x.worst.quote}'. Walk us through that."`,
    a: [['Say what you missed, what it cost and what changed', 0, 'plan'], ['Promise that such calls will go to the board first', 0, 'promise'], ['Defend it: you would take that bet again', 0, 'bold']] });
  if (x.fired12 >= 2) out.push({ k: 'layoffs', s: cl(1 - x.fired12 / 8), w: 6, q: `"You let ${x.fired12} people go this year. Why will this time be different?"`,
    a: [['Explain what you got wrong in hiring', 0, 'plan'], ['Promise no more layoffs for a year', 0, 'promise'], ['Say a leaner team is why you will win', 0, 'bold']] });
  if (x.disc >= 15) out.push({ k: 'discount', s: cl(1 - x.disc / 40), w: 6, q: `"You run a ${x.disc}% discount. What happens when it ends?"`,
    a: [['Show who stayed after past discounts ended, and who did not', 0, 'plan'], ['Promise to end it within a quarter', 0, 'promise'], ['Say the discount is the strategy: buy the market now', 0, 'bold']] });
  // competition
  if (x.rival && (x.rival.strong || x.rival.cheaper)) out.push({ k: 'rival', s: x.rival.strong ? 0.35 : 0.6, w: x.rival.strong ? 8 : 5, q: `"${x.rival.n} is ${x.rival.cheaper ? 'cheaper than you' : 'growing fast'}. Why do your customers stay?"`,
    a: [['Show who switched to them, who stayed and why', 0, 'plan'], ['Promise to win back a tenth of their customers in a year', 0, 'promise'], ['Say they are copying last year’s version of you', 0, 'bold']] });
  if (x.rival && x.rival.knows) out.push({ k: 'rival_knows', s: 0.45, w: 5, q: `"We hear ${x.rival.n} has worked out how you play: ${x.rival.knows.toLowerCase()}. How will you change?"`,
    a: [['Name the habit, and what you changed this quarter', 0, 'plan'], ['Promise a launch they will not see coming, within six months', 0, 'promise'], ['Say knowing your playbook is not the same as running it', 0, 'bold']] });
  // what this business must have
  if (x.gap) out.push({ k: 'gap', s: 0.25, w: 9, q: `"You still have no ${x.gap.n}. How do you operate without it?"`,
    a: [['Admit it is missing, and show the plan and the cost', 0, 'plan'], ['Promise it will be in place within a quarter', 0, 'promise'], ['Say you got this far without it, which shows how strong demand is', 0, 'bold']] });
  // the plan for the money: the right answer is what the company really needs
  const fix = x.need ? FIX[x.need.ev] : null;
  if (fix) out.push({ k: 'use', s: cl(0.4 + x.growth * 3), w: 7, q: '"How will you use the money?"',
    a: [[fix, 0, 'plan'], ['Promise a sales target for every part of the money', 0, 'promise'], ['Three new cities at once, before anyone else gets there', 0, 'bold']] });
  if (x.heads < 4) out.push({ k: 'team_small', s: cl(x.heads / 6), w: 5, q: x.heads + (x.cof ? 1 : 0) === 0 ? '"It is just you. Who builds the next stage?"' : `"It is you and ${x.heads + (x.cof ? 1 : 0)} other${x.heads + (x.cof ? 1 : 0) === 1 ? '' : 's'}. Who builds the next stage?"`,
    a: [['Name the first three hires, and what is not getting done today', 0, 'plan'], ['Promise a full leadership team within six months', 0, 'promise'], ['Say small is why you move faster than anyone else', 0, 'bold']] });
  // the business chain: who the company depends on, and who does the work
  const ch = x.chain;
  if (ch && ch.weak) out.push({ k: 'chain_weak', s: cl(0.55 - 0.15 * x.chain!.weak!.fails), w: 7 + ch.weak.fails, q: `"Your ${ch.weak.t.toLowerCase()} depends on ${ch.weak.n}, and they have let you down ${ch.weak.fails === 1 ? 'once' : 'more than once'}. What is plan B?"`,
    a: [['Say how much it cost you, and name the second partner you are talking to', 0, 'plan'], ['Promise a signed backup within a quarter', 0, 'promise'], ['Say you will bring that work in-house and own it', 0, 'bold']] });
  if (ch && ch.unset.length >= 2 && x.heads >= 6) out.push({ k: 'chain_unset', s: 0.35, w: 6, q: `"Walk me through your ${ch.unset[0].toLowerCase()} and ${ch.unset[1].toLowerCase()}. I do not see contracts for either."`,
    a: [['Admit they run on ad hoc deals, and show who you would sign', 0, 'plan'], ['Promise signed contracts for both by the next board meeting', 0, 'promise'], ['Say staying loose is why you get better prices', 0, 'bold']] });
  if (ch && ch.agents >= 2) out.push({ k: 'ai_agents', s: 0.5, w: 6, q: `"AI agents now do the work of ${ch.agents} people you let go. What happens when an agent gets something badly wrong?"`,
    a: [['Show the mistakes so far, and who signs off today', 0, 'plan'], ['Promise a person will review every important decision', 0, 'promise'], ['Say agents already make fewer mistakes than people did', 0, 'bold']] });
  return out.sort((a, b) => b.w - a.w);
}
