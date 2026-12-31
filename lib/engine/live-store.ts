/*
 * the dark store, live
 *
 * A quick-commerce company books one thing a month: how much stock to buy (industry.ts). At the month's end that is
 * settled from three numbers: the orders that came (demand), the baskets on the shelves (stock) and how many the
 * riders could carry (dispatch). The founder saw none of it happen.
 *
 * This file plays the same month out on the clock, so it can be watched and acted on:
 *   - orders arrive evenly through the month; riders deliver as fast as dispatch allows; each delivery takes a basket
 *   - when the shelves are empty every order after that is missed; when riders are the limit the rest are missed
 *   - the founder may step in once with each of three moves, and each has a price:
 *       stock  buy more at the spot price: dearer than the booked batch, and what is not sold can spoil
 *       shift  pay riders for extra shifts for the rest of the month: money, and the team is tired
 *       near   serve only the nearer streets for the rest of the month: fewer orders taken, each delivered faster
 *     which of them helps depends on what is holding the store back, and that is what there is to read
 *
 * A month nobody touches comes out exactly as the monthly rule has it: served = the least of demand, stock and
 * dispatch (tests/live-store.test.ts checks this over a grid). So the simulator's games do not move.
 *
 * Pure rules, no dice. Booking, paying and settling are lib/engine/systems/operations.ts.
 */
export type MoveId = 'stock' | 'shift' | 'near';
/** A move and when in the month it was made, as a fraction of the month (0 the first morning, 1 the last night). */
export type Move = { id: MoveId; t: number };
/** The month as booked: n is the size of a normal month's orders, which the moves are sized against. */
export type Base = { n: number; demand: number; stock: number; through: number };

/** Extra stock bought at the spot price, as a share of a normal month's orders. */
export const STOCK = 0.25;
/** Extra shifts: how much faster the riders are for the rest of the month. */
export const SHIFT = 0.25;
/** Nearer streets only: the share of orders no longer taken, and how much faster each of the rest is delivered. */
export const NEAR = 0.2;
export const NEAR_FAST = 0.15;
/** What each move costs, as a share of the value of a normal month's orders. `near` costs no money. */
export const FEE: Record<MoveId, number> = { stock: 0.26, shift: 0.16, near: 0 };
/** What extra shifts cost the team. */
export const SHIFT_MORALE = -2;
export const IDS: MoveId[] = ['stock', 'shift', 'near'];

export type Bound = 'demand' | 'dispatch' | 'stock';
export type Run = {
  /** orders that came, delivered, missed (wanted and not delivered) and turned away (streets not served: never taken) */
  came: number;
  served: number;
  missed: number;
  turned: number;
  /** baskets still on the shelves */
  left: number;
  /** what is holding the store back at that moment */
  bound: Bound;
  /** the pace at that moment, as a month's worth: orders being taken, and what the riders can carry */
  orders: number;
  riders: number;
  /** when the shelves emptied, as a fraction of the month; null if they have not */
  outAt: number | null;
  /** at the present pace, when they will: a fraction of the month, or null if the stock lasts the month */
  outBy: number | null;
};

const clean = (moves: Move[] | undefined): Move[] => {
  const seen = new Set<string>();
  return (Array.isArray(moves) ? moves : [])
    .filter((m) => m && IDS.includes(m.id) && Number.isFinite(m.t) && !seen.has(m.id) && !!seen.add(m.id))
    .map((m) => ({ id: m.id, t: Math.max(0, Math.min(1, m.t)) }))
    .sort((a, b) => a.t - b.t || IDS.indexOf(a.id) - IDS.indexOf(b.id));
};

/** The month up to `until` (a fraction of it), with the moves that were made. Numbers are not rounded here. */
export function run(b: Base, moves?: Move[], until = 1): Run {
  until = Math.max(0, Math.min(1, until));
  let d = Math.max(0, b.demand),
    th = Math.max(0, b.through),
    stock = Math.max(0, b.stock),
    away = 0; // orders a month no longer taken
  let came = 0,
    served = 0,
    missed = 0,
    turned = 0,
    t0 = 0,
    outAt: number | null = null;
  const span = (t1: number) => {
    const dt = t1 - t0;
    if (dt <= 0) return;
    const want = d * dt,
      can = Math.min(want, th * dt),
      got = Math.min(can, stock);
    if (got < can && outAt === null) outAt = t0 + (Math.min(d, th) > 0 ? stock / Math.min(d, th) : 0);
    came += want + away * dt;
    turned += away * dt;
    served += got;
    missed += want - got;
    stock -= got;
    t0 = t1;
  };
  for (const m of clean(moves)) {
    if (m.t >= until) break;
    span(m.t);
    if (m.id === 'stock') {
      stock += STOCK * b.n;
      outAt = null;
    } else if (m.id === 'shift') th *= 1 + SHIFT;
    else {
      away += d * NEAR;
      d *= 1 - NEAR;
      th *= 1 + NEAR_FAST;
    }
  }
  span(until);
  const pace = Math.min(d, th),
    bound: Bound = stock <= 1e-9 && pace > 0 ? 'stock' : th < d ? 'dispatch' : 'demand',
    lasts = pace > 0 ? until + stock / pace : 2;
  return {
    came,
    served,
    missed,
    turned,
    left: stock,
    bound,
    orders: d,
    riders: th,
    outAt,
    outBy: stock > 1e-9 && lasts < 1 ? lasts : null,
  };
}

/** What the month's end is settled on: whole baskets. With no moves it is the monthly rule's own arithmetic. */
export function settle(b: Base, moves?: Move[]) {
  if (!clean(moves).length) {
    const served = Math.min(b.demand, b.stock, b.through);
    return { demand: b.demand, served, missed: b.demand - served, excess: b.stock - served, turned: 0 };
  }
  const r = run(b, moves, 1),
    served = Math.round(r.served),
    turned = Math.round(r.turned),
    demand = Math.max(served, b.demand - turned);
  return { demand, served, missed: demand - served, excess: Math.max(0, Math.round(r.left)), turned };
}

/** May this move be made now? The reason it may not, or ''. */
export function refuse(id: MoveId, made: Move[] | undefined, t: number): string {
  if (!IDS.includes(id)) return 'unknown';
  if (clean(made).some((m) => m.id === id)) return 'done';
  if (!(t < 1)) return 'over';
  return '';
}
/** What a move costs, from the value of a normal month's orders as the booking fixed it. */
export const fee = (id: MoveId, value: number) => Math.max(0, Math.round(value * FEE[id]));

/* ---- what shows from outside the building ---- */
/** How many days before the shelves empty the store starts to show it. */
export const SOON = 5;
export type Alarm = { k: 'empty' | 'soon'; /** the day the shelves empty, for `soon` */ day?: number };
const dayOf = (t: number) => Math.min(30, Math.floor(t * 30) + 1);
/**
 * Whether the store has something to show a founder who is not inside it: the shelves are empty with days of the
 * month still to go, or will be within SOON days. Only while buying more stock is still open to them: once that has
 * been done there is nothing left to decide about the shelves, and a sign nobody can act on is noise.
 * Riders being the limit is not shown outside: that is how a store is built, not something that happens on a day.
 */
export function alarm(r: Run, t: number, made?: Move[]): Alarm | null {
  if (!(t < 1) || clean(made).some((m) => m.id === 'stock')) return null;
  const today = dayOf(t);
  if (r.bound === 'stock') return today < 30 ? { k: 'empty' } : null;
  if (r.outBy == null) return null;
  const day = dayOf(r.outBy);
  return day - today <= SOON ? { k: 'soon', day } : null;
}
