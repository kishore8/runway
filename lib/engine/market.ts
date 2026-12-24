// How customers decide. Typed, pure rules used by the engine: nothing here reads game state or random numbers.
//
// The idea, in plain words:
// - Customers compare what you offer (product quality) with what you charge. That ratio is your "value".
// - How much price matters depends on the business: people shop around for groceries and scooters,
//   much less for skincare they trust or software their team depends on.
// - Good value brings more customers by word of mouth and keeps the ones you have. Poor value does the opposite.
// - A rival competes for the same customers. It reacts to you: undercut it and it cuts prices too; grow fast
//   and it raises money to fight back.
// - Selling on credit and holding stock tie up cash (working capital), more for some businesses than others.

import { craft, wornOut } from './pulse.ts';

export type Arch = 'software' | 'fintech' | 'marketplace' | 'brand' | 'food' | 'hardware' | 'health' | 'edu' | 'property';

export interface ArchMarket {
  /** How strongly value (quality ÷ price) changes new-customer growth. Higher = more price-sensitive buyers. */
  elastic: number;
  /** Word-of-mouth growth per month at average hype and fair value, before rivals and capacity. */
  organic: number;
  /** Share of customers lost per month at fair value with decent support. */
  churn: number;
  /** Days customers take to pay on average (some pay at once, some on invoice). */
  dso: number;
  /** Days of stock held, as days of cost of goods (0 for businesses without physical stock). */
  dio: number;
}

export const MARKET: Record<Arch, ArchMarket> = {
  software: { elastic: 1.0, organic: 0.025, churn: 0.03, dso: 20, dio: 0 },
  fintech: { elastic: 1.4, organic: 0.03, churn: 0.04, dso: 5, dio: 0 },
  marketplace: { elastic: 1.8, organic: 0.035, churn: 0.06, dso: 7, dio: 0 },
  brand: { elastic: 0.8, organic: 0.025, churn: 0.05, dso: 25, dio: 60 },
  food: { elastic: 1.5, organic: 0.03, churn: 0.08, dso: 5, dio: 10 },
  hardware: { elastic: 1.3, organic: 0.02, churn: 0.02, dso: 45, dio: 75 },
  health: { elastic: 0.9, organic: 0.02, churn: 0.04, dso: 30, dio: 0 },
  edu: { elastic: 1.1, organic: 0.025, churn: 0.06, dso: 10, dio: 0 },
  property: { elastic: 1.0, organic: 0.02, churn: 0.03, dso: 60, dio: 0 },
};

export const archMarket = (a: string): ArchMarket => MARKET[a as Arch] || MARKET.software;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface QualityIn {
  /** People building the product: engineers, product managers, designers (designers count half). */
  builders: number;
  /** Product investment buildings: labs and AI labs (levels summed). */
  labs: number;
  /** Support capacity ÷ customers: 1 = enough support for everyone. */
  supportCover: number;
  /** Team morale, 0–100. */
  morale: number;
  /** Customers. Bigger products need more people to stay good. */
  users: number;
}

/**
 * Product quality, about 0.4 (poor) to 1.4 (excellent); 1 is a solid product for its size.
 * More builders and labs raise it, with diminishing returns. As the customer base grows, the same team
 * stretches thinner, so quality slips unless you keep investing.
 */
export function quality(q: QualityIn): number {
  const scale = 1 + Math.log10(1 + Math.max(0, q.users) / 2000); // product gets harder to keep good as it grows
  const build = 0.55 + (0.3 * Math.log(1 + Math.max(0, q.builders)) + 0.12 * Math.log(1 + Math.max(0, q.labs))) / scale;
  const support = 0.8 + 0.25 * clamp(q.supportCover, 0, 1);
  const mood = craft(q.morale);
  return Math.round(clamp(build * support * mood, 0.4, 1.4) * 1000) / 1000;
}

/** What customers get for what they pay: quality ÷ effective price (price lever after discount). 1 = fair. */
export function value(quality: number, priceLever: number, discountPct: number): number {
  const eff = Math.max(0.3, priceLever * (1 - discountPct / 100));
  return Math.round((quality / eff) * 1000) / 1000;
}

export interface RivalState {
  /** Rival's price, relative to the market's normal price (1 = normal). */
  price: number;
  /** How strong the rival is, 0 (none) to 1 (dominant). */
  str: number;
  /** Rival's product quality, same scale as yours. */
  q: number;
}

/**
 * Your share of new customers against a rival, as a multiplier on growth (about 0.35 to 1.25).
 * If your value beats theirs you win more than your share; a strong rival with better value takes most.
 */
export function rivalShare(myValue: number, r: RivalState): number {
  const theirs = r.q / Math.max(0.3, r.price);
  const edge = myValue / Math.max(0.2, theirs);
  return Math.round(clamp(1.15 - r.str * (1.1 - 0.6 * Math.min(edge, 1.8)), 0.35, 1.25) * 1000) / 1000;
}

export interface GrowthIn {
  arch: string;
  value: number;
  /** Hype, 0–100. */
  hype: number;
  /** Your share against the rival (rivalShare). */
  share: number;
  /** Other founders crowding the same market, 0–1. */
  crowd: number;
  /** Economy-wide multiplier from the era (boom or slowdown). */
  macro: number;
  /** City or local fit for this business, about −0.2 to +0.3. */
  fit: number;
  /** Customers can't get service: suppliers or staff unpaid. 0 = fine, 1 = severe. */
  distress: number;
}

/** Word-of-mouth (organic) growth for one month, as a share of current customers. */
export function organicGrowth(g: GrowthIn): number {
  const m = archMarket(g.arch);
  const hype = Math.pow(Math.max(0.1, g.hype / 50 + 0.2), 0.7);
  const val = Math.pow(clamp(g.value, 0.3, 2.5), m.elastic);
  const r = m.organic * hype * val * g.share * (1 - 0.3 * clamp(g.crowd, 0, 1)) * g.macro * (1 + g.fit) * (1 - 0.6 * clamp(g.distress, 0, 1));
  return Math.max(0, r);
}

export interface ChurnIn {
  arch: string;
  value: number;
  supportCover: number;
  morale: number;
  share: number;
  distress: number;
}

/** Share of customers lost in one month. Poor value, thin support, low morale and a strong rival all raise it. */
export function churn(c: ChurnIn): number {
  const m = archMarket(c.arch);
  const v = clamp(c.value, 0.3, 2.5);
  const valueF = v < 1 ? 1 + (1 - v) * 2.2 : 1 / (1 + (v - 1) * 0.7);
  const supportF = 1.25 - 0.45 * clamp(c.supportCover, 0, 1);
  const moraleF = wornOut(c.morale);
  const rivalF = 1 + Math.max(0, 1 - c.share) * 0.6;
  const distF = 1 + clamp(c.distress, 0, 1) * 1.5;
  return Math.round(clamp(m.churn * valueF * supportF * moraleF * rivalF * distF, 0.004, 0.35) * 10000) / 10000;
}

export interface RivalMove {
  rival: RivalState;
  /** What the rival did this month, if anything worth telling the player. */
  news: '' | 'priceCut' | 'raised' | 'priceUp' | 'weakened';
}

/**
 * The rival's move for the month. It reacts to you:
 * - you undercut it by 10% or more → it cuts prices (a price war),
 * - you grow faster than 8% a month → it raises money and gets stronger,
 * - you stay clearly better value for long → it weakens,
 * - otherwise prices drift back to normal.
 * `roll` is a random number 0–1 supplied by the engine, so this stays pure.
 */
export function rivalMonth(r: RivalState, myPriceEff: number, myGrowth: number, myValue: number, roll: number): RivalMove {
  const next: RivalState = { ...r };
  let news: RivalMove['news'] = '';
  if (myPriceEff < r.price - 0.1 && roll < 0.5) {
    next.price = Math.max(0.65, Math.round((r.price - 0.1) * 100) / 100);
    news = 'priceCut';
  } else if (myGrowth > 0.08 && roll < 0.35) {
    next.str = Math.min(0.95, Math.round((r.str + 0.08) * 100) / 100);
    next.q = Math.min(1.3, Math.round((r.q + 0.04) * 1000) / 1000);
    news = 'raised';
  } else if (myValue > (r.q / r.price) * 1.2 && roll < 0.3) {
    next.str = Math.max(0.1, Math.round((r.str - 0.05) * 100) / 100);
    news = 'weakened';
  } else if (r.price < 1 && roll < 0.4) {
    next.price = Math.min(1, Math.round((r.price + 0.05) * 100) / 100);
    news = 'priceUp';
  }
  // markets get more competitive slowly over time
  next.str = Math.min(0.95, Math.round((next.str + 0.005) * 1000) / 1000);
  return { rival: next, news };
}

/**
 * Cash tied up in running the business: money customers still owe you (receivables) plus stock (inventory).
 * Grows with revenue, so fast growth needs cash even when you're profitable.
 */
export function workingCapital(arch: string, monthRevenue: number, monthCogs: number): number {
  const m = archMarket(arch);
  return Math.round(Math.max(0, monthRevenue) * (m.dso / 30) + Math.max(0, monthCogs) * (m.dio / 30));
}

/**
 * Unpaid bills (payables). Running out of cash doesn't make bills disappear: they pile up.
 * Returns how distressed the business is (0–1) and whether it is insolvent: owing more than
 * three months of running costs, or having bills overdue for four months in a row.
 */
export function distress(unpaid: number, monthlyCosts: number, monthsOverdue: number): { level: number; insolvent: boolean } {
  if (unpaid <= 0) return { level: 0, insolvent: false };
  const ratio = unpaid / Math.max(1, monthlyCosts);
  return { level: Math.round(clamp(ratio / 3, 0.1, 1) * 1000) / 1000, insolvent: ratio > 3 || monthsOverdue >= 4 };
}
