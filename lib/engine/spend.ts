/*
 * Think before you spend.
 *
 * Hiring and building were one tap with the cost of the decision folded away. Now:
 *   - the button itself says what the spend leaves you with ("leaves 7 months of cash");
 *   - a spend that leaves the company in danger asks for a second tap, and only then;
 *   - a hire still serving notice, or a build still going up, can be called off for part of the money.
 * The limits follow the company's own numbers, so a rich company is never asked and a thin one always is.
 *
 * Pure: core.ts reads the company and moves the money.
 */
import { runwayLabel } from './runway-label.ts';

/** Under this many months of cash after the spend, the game asks "are you sure?". */
export const RISKY_MONTHS = 3;
export type After = {
  cost: number; left: number; months: number | null; risky: boolean; say: string; warn: string;
  /** Set when the game will not allow the spend at all: how much more must be in the bank first. */
  blocked?: number;
};

/**
 * What a spend leaves behind. `months` is the runway afterwards, null when the company earns more than it spends;
 * `monthCosts` is one month of salaries and running costs.
 */
export function after(cost: number, left: number, months: number | null, monthCosts: number, money: (n: number) => string): After {
  const thin = left < monthCosts, short = months !== null && months < RISKY_MONTHS;
  const say = left < 0 ? 'more than you have'
    : months !== null ? `leaves ${runwayLabel(months)} of cash`
    : thin ? `leaves ${money(left)}, under a month of costs` : `leaves ${money(left)} in the bank`;
  const warn = months !== null ? `This leaves ${runwayLabel(months)} of cash.` : `This leaves ${money(left)}, less than one month of costs.`;
  return { cost, left, months, risky: left >= 0 && (short || thin), say, warn };
}

/**
 * The share of the money that comes back when something is called off.
 * An order that has not started costs nothing. Work under way: most of it back in the first half, half after that.
 * A hire: the recruiter keeps half the fee.
 */
export function refundShare(kind: 'hire' | 'queued' | 'build', done = 0): number {
  return kind === 'queued' ? 1 : kind === 'hire' ? 0.5 : done < 0.5 ? 0.8 : 0.5;
}

/**
 * Buildings and land are paid in cash on the day, and the game refuses one that would leave less than `keep` (a month
 * of salaries and costs) in the bank. The button has to say so and stay off. Asking "build anyway?" and then refusing
 * was a promise the game did not keep.
 */
export function held(x: After, keep: number, money: (n: number) => string): After {
  if (x.left < 0 || x.left >= keep) return x;
  const short = Math.max(1, Math.round(keep - x.left));
  return { ...x, risky: false, blocked: short, say: `${money(short)} short: a month of costs must stay in the bank` };
}
