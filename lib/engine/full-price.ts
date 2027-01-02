/*
 * One price on an option.
 *
 * The label of an option is written with its own cost ("Cover the extra cost · ₹29k"). The biggest gain on a card then
 * carries an extra cost (standout.ts), often a share of the bank, so the button said one figure, the line under it said
 * another, and the ledger took the money in two pieces. Here the two costs become one amount, and the label says it.
 *
 * Pure: no state, no dice.
 */
import type { Fx } from './preview.ts';

/** A cost in money and a share of what is left of the bank, as one amount in money. Anything else comes back as it was. */
export function inOne<T extends Fx | null | undefined>(fx: T, cash: number): T {
  if (!fx || !(fx.cash < 0) || !(fx.cashPct < 0)) return fx;
  const { cashPct, ...rest } = fx as Fx;
  return { ...rest, cash: fx.cash + Math.round((Math.max(0, cash + fx.cash) * cashPct) / 100) } as unknown as T;
}

/** The label with the whole price in place of the option's own. A label that names no price, or another figure, is left alone. */
export function withFullPrice(label: string, own: number, full: number, money: (n: number) => string): string {
  if (!(own > 0) || !(full > 0) || typeof label !== 'string') return label;
  const was = money(own), now = money(full);
  return was === now ? label : label.replace(was, () => now);
}
