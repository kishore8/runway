/*
 * operations: the department that keeps your promise to customers
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { S, QUIET } from '../state.ts';
import * as Year from '../founder-year.ts';
import * as Industry from '../industry.ts';
import * as Works from '../works.ts';
import * as Live from '../live-store.ts';
import * as Charge from '../in-charge.ts';
import { OPS } from '../ops.ts';
import {
  bname,
  ARCH,
  IN,
  OUT,
  apply,
  burn,
  cap,
  cashKeep,
  celebrate,
  fmt,
  inboxAdd,
  log,
  money,
  mrr,
  netBurn,
  no,
  opsNow,
  rOK,
  recordPage,
  rn,
  st,
  sum,
  toast,
} from '../core.ts';

/*
   Health 0-100 from how stretched you are: demand against capacity (with the season), work per
   ops person, morale, and problems left unsolved (debt). Below 60 it costs customers. A problem
   arrives every real day you play (from its real cause), and more when health is poor. An ops lead
   handles the small ones. New games only. */
export function yearInfo() {
  return S?.phase === 'hq' && S.clim ? Year.view(S, mrr()) : null;
}
export function yearAct(a: any) {
  if (S.phase !== 'hq' || !S.clim) return 'challenge unavailable';
  const err = Year.choose(S, a, mrr(), (fee) => {
    if (fee > S.cash || !cashKeep(fee)) return false;
    S.cash -= OUT(fee, 'op', 'Local showcase');
    S.fin.cur.ops += fee;
    return true;
  });
  if (err) return no(err);
  log(S.founderYear.last);
}
export function yearStep() {
  if (S.phase !== 'hq' || !S.founderYear || S.founderYear.done) return;
  const note = Year.step(S, mrr());
  if (note) {
    log(note);
    if (S.founderYear.success) celebrate('goal', S.founderYear.name, note);
    else toast(note);
  }
}
// Acting executives: a CTO, a COO and a CPO can each hold a seat at once. They share one monthly plan,
// chosen by all of them together, and never spend into the CFO's cash reserve. The player can stop any seat.
const mandates = [
  {
    key: 'cto',
    title: 'CTO',
    goal: 'Protect reliability',
    roles: ['eng', 'sec'],
    score: (r: any) => -r.debt * 20 + r.quality * 3 + r.users * 0.01,
  },
  {
    key: 'coo',
    title: 'COO',
    goal: 'Maximise net receipts',
    roles: ['ops', 'sup', 'rep'],
    score: (r: any) => r.sales - r.fee,
  },
  {
    key: 'cpo',
    title: 'CPO',
    goal: 'Grow the customer base',
    roles: ['des', 'mkt', 'eng'],
    score: (r: any) => r.users,
  },
];
/* the seats held now; games saved with the older single seat (S.mandate) read as one seat */
const heldSeats = (): Record<string, any> => S.mandates || (S.mandate ? { [S.mandate.key]: S.mandate } : {});
function seatsForWrite() {
  if (!S.mandates) {
    S.mandates = heldSeats();
    delete S.mandate;
  }
  return S.mandates;
}
const qualified = (p: any, m: any) =>
  m.roles.includes(p.role) && st(p.role) > 0 && p.trust >= 60 && p.xp >= 6 && !p.gone;
/** Is this person at the head of the sales office or of marketing (office-heads.ts)? */
export const headsOffice = (id: string) => Object.values(S.heads || {}).some((h: any) => h?.pid === id);
export function mandateInfo() {
  if (S.phase !== 'hq' || !Industry.config(S.sector)) return [];
  const held = heldSeats();
  return mandates.map((m) => {
    const seat = held[m.key],
      active = !!seat;
    // one person, one seat: someone already acting in another seat is not offered here
    const busy = new Set(
      Object.entries(held)
        .filter(([k]) => k !== m.key)
        .map(([, v]: any) => v.pid),
    );
    const eligible = (S.ppl || []).filter(
      (p: any) => qualified(p, m) && !busy.has(p.id) && p.id !== S.industry?.charge?.pid && !headsOffice(p.id),
    );
    const lead = active ? eligible.find((p: any) => p.id === seat.pid) : eligible[0];
    return {
      key: m.key,
      title: m.title,
      goal: m.goal,
      active,
      pid: lead?.id,
      name: lead?.n,
      budget: seat?.budget,
      note: seat?.note,
      roles: m.roles.filter(rOK).map(rn).join(' / '),
      /** the acting COO of a quick-commerce company can be left to mind the dark store (storeMind, below) */
      canMind: m.key === MINDER && S.sector === 'qcom',
      minds: m.key === MINDER && !!seat?.minds,
    };
  });
}
export function delegate(a: any) {
  if (S.phase !== 'hq' || !S.clim) return 'not now';
  if (a.id === 'off') {
    const held = seatsForWrite();
    if (a.t) {
      if (!held[a.t]) return 'no such seat';
      delete held[a.t];
    } else S.mandates = {};
    return;
  }
  const m = mandates.find((x) => x.key === a.id);
  if (!m || !Number.isInteger(a.budget) || a.budget < 1 || a.budget > 1e9 || a.i !== S.mi) return 'invalid order';
  const p = (S.ppl || []).find((p: any) => p.id === a.t && qualified(p, m));
  if (!p) return 'lead unavailable';
  if (S.industry?.charge?.pid === p.id) return no(p.n + ' is in charge of the works. Take them off that first.');
  if (headsOffice(p.id)) return no(p.n + ' is at the head of an office. Take them off that first.');
  const held = seatsForWrite();
  if (Object.entries(held).some(([k, v]: any) => k !== m.key && v.pid === p.id)) return 'already leading';
  held[m.key] = { pid: p.id, key: m.key, budget: a.budget, from: S.mi + 1, name: p.n };
  log(p.n + ' will act as ' + m.title + ' and help choose each month’s plan.');
}
export function delegateMonth() {
  const held = S.mandates || (S.mandate ? seatsForWrite() : null);
  if (!held || S.phase !== 'hq') return;
  const due = Object.values(held).filter((d: any) => S.mi >= d.from && d.checked !== S.mi);
  if (!due.length || S.industry?.order) return;
  const info = mandateInfo();
  const leads: any[] = [];
  for (const d of due as any[]) {
    d.checked = S.mi;
    const m = mandates.find((x) => x.key === d.key),
      seat = info.find((x) => x.key === d.key);
    if (!m || !seat?.name || seat.pid !== d.pid) {
      d.note = 'On hold. Your lead is unavailable or trust fell below 60.';
      continue;
    }
    leads.push({ d, m });
  }
  if (!leads.length) return;
  const floor = Math.max(0, burn(), st('cfo') && S.financeFloor ? netBurn() * S.financeFloor : 0);
  const reserve = S.cash - floor;
  const options = (industryInfo()?.options || []).filter((p: any) => !p.lock && p.fee <= reserve);
  // each lead ranks the plans within their own limit; the plan with the most support wins, the cheaper one on a tie
  const votes = new Map<string, { plan: any; points: number; backers: string[] }>();
  for (const { d, m } of leads) {
    const ranked = options
      .filter((p: any) => p.fee <= d.budget)
      .map((p: any) => ({ p, score: m.score({ ...p.result, fee: p.fee }) }))
      .filter((x: any) => x.score > 0)
      .sort((a: any, b: any) => b.score - a.score || a.p.fee - b.p.fee);
    if (!ranked.length) {
      d.note = 'No plan within ' + money(d.budget) + ' and the cash reserve looks worth it this month.';
      continue;
    }
    ranked.slice(0, 2).forEach((x: any, i: number) => {
      const v = votes.get(x.p.id) || { plan: x.p, points: 0, backers: [] };
      v.points += i === 0 ? 2 : 1;
      if (i === 0) v.backers.push(d.name + ' (' + m.title + ')');
      votes.set(x.p.id, v);
    });
  }
  const pick = [...votes.values()].sort((a, b) => b.points - a.points || a.plan.fee - b.plan.fee)[0];
  if (!pick) {
    for (const { d } of leads)
      d.note = d.note || 'No positive forecast within the limit and reserves. You can still book manually.';
    return;
  }
  const error = operate({ id: pick.plan.id, i: S.mi, budget: pick.plan.fee });
  const who = pick.backers.length
    ? pick.backers.join(' and ')
    : leads.map(({ d, m }) => d.name + ' (' + m.title + ')').join(' and ');
  const note = error
    ? 'Booking paused. Review this month’s plan.'
    : who + ' booked ' + pick.plan.label + ' for ' + money(pick.plan.fee) + '.';
  for (const { d } of leads) d.note = note;
  if (!error) log(note);
}
function industryInputs(district = 0): Industry.Inputs {
  const conditions = opsNow();
  return {
    sector: S.sector,
    city: S.city,
    district,
    lastDistrict: S.industry?.last?.month === S.mi ? S.industry.last.district?.k : undefined,
    calendarMonth: (S.sm || 0) + S.mi,
    mi: S.mi,
    users: S.users,
    revenue: S.hist?.[S.hist.length - 1] ?? mrr(),
    season: conditions.se,
    health: conditions.h,
    free: cap() - S.users,
    staff: S.staff || {},
    sites: Object.fromEntries(['farm', 'wh', 'hub', 'shield', 'lab'].map((t) => [t, sum(t)])),
  };
}
export function industryInfo(district = 0) {
  if (!S?.clim || S.phase !== 'hq') return null;
  const sector = Industry.config(S.sector);
  if (!sector) return null;
  const x = industryInputs(district),
    history = S.industry,
    order = history?.order;
  const opening = Industry.opening(x, history?.last);
  return {
    ...sector,
    opening,
    districts: [0, 1, 2].map((k) => Industry.marketFocus(x, k)),
    local: order?.local || Industry.localMarket(x),
    last: history?.last,
    active: order ? { order, result: led(Industry.forecast(x, order, history.last), order.month) } : null,
    options: order
      ? []
      : sector.choices.map((c) => {
          const q = Industry.quote(x, c.id)!;
          return {
            ...q,
            detail: c.detail,
            result: led(Industry.forecast(x, q, history?.last), q.month),
            lock: Industry.lock(x, c.id, history?.last),
          };
        }),
  };
}
/**
 * The works (works.ts): which building this company's operating decision belongs to, and what that building shows.
 * Null where the company has no such decision yet.
 */
export function worksInfo() {
  if (!S?.clim || S.phase !== 'hq') return null;
  const sector = Industry.config(S.sector);
  const where = sector && Works.at(S.sector, S.b || []);
  if (!sector || !where) return null;
  const history = S.industry,
    order = history?.order,
    last = history?.last;
  const opening = Industry.opening(industryInputs(), last);
  const short = storeAlarm();
  return {
    /** the plot to go to */
    i: where.b.i,
    t: where.b.t,
    /** false while the work is still done from headquarters; `want` is the building it will move to */
    own: where.own,
    want: where.want,
    title: sector.title,
    metric: sector.metric,
    unit: sector.unit,
    carry: opening.carry,
    /** `short`: the dark store's shelves are empty or about to be, and there is still something to do about it */
    sign: short ? ('short' as const) : Works.sign(last, !!order),
    /** what is happening there today, when something is */
    now: short ? (short.k === 'empty' ? 'The shelves are empty' : `Shelves empty by day ${short.day}`) : '',
    booked: order ? order.label : '',
    last: last ? { label: last.label, summary: last.summary, lesson: last.lesson || '' } : null,
  };
}
export function operate(a: any) {
  if (S.phase !== 'hq' || !S.clim || S.industry?.order) return 'plan unavailable';
  if (a.i !== S.mi) return no('The month changed. Review the new plan before booking.');
  if (a.k != null && ![0, 1, 2].includes(a.k)) return 'invalid district';
  const x = industryInputs(a.k),
    order = Industry.quote(x, a.id);
  if (!order || Industry.lock(x, a.id, S.industry?.last)) return 'invalid plan';
  if (a.budget !== order.fee) return no('The quote changed. Check this month’s fee and try again.');
  if (order.fee > S.cash || (order.fee > 0 && !cashKeep(order.fee)))
    return no('Keep one month of expenses in reserve before booking.');
  S.cash -= OUT(order.fee, 'op', order.label);
  S.fin.cur.ops += order.fee;
  S.industry = { ...S.industry, order };
  log(order.label + ' · ' + money(order.fee) + ' committed.');
  toast('Plan booked for this month.');
}
/* ---- the dark store, live (../live-store.ts): the booked month on the clock, and the moves made in the middle of it ---- */
/** How far into the month the company is: 0 on the first morning, just under 1 on the last night. */
const monthPart = () => ((((S.clock || 0) % 120) + 120) % 120) / 120;
const storeOrder = () => {
  const order = S.industry?.order;
  return S.phase === 'hq' && S.clim && order && order.sector === 'qcom' && order.month === S.mi ? order : null;
};
const WORDS: Record<Live.MoveId, { n: string; d: string }> = {
  stock: {
    n: 'Buy more stock today',
    d: 'A quarter of a normal month’s baskets, at the spot price. What does not sell can spoil.',
  },
  shift: {
    n: 'Pay for extra shifts',
    d: 'Riders deliver a quarter faster for the rest of the month. The team is tired by the end of it.',
  },
  near: {
    n: 'Serve the nearer streets only',
    d: 'A fifth of orders are no longer taken for the rest of the month; the rest are delivered faster.',
  },
};
/** What the dark store shows from outside while its month is running (live-store.ts, `alarm`). */
function storeAlarm() {
  const order = storeOrder();
  if (!order) return null;
  const t = monthPart();
  return Live.alarm(
    Live.run(Industry.storeBase(industryInputs(), order, S.industry.last), order.live, t),
    t,
    order.live,
  );
}
/** What the dark store shows while its month is running. Null for any other business, or with nothing booked. */
export function storeInfo() {
  const order = storeOrder();
  if (!order) return null;
  const base = Industry.storeBase(industryInputs(), order, S.industry.last),
    t = monthPart(),
    made: Live.Move[] = order.live || [],
    whole = (r: Live.Run) => ({
      came: Math.round(r.came),
      served: Math.round(r.served),
      missed: Math.round(r.missed),
      turned: Math.round(r.turned),
      left: Math.round(r.left),
    }),
    now = Live.run(base, made, t),
    day = (f: number | null) => (f == null ? null : Math.min(30, Math.floor(f * 30) + 1));
  return {
    /** day of the month, 1 to 30 */
    day: day(t)!,
    booked: order.label,
    /** a month's orders and what the riders can carry in a month, as booked */
    demand: base.demand,
    dispatch: base.through,
    /** so far, with the pace at this moment as a month's worth (it changes when a move is made) */
    now: {
      ...whole(now),
      bound: now.bound,
      orders: Math.round(now.orders),
      riders: Math.round(now.riders),
      outDay: day(now.outAt),
      outByDay: day(now.outBy),
    },
    /** where the month ends if nothing more is done */
    end: whole(Live.run(base, made, 1)),
    moves: Live.IDS.map((id) => {
      const cost = Live.fee(id, order.value),
        done = made.some((m) => m.id === id);
      return {
        id,
        ...WORDS[id],
        fee: cost,
        morale: id === 'shift' ? Live.SHIFT_MORALE : 0,
        done,
        lock: done
          ? 'Done this month'
          : cost > S.cash || (cost > 0 && !cashKeep(cost))
            ? 'Keep one month of expenses in reserve'
            : '',
      };
    }),
  };
}
/** A move in the store in the middle of its month: { id: 'stock' | 'shift' | 'near', i: the month it was looking at }. */
export function storeMove(a: any) {
  const order = storeOrder();
  if (!order) return 'nothing booked';
  if (a.i !== S.mi) return no('The month changed. Look at the store again.');
  const id = a.id as Live.MoveId,
    t = monthPart(),
    why = Live.refuse(id, order.live, t);
  if (why) return why === 'done' ? no('That has been done this month.') : 'not now';
  const cost = Live.fee(id, order.value);
  if (cost > S.cash || (cost > 0 && !cashKeep(cost))) return no('Keep one month of expenses in reserve.');
  if (cost > 0) {
    S.cash -= OUT(cost, 'op', WORDS[id].n);
    S.fin.cur.ops += cost;
  }
  if (id === 'shift') apply({ morale: Live.SHIFT_MORALE });
  S.industry = {
    ...S.industry,
    order: { ...order, live: [...(order.live || []), { id, t: Math.round(t * 1000) / 1000 }] },
  };
  log(WORDS[id].n + (cost ? ' · ' + money(cost) : '') + '.');
}
/* ---- somebody minding the store ----
 * The acting COO already books the month's batch within a limit. With the founder's say-so they also mind the dark
 * store while the month runs: when its sign goes up (the shelves are empty or about to be) they look once, and buy
 * more stock if it pays: what the baskets sell for and what the customers kept are worth over the next three months,
 * against the price, within their monthly limit and the cash reserve. What they
 * did, or why they did not, is on their seat for the founder to read. Off unless the founder turns it on.
 */
const MINDER = 'coo';
/** How many months of a customer's spending the minder counts when weighing a purchase. */
const AHEAD = 3;
/** { on: true | false }: let the acting COO step in at the dark store, or stop them. */
export function storeMinder(a: any) {
  if (S.phase !== 'hq' || !S.clim || S.sector !== 'qcom') return 'not here';
  const seat = heldSeats()[MINDER];
  if (!seat) return no('Seat a COO first.');
  const held = seatsForWrite();
  if (a.on) held[MINDER].minds = 1;
  else delete held[MINDER].minds;
  log(
    seat.name +
      (a.on ? ' will mind the dark store during the month.' : ' will leave the dark store to you during the month.'),
  );
}
/** Called as the clock moves. At most one look a month. */
export function storeMind() {
  const seat = heldSeats()[MINDER];
  if (!seat?.minds || seat.minded === S.mi || S.mi < seat.from) return;
  const order = storeOrder();
  if (!order) return;
  const t = monthPart(),
    base = Industry.storeBase(industryInputs(), order, S.industry.last);
  if (!Live.alarm(Live.run(base, order.live, t), t, order.live)) return;
  seat.minded = S.mi;
  const who = mandateInfo().find((x) => x.key === MINDER),
    day = Math.min(30, Math.floor(t * 30) + 1);
  if (!who?.name || who.pid !== seat.pid) {
    seat.note = 'On hold. Your lead is unavailable or trust fell below 60.';
    return;
  }
  /* their judgement: what the extra baskets sell for, and what the customers kept and won are worth over the next
     AHEAD months, against the price. The same arithmetic the month is settled on (industry.ts). */
  const x = industryInputs(),
    cost = Live.fee('stock', order.value),
    was = Live.settle(base, order.live),
    then = Live.settle(base, [...(order.live || []), { id: 'stock', t }]),
    customers = 0.48 * (then.served - was.served) + 0.22 * (was.missed - then.missed),
    each = x.users > 0 ? x.revenue / x.users : 0,
    gain = Math.round((order.value * (then.served - was.served)) / base.n + customers * each * AHEAD) - cost;
  if (gain <= 0)
    seat.note = `${seat.name} looked at the shelves on day ${day} and judged more stock not worth ${money(cost)}.`;
  else if (order.fee + cost > seat.budget)
    seat.note = `${seat.name} wanted more stock on day ${day}, but ${money(cost)} would go over the monthly limit.`;
  else if (cost > S.cash || !cashKeep(cost))
    seat.note = `${seat.name} wanted more stock on day ${day}, but the cash reserve comes first.`;
  else {
    const error = storeMove({ id: 'stock', i: S.mi });
    seat.note = error
      ? `${seat.name} could not buy stock on day ${day}.`
      : `${seat.name} bought more stock on day ${day} for ${money(cost)}.`;
  }
  log(seat.note);
}
/* ---- a named person in charge of the works (../in-charge.ts) ---- */
/** The person in charge and how long they have been, as of a month. Null with nobody, or once they have left. */
function chargeAt(month: number): (Charge.Who & { pid: string; from: number }) | null {
  const c = S.industry?.charge;
  if (!c || month < c.from) return null;
  const p = (S.ppl || []).find((p: any) => p.id === c.pid && !p.gone);
  return p && Charge.can(p.tr)
    ? { pid: p.id, n: p.n, tr: p.tr, trust: p.trust ?? 50, months: month - c.from, from: c.from }
    : null;
}
/** A month's result with the person in charge's part in it. The forecast shown and the month settled both pass through here. */
function led<R extends { users: number; debt: number; sales: number; summary: string }>(
  r: R,
  month: number,
): R & { morale?: number } {
  const w = chargeAt(month),
    t = w && Charge.tilt(r, w, money);
  if (!t) return r;
  return {
    ...r,
    users: r.users + t.users,
    debt: r.debt + t.debt,
    sales: r.sales + t.sales,
    morale: t.morale,
    summary: r.summary + ' · ' + t.note,
  };
}
/** Why this person cannot be given standing work, or ''. One person, one job: the works, an executive's seat, a branch
    city, or the head of the sales office or marketing (office-heads.ts). */
export function jobLock(p: any): string {
  if (!Charge.can(p.tr)) return 'Has their own part in the company';
  if (Object.values(heldSeats()).some((v: any) => v.pid === p.id)) return 'Acting as an executive';
  const city = Object.keys(S.leads || {}).find((c) => S.leads[c] === p.id);
  if (city) return 'Leading ' + city;
  if (S.industry?.charge?.pid === p.id) return 'In charge of the works';
  const office = Object.keys(S.heads || {}).find((o) => S.heads[o]?.pid === p.id);
  if (office) return 'At the head of ' + bname(office);
  return '';
}
/** Who is in charge of the works and who could be. Null where the company has no works yet. */
export function chargeInfo() {
  if (!S?.clim || S.phase !== 'hq' || !Industry.config(S.sector)) return null;
  const c = S.industry?.charge,
    now = chargeAt(S.mi),
    row = (p: any, months: number) => ({
      pid: p.id,
      name: p.n,
      tr: p.tr,
      trust: p.trust ?? 50,
      ...Charge.STYLE[p.tr as Charge.Trait],
      /** how much of what they can give they give now: 1, 0.5 or 0 by trust, a quarter more once seasoned */
      heart: Charge.heart(p.trust ?? 50, months),
    });
  const holder = c && (S.ppl || []).find((p: any) => p.id === c.pid && !p.gone);
  return {
    /** the month someone put in charge now would start: this one, unless its plan is already booked */
    from: S.industry?.order ? S.mi + 1 : S.mi,
    seasoned: Charge.SEASONED,
    holder:
      holder && c
        ? {
            ...row(holder, Math.max(0, S.mi - c.from)),
            from: c.from,
            months: Math.max(0, S.mi - c.from),
            started: !!now,
          }
        : null,
    people: (S.ppl || [])
      .filter((p: any) => !p.gone && p.id !== holder?.id)
      .map((p: any) => ({
        ...(Charge.can(p.tr) ? row(p, 0) : { pid: p.id, name: p.n, tr: p.tr, trust: p.trust ?? 50 }),
        lock: jobLock(p),
      })),
  };
}
/** { id: a person } puts them in charge of the works; with no id, takes whoever is there off it. */
export function inCharge(a: any) {
  if (S.phase !== 'hq' || !S.clim || !Industry.config(S.sector)) return 'not here';
  const c = S.industry?.charge;
  if (!a.id) {
    if (!c) return 'nobody is in charge';
    const { charge, ...rest } = S.industry;
    S.industry = rest;
    log(c.name + ' is no longer in charge of the works.');
    return;
  }
  const p = (S.ppl || []).find((p: any) => p.id === a.id && !p.gone);
  if (!p) return 'no such person';
  if (c?.pid === p.id) return no(p.n + ' is already in charge.');
  const lock = jobLock(p);
  if (lock) return no(p.n + ': ' + lock.toLowerCase() + '.');
  const from = S.industry?.order ? S.mi + 1 : S.mi;
  S.industry = { ...S.industry, charge: { pid: p.id, name: p.n, from } };
  log(p.n + ' is in charge of the works' + (from > S.mi ? ' from next month.' : '.'));
}
export function industryClose() {
  const history = S.industry,
    order = history?.order;
  if (!order || S.phase !== 'hq' || order.month >= S.mi) return;
  const result = led(Industry.forecast(industryInputs(), order, history.last), order.month);
  // Six months after a career decision, a trusted lead can rescue one troubled delivery.
  const lead = (S.ppl || []).find(
    (p: any) => p.career?.stage === 'lead' && p.trust >= 70 && !p.career.rescue && S.mi >= p.career.at + 6,
  );
  if (lead && (result.debt > 0 || result.users < 0)) {
    const saved = Math.min(2, Math.max(0, result.debt));
    const retained = Math.max(0, -result.users);
    lead.career.rescue = S.mi;
    result.debt -= saved;
    result.users += retained;
    result.summary +=
      ' · ' + lead.n + ' prevented ' + saved + ' operations debt and retained ' + retained + ' customers';
    const memory = 'You gave me the time to train a backup. Today we needed one.';
    recordPage('rescue-' + lead.id, lead.n + ' stepped in', memory, 'opsl', lead.n);
    inboxAdd({ from: lead.n, title: 'We covered the gap', text: memory + ' ' + result.summary });
  }
  history.last = { ...result, fee: order.fee, label: order.label, local: order.local, district: order.district };
  delete history.order;
  if (history.charge && !(S.ppl || []).some((p: any) => p.id === history.charge.pid && !p.gone)) {
    log(history.charge.name + ' has left. Nobody is in charge of the works.');
    delete history.charge;
  }
  S.users += result.users;
  S.opsDebt = Math.max(0, (S.opsDebt || 0) + result.debt);
  if (result.morale) apply({ morale: result.morale });
  S.cash += IN(result.sales, 'sale', order.label);
  S.fin.cur.sale = (S.fin.cur.sale || 0) + result.sales;
  const change = (result.users > 0 ? '+' : '') + fmt(result.users);
  log(order.label + ' · ' + result.summary + ' · ' + change + ' customers', result.users < 0 ? 'bad' : 'good');
  if (!QUIET) toast(order.label + ' · ' + change + ' customers');
}

export const opsCfg = () => (OPS as Record<string, any>)[S.sector] || OPS[ARCH()] || OPS.software;
