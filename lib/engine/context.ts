/*
 * The same decision, a different company, a different outcome.
 *
 * A choice's written effect is what it does in an average company. Here the company's situation moves it: its
 * money, its team, its product, its market, what the founder has done before, and the kind of business it is.
 * Three things can happen, and each one comes with a reason the player can read:
 *
 *   1. The effect lands bigger or smaller (a good product nobody has heard of gets far more from a campaign than
 *      a weak one everyone already knows).
 *   2. Something follows a month or two later (customers won on a weak product ask for refunds; a push on a
 *      stretched team brings delays and tired people). What follows is checked again when it is due, against the
 *      company as it is then, so a founder who fixes the cause in time is spared most of it.
 *   3. Doing the same kind of thing again and again works less each time, so no single move wins the game.
 *
 * Pure rules: nothing here reads game state or random numbers. core.ts builds the Situation, passes a number
 * between 0 and 1 for the small amount of chance, applies the result and keeps the queue of what is still to come.
 */

/** The kinds of decision the rules know. Anything else passes through unchanged. */
export type Kind = 'push' | 'cut' | 'people';

export type Situation = {
  mi: number;
  // money
  cash: number;
  runway: number; // months of cash left; 99 when the company earns more than it spends
  // team
  morale: number; // 0..100
  heads: number;
  lead?: boolean;
  launchWindow?: boolean;
  inflation?: number;
  satisfaction?: number;
  marketers: number;
  fired: number; // people let go in the last six months
  care: number; // 0..1: how much the founder has looked after the team so far (0.5 = not known yet)
  // product
  quality: number; // about 0.4 (poor) to 1.4 (excellent); 1 is solid
  full: number; // customers / capacity
  support: number; // share of customers support can handle, 0..1
  // market
  hype: number; // 0..100
  rival: number; // 0..1
  rivalName: string;
  season: number; // demand multiplier this month (1 = normal)
  seasonName: string;
  // history
  promise: number; // 0..1: how well the founder has kept their word (0.5 = not known yet)
  recent: Partial<Record<Kind, number>>; // decisions of each kind in the last four months, before this one
  // industry
  arch: string;
};

export type Fx = Record<string, any>;
export type Factor = { id: string; m: number; why: string };
export type EchoId = 'refunds' | 'strain' | 'thin' | 'attrition' | 'firstmover';
export type Echo = { id: EchoId; in: number };
export type Read = { kind: Kind; factors: Factor[]; mult: number; echoes: Echo[] };

const GAINS = ['users', 'usersPct', 'mrrPct', 'hype'] as const;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const pos = (v: any) => typeof v === 'number' && v > 0;
const neg = (v: any) => typeof v === 'number' && v < 0;

/** What a decision costs in cash, in rupees (a share of cash counts at today's balance). */
export function costOf(fx: Fx, cash: number): number {
  return Math.max(0, -(neg(fx.cash) ? fx.cash : 0)) + Math.max(0, (-(neg(fx.cashPct) ? fx.cashPct : 0) / 100) * Math.max(0, cash));
}

/**
 * The kind of decision, read from what it does, not from its wording:
 *   push    spends money to win customers or attention (a campaign, a launch, a discount drive)
 *   cut     cuts marketing or pay
 *   people  spends money on the team
 * Raising money, selling the company and choices with no cost or no gain are left alone.
 */
export function kindOf(fx: Fx | null | undefined): Kind | null {
  if (!fx || typeof fx !== 'object') return null;
  if (fx.fund || fx.own || fx.sale) return null;
  if (neg(fx.budgetPct) || neg(fx.salPct)) return 'cut';
  const pays = neg(fx.cash) || neg(fx.cashPct) || pos(fx.budgetPct);
  if (!pays) return null;
  /* money spent mostly on the team (a new office, a trip) is not a marketing push, even if a few people hear about it */
  const n = (v: unknown) => (typeof v === 'number' ? v : 0);
  if (pos(fx.morale) && !pos(fx.users) && !pos(fx.usersPct) && !pos(fx.mrrPct) && n(fx.morale) >= n(fx.hype)) return 'people';
  if (GAINS.some((k) => pos(fx[k]))) return 'push';
  return null;
}

/** How much harder each weakness bites in this kind of business, with the reason in the founder's words. */
type Ind = { q: number; cap: number; sup: number; why: string };
const IND: Record<string, Ind> = {
  food: { q: 1.5, cap: 1.2, sup: 1, why: 'In food, one bad order is told to ten people.' },
  health: { q: 1.5, cap: 1, sup: 1.2, why: 'In health, people do not give a second chance.' },
  hardware: { q: 1.2, cap: 1.4, sup: 1, why: 'Hardware cannot be made faster overnight.' },
  brand: { q: 1.1, cap: 1.3, sup: 1, why: 'An empty shelf sends shoppers to the next brand.' },
  marketplace: { q: 1, cap: 1.2, sup: 1.3, why: 'A marketplace is judged by its worst delivery.' },
  software: { q: 1, cap: 1, sup: 1.4, why: 'Business customers leave when nobody answers.' },
  fintech: { q: 1.2, cap: 1, sup: 1.4, why: 'With money, a slow answer feels like a lost payment.' },
  edu: { q: 1.2, cap: 1, sup: 1.1, why: 'Parents and students compare notes.' },
  property: { q: 1, cap: 1, sup: 1.1, why: '' },
};
export const industryOf = (arch: string): Ind => IND[arch] || { q: 1, cap: 1, sup: 1, why: '' };

/** How likely each follow-up is to be planted, so the same decision does not always come back. */
const ECHO_P: Record<EchoId, number> = { refunds: 0.75, strain: 0.5, thin: 1, attrition: 0.65, firstmover: 0.5 };
const ECHO_SALT: Record<EchoId, number> = { refunds: 7.13, strain: 13.37, thin: 1, attrition: 17.71, firstmover: 23.29 };

/**
 * Read one decision against the company. `u` is a number in [0,1) from the game's own dice: it decides the small
 * spread on the size and which follow-ups are planted.
 */
export function read(kind: Kind, fx: Fx, s: Situation, u: number): Read {
  const F: Factor[] = [], E: Echo[] = [];
  const add = (id: string, m: number, why: string) => F.push({ id, m, why });
  // each follow-up reads its own slice of the dice, so one roll does not decide them all together
  const roll = (id: EchoId) => (u * ECHO_SALT[id] + ECHO_SALT[id] * 0.137) % 1 < ECHO_P[id];
  const echo = (id: EchoId, months: number) => { if (roll(id) && !E.some((e) => e.id === id)) E.push({ id, in: months }); };
  const again = s.recent[kind] || 0;

  if (kind === 'push') {
    // product
    if (s.quality >= 1.05 && s.hype < 45) add('hidden-gem', 1.25, 'the product is good and few people had heard of it');
    else if (s.quality < 0.78) { add('weak-product', 0.8, 'the product lets new customers down'); echo('refunds', u < 0.5 ? 1 : 2); }
    if (s.support < 0.6 || s.full > 0.97) { add('stretched', 0.9, s.full > 0.97 ? 'you were already full' : 'support was already behind'); echo('strain', u < 0.5 ? 1 : 2); }
    if (s.lead) add('lead', 1.1, 'an experienced marketer has the team’s trust');
    if (s.launchWindow) { add('launch-window', 1.09, 'you can reach buyers before a rival copies your launch'); echo('firstmover', 2); }
    if ((s.inflation ?? 1) > 1.01) add('prices', Math.max(.82,1/(s.inflation || 1)), 'prices are rising, so buyers have less to spend');
    if ((s.satisfaction ?? 70) < 45) add('complaints', .9, 'unhappy customers discourage referrals');
    // market
    if (s.rival >= 0.6) add('rival-strong', 0.85, `${s.rivalName || 'your rival'} answered with offers of its own`);
    else if (s.rival > 0 && s.rival <= 0.25) { add('rival-slow', 1.12, `${s.rivalName || 'your rival'} was slow to answer`); if (!s.launchWindow) echo('firstmover', 2); }
    if (s.season >= 1.1) add('season-up', 1.12, s.seasonName ? `it ran in the ${lower(s.seasonName)}` : 'buyers were in a spending mood');
    else if (s.season <= 0.93) add('season-down', 0.9, s.seasonName ? `it ran in the ${lower(s.seasonName)}` : 'buyers were holding back');
    // team
    if (s.marketers >= 2 || (s.marketers >= 1 && s.heads < 15)) add('marketers', 1.12, 'your marketing people ran it well');
    else if (!s.marketers && s.heads >= 12) add('no-marketer', 0.9, 'nobody on the team owns marketing');
    // history
    if (pos(fx.hype) && s.promise < 0.35) add('broken-word', 0.85, 'people remember promises you did not keep');
    else if (pos(fx.hype) && s.promise > 0.68) add('kept-word', 1.08, 'you are known for keeping your word');
    if (again >= 3) add('worn-out', 0.72, 'the market has seen the same push from you four times in four months');
    else if (again >= 2) add('repeat', 0.85, 'it was your third push in four months');
    // money: the spend itself is the risk, so the size is left alone and the follow-up is planted
    if (s.runway < 3 && costOf(fx, s.cash) > s.cash * 0.25) echo('thin', 1);
  } else if (kind === 'cut') {
    // for a cut, the factor moves how hard the team takes it (the morale it costs)
    if (s.fired >= 2) add('after-layoffs', 1.25, 'it came on top of the layoffs');
    if (s.care > 0.68 || s.morale >= 72) add('trusted', 0.7, 'the team trusts you');
    else if (s.runway < 4) add('needed', 0.8, 'everyone could see why it was needed');
    if (s.morale < 45) echo('attrition', u < 0.5 ? 2 : 3);
  } else {
    if (s.fired >= 1) add('hollow', 0.6, 'it rang hollow so soon after letting people go');
    else if (s.promise > 0.68) add('believed', 1.1, 'you keep your word, so people believed it');
    if (s.runway < 3) add('cannot-afford', 0.8, 'people wondered whether the company could afford it');
    if (again >= 2) add('routine', 0.8, 'treats are starting to feel routine');
  }
  const raw = F.reduce((a, f) => a * f.m, 1);
  // Timing of follow-ups can vary. The immediate effect follows only the business facts.
  return { kind, factors: F, mult: Math.round(clamp(raw, 0.6, 1.45) * 100) / 100, echoes: E };
}
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Scale a value without changing its sign or rounding a real effect away to nothing. */
const scale = (v: number, m: number, whole: boolean) => {
  const x = v * m, r = whole ? Math.round(x) : Math.round(x * 10) / 10;
  return r === 0 ? (whole ? Math.sign(v) : Math.sign(v) * 0.1) : r;
};

/** The decision's effect for this company. Costs are never changed: you pay what you agreed to pay. */
export function applyTo(fx: Fx, r: Read): Fx {
  if (!fx || r.mult === 1) return fx;
  const o = { ...fx };
  if (r.kind === 'push') { for (const k of GAINS) if (pos(o[k])) o[k] = scale(o[k], r.mult, k !== 'usersPct' && k !== 'mrrPct'); }
  else if (r.kind === 'people') { if (pos(o.morale)) o.morale = scale(o.morale, r.mult, true); }
  else if (neg(o.morale)) o.morale = scale(o.morale, r.mult, true);
  return o;
}

const join = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const HINT: Record<EchoId, string> = {
  refunds: 'Customers won on a weak product often ask for their money back: improve it before they do.',
  strain: 'More customers on a stretched team means delays: add capacity or support before it shows.',
  thin: 'That was a large share of the cash you have left.',
  attrition: 'Cuts on a tired team make people look elsewhere: morale needs attention now.',
  firstmover: '',
};

/** One or two sentences for the result card: what the company's situation did to this decision, and what to watch. */
export function say(r: Read): string {
  const out: string[] = [];
  const up = r.factors.filter((f) => (r.kind === 'cut' ? f.m < 1 : f.m > 1)).sort((a, b) => Math.abs(b.m - 1) - Math.abs(a.m - 1));
  const down = r.factors.filter((f) => (r.kind === 'cut' ? f.m > 1 : f.m < 1)).sort((a, b) => Math.abs(b.m - 1) - Math.abs(a.m - 1));
  const better = r.kind === 'cut' ? r.mult <= 0.92 : r.mult >= 1.08, worse = r.kind === 'cut' ? r.mult >= 1.08 : r.mult <= 0.92;
  if (better && up.length) out.push(`${r.kind === 'cut' ? 'The team took it better than expected' : 'It landed bigger than planned'}: ${join(up.slice(0, 2).map((f) => f.why))}.`);
  else if (worse && down.length) out.push(`${r.kind === 'cut' ? 'The team took it harder than expected' : 'It landed smaller than planned'}: ${join(down.slice(0, 2).map((f) => f.why))}.`);
  const hint = r.echoes.map((e) => HINT[e.id]).find(Boolean);
  if (hint) out.push(hint);
  return out.join(' ');
}

/** A follow-up waiting to happen: what was chosen, and when. */
export type Queued = { id: EchoId; at: number; mi: number; src: string; pick: string };
export type Landed = { title: string; text: string; from: string; fx: Fx | null; good: boolean };

/**
 * A follow-up is due. It is judged against the company as it is now: fix the cause in time and most of it is
 * spared; leave it and it lands in full, harder in businesses where that weakness matters more.
 * Returns null when there is nothing worth telling the player.
 */
export function settle(q: Queued, s: Situation, x: { when: string; U: string }): Landed | null {
  const ind = industryOf(s.arch), because = `In ${x.when} you chose “${q.pick}”`;
  const n1 = (v: number) => Math.max(1, Math.round(v));
  switch (q.id) {
    case 'refunds': {
      if (s.quality >= 0.9) return { title: 'The product work paid off', from: 'Customer support', good: true, fx: { usersPct: -1 },
        text: `${because} while the product was weak. Some of those ${x.U} asked for refunds, but the product has improved since and most of them stayed.` };
      return { title: 'Refunds and complaints', from: 'Customer support', good: false, fx: { usersPct: -n1(3 * ind.q), hype: -n1(3 * ind.q) },
        text: `${because} while the product was weak. The ${x.U} it brought in are now asking for refunds and leaving reviews. ${ind.q > 1 ? ind.why + ' ' : ''}A better product would have kept them.` };
    }
    case 'strain': {
      if (s.support >= 0.8 && s.full < 0.9) return { title: 'You made room in time', from: 'Operations', good: true, fx: { morale: 1 },
        text: `${because} when the team was already stretched. You added capacity before the new ${x.U} arrived, and the team noticed.` };
      const w = Math.max(s.full > 0.97 ? ind.cap : 1, s.support < 0.6 ? ind.sup : 1);
      return { title: 'Delays and a tired team', from: 'Operations', good: false, fx: { morale: -n1(3 * w), usersPct: -n1(1.5 * w) },
        text: `${because} when the team was already stretched. Orders are late, replies are slow and people are working weekends. ${w > 1 ? ind.why + ' ' : ''}More capacity or support would have absorbed it.` };
    }
    case 'thin':
      if (s.runway >= 2) return null;
      return { title: 'The team can see how thin cash is', from: 'Your team', good: false, fx: { morale: -3 },
        text: `${because} with very little cash in the bank. A vendor was paid late this month and word got round the office.` };
    case 'attrition':
      if (s.morale >= 55) return null;
      return { title: 'Your team is considering other offers', from: 'Your team', good: false, fx: { morale: -4, hype: -2 },
        text: `${because} when the team was already tired. People are asking about job security and looking elsewhere.` };
    case 'firstmover':
      if (s.rival > 0.45) return null;
      return { title: `You got there before ${s.rivalName || 'your rival'}`, from: 'Your sales team', good: true, fx: { usersPct: 2, hype: 2 },
        text: `${because} while ${s.rivalName || 'your rival'} was slow to answer. Buyers who compared the two now think of you first.` };
  }
  return null;
}

const nth = (n: number) => (n === 2 ? 'second' : n === 3 ? 'third' : n === 4 ? 'fourth' : 'fifth');
/* what each follow-up is called when it keeps landing, and the number behind it today */
const AGAIN: Partial<Record<EchoId, (s: Situation) => { t: string; now: string }>> = {
  strain: (s) => ({
    t: 'Customers are waiting again',
    now: s.full > 0.97
      ? `You are at ${Math.min(100, Math.round(s.full * 100))}% of capacity, so every campaign now makes this worse. Add room before the next one.`
      : s.support < 0.8
        ? `Support can only answer ${Math.round(s.support * 100)}% of customers. The next campaign will do this again unless you hire there first.`
        : `You are at ${Math.round(s.full * 100)}% of capacity. Add room before the next campaign.`,
  }),
  refunds: (s) => ({ t: 'Refunds, again', now: `The product still scores ${Math.round(s.quality * 100)} out of 100. New customers will keep leaving until that moves.` }),
  attrition: (s) => ({ t: 'More people are taking calls from recruiters', now: `Morale is ${Math.round(s.morale)}. Another cut now will cost you people you want to keep.` }),
};
/** The same follow-up landing again within a year: its own headline, how often it has happened, and what is short today. */
export function again(r: Landed, n: number, id: EchoId, s: Situation): Pick<Landed, 'title' | 'text'> {
  const a = AGAIN[id]?.(s);
  if (!a) return { title: r.title, text: r.text };
  /* the first sentence names the choice; the choice's own words may contain full stops */
  const because = r.text.match(/^In [^”]*”[^.]*/)?.[0] || r.title;
  return { title: a.t, /* a founder who never stops hears it as people say it, not "the 23th time" */
    text: `${because}. ${n > 5 ? 'This keeps following choices like that' : `This is the ${nth(n)} time in a year this has followed a choice like that`}. ${a.now}` };
}
