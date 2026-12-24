/*
 * The biggest gain on the card is not free.
 *
 * Before this, one option on many cards simply gained more than the others, and tapping whichever had the most arrows was a
 * good way to play without reading. Now an option that clearly out-gains everything beside it carries an extra cost for the
 * extra gain, taken from what the company is weakest at today. So the same card has a different best answer for a tired
 * team, a company nobody has heard of, and one that is running out of money.
 *
 * The cost is shown on the card before the choice and charged exactly as shown (priceNow in core.ts does both).
 *
 * Pure: no state, no dice.
 */
import type { Fx } from './preview.ts';
import type { Price, Where } from './tradeoffs.ts';

export type Option = { fx?: Fx | null; odds?: number; win?: { fx?: Fx | null } | null; lose?: { fx?: Fx | null } | null };
const n = (v: any): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const cap = (v: number) => Math.max(-3, Math.min(3, v));

type Now = { users: number; cash: number; morale: number; hype: number };
/** What an effect is worth in the arrows a player sees: about one point per arrow, three at most for any one thing. Morale and
    hype stop at 100, so a gain with no room left is worth nothing. */
export function points(fx: Fx | null | undefined, w: Now): number {
  if (!fx) return 0;
  const money = Math.max(1, w.cash), people = Math.max(60, w.users);
  const room = (v: number, now: number) => Math.min(v, Math.max(0, 100 - now));
  return cap(room(n(fx.morale), w.morale) / 4) + cap(room(n(fx.hype), w.hype) / 4) + cap((n(fx.users) / people) * 25 + n(fx.usersPct) / 4) + cap(n(fx.mrrPct) / 3) +
    cap(((n(fx.cash) + n(fx.fund) + n(fx.sale)) / money) * 20 + n(fx.cashPct) / 5) + cap(n(fx.own) / 2) - cap(n(fx.opsPct) / 5) - (fx.layoff ? 2 : 0);
}
export function worth(o: Option, w: Now): number {
  if (!o.odds) return points(o.fx, w);
  const p = Math.max(0, Math.min(1, n(o.odds)));
  return p * points(o.win?.fx, w) + (1 - p) * points(o.lose?.fx, w);
}

/** A lead this small is a matter of taste, not a right answer. */
const EDGE = 1.25;
/** How much of the lead comes back as cost: most of it, so the bold option is still bold. */
const SHARE = 0.7;

/** The extra cost of picking option i, or null when it does not stand out. Values add to the option's own. */
export function standout(i: number, all: Option[], w: Where & { cash: number }): Price | null {
  const me = all[i];
  if (!me || me.odds || !me.fx || all.length < 2) return null;
  const mine = worth(me, w), rest = Math.max(...all.filter((_, j) => j !== i).map((o) => worth(o, w))), lead = mine - rest;
  if (mine <= 0 || lead < EDGE) return null;
  const size = Math.min(2.5, lead * SHARE), up = (k: string) => n((me.fx as any)[k]) > 0;
  const tired = w.morale < 55 || w.support < 0.7 || w.full > 0.95, unknown = w.hype < 35, broke = w.runway < 9;
  const team = (): Price => ({ fx: { morale: -Math.max(2, Math.round(size * 4)) }, why: w.support < 0.7 ? 'the biggest move here, and support is already behind' : w.morale < 55 ? 'the biggest move here, and the team is already tired' : 'the biggest move here takes the most work' });
  const quiet = (): Price => ({ fx: { hype: -Math.max(2, Math.round(size * 4)) }, why: unknown ? 'it takes you out of sight, and few people know you yet' : 'the biggest move here leaves no time to be seen' });
  const money = (): Price => ({ fx: { cashPct: -Math.max(1, Math.round(size * 1.5)) }, why: broke ? 'the biggest move here costs money you are short of' : 'the biggest move here needs people and tools' });
  const order: [boolean, string, () => Price][] = [
    [tired, 'morale', team], [broke, 'cashPct', money], [unknown, 'hype', quiet],
    [true, 'morale', team], [true, 'hype', quiet], [true, 'cashPct', money],
  ];
  const hit = order.find(([weak, k]) => weak && !up(k) && !(k === 'cashPct' && (up('cash') || up('fund') || up('sale') || w.cash <= 0)));
  if (!hit) return null;
  const p = hit[2](), k = Object.keys(p.fx)[0];
  return { fx: { [k]: n((p.fx as any)[k]) + Math.min(0, n((me.fx as any)[k])) }, why: p.why };
}
