/*
 * Standing orders for hiring and upgrades.
 *
 * Late in a run about half of everything a founder does is hiring the role the company has already said it
 * needs, and upgrading the building it has already said is full. That is upkeep, not judgement. A standing
 * order lets the founder decide the rule once: "fill what the company is short of, as long as N months of
 * cash are left afterwards". Each month, at most one hire and one upgrade go through under it. Upgrades cover
 * what the company has outgrown first, then the building furthest behind when that is a modest spend. The founder
 * still makes every hire the company has not asked for, every new building, and every upgrade of the HQ
 * that the order did not start.
 *
 * Pure rules: the engine supplies the situation and carries out what is allowed.
 */
export const FLOORS = [0, 6, 9, 12] as const;
export type Orders = { hire?: number; build?: number; /** month the founder was last told an order is waiting */ told?: Record<string, number> };

export const floorOf = (v: unknown): number | null => (FLOORS as readonly number[]).includes(Number(v)) ? Number(v) : null;

/**
 * Whether a spend fits the order: after paying it, and after any new monthly cost it brings, the cash must
 * still cover `floor` months. A company that is not burning afterwards can always afford it, provided it has the cash.
 */
export function fits(x: { cash: number; cost: number; burn: number; addBurn?: number; floor: number }): boolean {
  if (!(x.floor > 0)) return false;
  const left = x.cash - x.cost, burn = x.burn + (x.addBurn || 0);
  if (left < 0) return false;
  return burn <= 0 ? true : left / burn >= x.floor;
}

/** A waiting order is mentioned once every six months, not every month. */
export const TELL_EVERY = 6;
export const shouldTell = (o: Orders | null | undefined, key: string, mi: number) => mi - ((o && o.told && o.told[key]) ?? -99) >= TELL_EVERY;

/** Up to this many hires and upgrades in one month, as long as each round of them is pocket change: under a thousandth of the cash. */
export const MANY = 4;
export const small = (spent: number, cash: number) => spent > 0 && cash > 0 && spent <= cash * 0.001;

/** An upgrade nobody asked for goes through under orders only when it is modest: a quarter of the cash or less. */
export const MODEST = 0.25;
export const modest = (cost: number, cash: number) => cost > 0 && cash > 0 && cost <= cash * MODEST;
