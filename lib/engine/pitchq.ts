/* Investor questions built from YOUR company: its numbers, its plans and the calls you made.

   Real investors do their homework. Before the meeting they read your numbers and your history, and they
   ask about what stands out: a short runway, slowing growth, a costly customer, a decision that went wrong,
   a rival that is catching up, a licence you still do not have. Each question here exists only when that
   thing is true for your company, and the answers are judged against the truth: owning a problem with a
   plan scores, spin and deflection cost confidence.

   pitchQs(x) returns the questions that apply, most pressing first. Each answer is [label, confidence change]. */

export type PQ = { k: string; q: string; a: [string, number][]; w: number };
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
  if (!x.profitable && x.rw < 9) out.push({ k: 'late', w: 9 - x.rw + 6, q: `"You have about ${Math.max(1, Math.round(x.rw))} months of cash. Why didn't you raise earlier?"`,
    a: [['Own it: we waited too long. Here is the 18-month plan this money buys', 12], ['Say the market was not ready', -8], ['Say you have other offers on the table (you do not)', -15]] });
  if (!x.profitable && x.rw >= 18) out.push({ k: 'why_now', w: 4, q: `"You still have ${Math.round(x.rw)} months of cash. Why raise now?"`,
    a: [['To press an advantage: here is what this money buys that time cannot', 14], ['Just to be safe', -4], ['Because the valuations are good right now', 2]] });
  if (x.profitable) out.push({ k: 'profitable', w: 5, q: '"You are profitable. Why take our money at all?"',
    a: [['To grow faster than profits allow: here is the plan', 14], ['We need the cash', -10], ['For the network and advice', 3]] });
  if (!x.profitable && x.burnMult > 2) out.push({ k: 'burn', w: Math.min(10, x.burnMult * 2), q: `"You burn ${x.burnMult.toFixed(1)} for every 1 of new revenue. Why should we fund that?"`,
    a: [['Show where it comes down: the costs that end and the revenue that compounds', 12], ['Say every startup burns like this', -8], ['Promise profitability next quarter', -10]] });
  // growth
  if (x.growthPrev != null && x.growth < x.growthPrev - 0.03) out.push({ k: 'slowing', w: 8, q: `"Growth went from ${pct(x.growthPrev)} to ${pct(x.growth)} a month. What happened?"`,
    a: x.seasonLow
      ? [['A seasonal dip: here is last year\'s pattern and this month\'s early numbers', 14], ['Blame the market', -4], ['Say it is a one-off and move on', -6]]
      : [['Explain the real cause and what you already changed', 13], ['Blame the season (it was not the season)', -10], ['Say growth will bounce back on its own', -8]] });
  if (x.growthSinceRound != null && x.raised > 0) out.push({ k: 'last_round', w: 6, q: `"Since your last round, revenue grew ${pct(x.growthSinceRound)}. What did the money do?"`,
    a: x.growthSinceRound >= 0.5
      ? [['Walk through what it bought and what each part returned', 15], ['Say it went into growth, broadly', 3]]
      : [['Be straight: some bets did not pay; here is what we learned and stopped', 10], ['Claim it all went to plan', -12], ['Change the subject to the new plan', -6]] });
  // customers and unit economics
  if (x.ltvcac > 0 && x.ltvcac < 1.5) out.push({ k: 'unit_bad', w: 9, q: `"A customer costs you ${m(x.cac)} to win and is worth ${m(x.ltv)}. That loses money. Explain."`,
    a: [['Agree, and show the retention and pricing fixes already working', 12], ['Say it improves with scale', -10], ['Say the numbers are not final', -8]] });
  if (x.ltvcac >= 3) out.push({ k: 'unit_good', w: 4, q: `"Your ${x.U} are worth ${x.ltvcac.toFixed(1)} times what they cost to win. Why not spend more?"`,
    a: [['Show where the channels run out, and the plan to open new ones', 14], ['We will, with your money', 4], ['We like being careful', -2]] });
  if (x.churn > 5) out.push({ k: 'churn_hi', w: x.churn, q: `"About ${Math.round(x.churn)}% of your ${x.U} leave every month. Why?"`,
    a: [['Show why they leave and the fixes, month by month', 12], ['Say churn is normal in this market', -8], ['Say you will outgrow it', -10]] });
  if (x.topShare >= 0.3) out.push({ k: 'concentration', w: 7, q: `"${x.topName} is ${pct(x.topShare)} of your revenue. What if they leave?"`,
    a: [['Show the contract, their satisfaction and the next five accounts in the pipeline', 13], ['They would never leave', -10], ['We would survive somehow', -4]] });
  // the decisions you made
  if (x.worst) out.push({ k: 'decision', w: x.worst.mark === 'blunder' ? 9 : 7, q: `"In ${x.worst.when} you chose '${x.worst.quote}'. Walk us through that."`,
    a: [['Own it: what you missed, what it cost and what you do differently now', 13], ['Defend it as the right call', -8], ['Blame the team', -14]] });
  if (x.fired12 >= 2) out.push({ k: 'layoffs', w: 6, q: `"You let ${x.fired12} people go this year. Why will this time be different?"`,
    a: [['Explain what you got wrong in hiring and the plan that fixes it', 12], ['It was the market', -6], ['Say it will not happen again', -4]] });
  if (x.disc >= 15) out.push({ k: 'discount', w: 6, q: `"You run a ${x.disc}% discount. What happens when it ends?"`,
    a: [['Show retention of past discount customers, and the end date', 12], ['We will keep it', -8], ['Most will stay, we think', -5]] });
  // competition
  if (x.rival && (x.rival.strong || x.rival.cheaper)) out.push({ k: 'rival', w: x.rival.strong ? 8 : 5, q: `"${x.rival.n} is ${x.rival.cheaper ? 'cheaper than you' : 'growing fast'}. Why do your customers stay?"`,
    a: [['Show the numbers: who stays, why, and what they would lose by switching', 13], ['Nobody really competes with us', -14], ['We will cut prices if we must', -5]] });
  if (x.rival && x.rival.knows) out.push({ k: 'rival_knows', w: 5, q: `"We hear ${x.rival.n} has worked out how you play: ${x.rival.knows.toLowerCase()}. How will you change?"`,
    a: [['Name the habit and what you are doing differently this quarter', 12], ['They do not know anything', -8], ['It does not matter', -6]] });
  // what this business must have
  if (x.gap) out.push({ k: 'gap', w: 9, q: `"You still have no ${x.gap.n}. How do you operate without it?"`,
    a: [['Show the plan and the date to get it, with this money', 11], ['We do not really need it', -15], ['It is on the list', -5]] });
  // the plan for the money: the right answer is what the company really needs
  const fix = x.need ? FIX[x.need.ev] : null;
  if (fix) out.push({ k: 'use', w: 7, q: '"How will you use the money?"',
    a: [[fix, 14], ['A big brand campaign to get noticed', -6], ['Keep it in the bank to be safe', -2]] });
  if (x.heads < 4) out.push({ k: 'team_small', w: 5, q: x.heads + (x.cof ? 1 : 0) === 0 ? '"It is just you. Who builds the next stage?"' : `"It is you and ${x.heads + (x.cof ? 1 : 0)} other${x.heads + (x.cof ? 1 : 0) === 1 ? '' : 's'}. Who builds the next stage?"`,
    a: [['Name the first three hires and why each one', 12], ['I will do it myself', -10], ['We will hire as we go', -3]] });
  // the business chain: who the company depends on, and who does the work
  const ch = x.chain;
  if (ch && ch.weak) out.push({ k: 'chain_weak', w: 7 + ch.weak.fails, q: `"Your ${ch.weak.t.toLowerCase()} depends on ${ch.weak.n}, and they have let you down ${ch.weak.fails === 1 ? 'once' : 'more than once'}. What is plan B?"`,
    a: [['Name the second partner you are already talking to, and when you can switch', 13], ['Say it was a one-off', -7], ['Say every company in this business has the same problem', -4]] });
  if (ch && ch.unset.length >= 2 && x.heads >= 6) out.push({ k: 'chain_unset', w: 6, q: `"Walk me through your ${ch.unset[0].toLowerCase()} and ${ch.unset[1].toLowerCase()}. I do not see contracts for either."`,
    a: [['Admit they run on ad hoc deals today, and show who you will sign and why', 9], ['Say contracts slow a startup down', -8], ['Change the subject to growth', -10]] });
  if (ch && ch.agents >= 2) out.push({ k: 'ai_agents', w: 6, q: `"AI agents now do the work of ${ch.agents} people you let go. What happens when an agent gets something badly wrong?"`,
    a: [['Explain which decisions a person still signs off, and how mistakes are caught', 12], ['Say the agents are better than the people were', -6], ['Say it has not happened yet', -9]] });
  return out.sort((a, b) => b.w - a.w);
}
