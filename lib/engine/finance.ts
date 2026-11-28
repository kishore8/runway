// Typed, pure money rules used by the engine.
// Nothing here reads game state or random numbers: callers pass inputs in
// and get numbers back, so each rule can be tested on its own.

export type OfferStatus = 'open' | 'raised' | 'walked' | 'expired';

export interface LeverageInput {
  /** Months of cash left at current burn (99 when not burning). */
  runwayMonths: number;
  /** Month-on-month revenue growth as a fraction (0.05 = 5%), or null with no history. */
  momentum: number | null;
  /** Offers still on the table. */
  liveOffers: number;
  /** Buzz around the company, 0–100. */
  hype: number;
}

/** How much negotiating power the founder has, 0.05–0.85. */
export function exitLeverage({ runwayMonths, momentum, liveOffers, hype }: LeverageInput): number {
  const raw = 0.2
    + Math.min(24, runwayMonths) / 24 * 0.3
    + Math.max(0, momentum || 0) * 1.5
    + (liveOffers > 1 ? 0.15 : 0)
    + hype / 400;
  return Math.max(0.05, Math.min(0.85, raw));
}

export type CounterLevel = 1 | 2;

export interface CounterOdds {
  /** Price increase asked for, as a fraction. */
  ask: number;
  /** Chance the buyer agrees to the full ask. */
  pAgree: number;
  /** Chance the buyer walks away. */
  pWalk: number;
}

/** Odds for a counter-offer: level 1 asks +10%, level 2 asks +25%. */
export function counterOdds(leverage: number, level: CounterLevel): CounterOdds {
  const hard = level === 2;
  return {
    ask: hard ? 0.25 : 0.1,
    pAgree: hard ? leverage - 0.1 : leverage + 0.15,
    pWalk: (1 - leverage) * (hard ? 0.5 : 0.3),
  };
}

export type CounterResult = 'agreed' | 'walked' | 'bump';

/** Turns one random draw (0–1) into the buyer's reply. */
export function counterResult(draw: number, odds: CounterOdds): CounterResult {
  if (draw < odds.pAgree) return 'agreed';
  if (draw < odds.pAgree + odds.pWalk) return 'walked';
  return 'bump';
}

/** Small final bump a buyer gives when they neither agree nor walk. */
export const FINAL_BUMP = 0.04;

/** New offer value after a counter. */
export function counteredValue(value: number, result: CounterResult, odds: CounterOdds): number {
  if (result === 'agreed') return Math.round(value * (1 + odds.ask));
  if (result === 'bump') return Math.round(value * (1 + FINAL_BUMP));
  return value;
}

/** Splits a headline price into cash at close and the part paid later. */
export function earnoutSplit(value: number, earnShare: number): { upfront: number; earnout: number } {
  const upfront = Math.round(value * (1 - earnShare));
  return { upfront, earnout: value - upfront };
}

/** Chance the founder hits earn-out targets, given growth. */
export function earnoutHitChance(momentum: number | null): number {
  return 0.55 + (momentum || 0);
}

export interface OpsSplit {
  marketing: number;
  infra: number;
  office: number;
  admin: number;
}

/** Breaks operating spend into the lines shown in the books. Lines always add up to `ops`. */
export function splitOps(ops: number, marketingSpent: number): OpsSplit {
  const marketing = Math.min(ops, Math.round(marketingSpent || 0));
  const base = ops - marketing;
  const infra = Math.round(base * 0.5);
  const office = Math.round(base * 0.3);
  return { marketing, infra, office, admin: base - infra - office };
}

/**
 * Cash movement not explained by revenue, costs, funding or loan repayments
 * (one-off event gains and losses). Makes each month's books balance:
 * start + funding + ebitda + other − debt = end.
 */
export function otherMovement(p: { cash: number; start: number; raised: number; debtPaid: number; ebitda: number }): number {
  return Math.round(p.cash - p.start - p.raised + p.debtPaid - p.ebitda);
}

/** Year-end income tax with losses carried forward. */
export function yearEndTax(profitBeforeTax: number, lossCarried: number, rate: number): { taxable: number; tax: number; lossCarried: number } {
  if (profitBeforeTax <= 0) return { taxable: 0, tax: 0, lossCarried: lossCarried - profitBeforeTax };
  const setOff = Math.min(lossCarried, profitBeforeTax);
  const taxable = profitBeforeTax - setOff;
  return { taxable, tax: Math.round(taxable * rate), lossCarried: lossCarried - setOff };
}
