/*
 * A founder's fortnight: ten working days, a few half-days of the founder's own time, teams that can be booked for
 * days at a time, and work that finishes on a day.
 *
 * The month clock of the game stays as it is. A fortnight is twenty half-day slots laid over half a month of that
 * clock; systems/fortnight.ts says how many seconds a slot lasts and applies what happened to the company.
 *
 * Pure rules, and no dice: the same situation and the same plan give the same fortnight, with or without the AI and
 * whatever the buttons were called or the order they were shown in. An action is known by its id; its words live in
 * the scenario file (fortnight-squeeze.ts) and decide nothing.
 *
 * In one slot things always happen in this order, so two things due at the same time cannot swap places:
 *   1. a meeting or deadline due now reads what exists so far
 *   2. work scheduled for this slot starts (by action id): it is paid for here, once
 *   3. on an afternoon slot: the day's complaints arrive (by cause), then the day's complaints are closed
 *   4. work that finishes now is delivered (by action id)
 *   5. the rival's move for this slot
 *   6. after the last slot, the fortnight closes
 */

export const SLOTS = 20;
export const DAYS = 10;
/** Slot 0 is Monday morning of week one, slot 19 Friday afternoon of week two. */
export const dayOf = (slot: number) => Math.floor(slot / 2) + 1;
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const dayName = (day: number) => DAY_NAMES[(day - 1) % 5];
export const weekOf = (day: number) => (day <= 5 ? 1 : 2);
/** Part `i` (from 0) of `n` things spread evenly over `over` days, in whole numbers that add up to exactly `n`. */
export const share = (n: number, over: number, i: number) =>
  i < 0 || i >= over ? 0 : Math.floor((n * (i + 1)) / over) - Math.floor((n * i) / over);

/** `standing`: a lead the founder can hand work to. Named, trusted, and here long enough to act without asking */
/** How a lead stands with the founder. */
export type Mind = { trust: number; said?: string };
export type Team = { id: string; n: string; lead?: string; units?: number; standing?: boolean };
export type Book = { team: string; days: number } | { team: string; withFounder: true };
export type Effect =
  /** fewer complaints of this cause arrive: `n` over a whole fortnight, counted from the day the work starts */
  | { k: 'prevent'; cause: string; n: number }
  /** the work itself brings `n` more complaints, between its first day and the end of the fortnight */
  | { k: 'cases'; cause: string; n: number }
  /** `n` more complaints closed, over the days the borrowed people are booked */
  | { k: 'close'; n: number; days: number }
  /** a count that is kept apart from the others (stores live, payers on trial, merchants not onboarded) */
  | { k: 'metric'; key: string; n: number }
  /** something that can be shown to somebody: it exists from the slot after the work is done */
  | { k: 'evidence'; id: string }
  /** the founder learns this, if it is true of this company and not already known */
  | { k: 'discover'; fact: string }
  /** whatever evidence exists is put in order for the meeting. It adds none */
  | { k: 'prepare' };

export type ActionDef = {
  id: string;
  halfDays: number;
  cash?: number;
  book?: Book[];
  /** working days from the day it starts until it is done, or 'end' for the last day of the fortnight.
      Without it: when the founder's own half-days end */
  takes?: number | 'end';
  /** the last slot the founder's part may end on (a review is prepared before the meeting, not after) */
  latest?: number;
  /** a fact the founder must have learnt before this can be offered */
  needs?: string;
  /** the one half-day it can go on (the weekend falls after Friday of week one, and nowhere else) */
  at?: number;
  /** half-days of the founder's own time this adds to the fortnight: a weekend worked */
  gives?: number;
  tag?: string;
  /**
   * The lead who can take the founder's part of this, and what that costs: `close` complaints their own team does not
   * close while they are away from it, `slower` working days more than with the founder in the room, `cold` when an
   * outsider who is owed something notices that the founder did not come to explain it.
   */
  hand?: { team: string; close?: number; slower?: number; cold?: boolean };
  effects: Effect[];
};

export type Situation = {
  founderHalfDays: number;
  cash: number;
  /** monthly net burn. Only read to say what a spend means in months; the game's ledger posts the burn itself */
  burn: number;
  cases: { open: number; arrive: Record<string, number>; close: number };
  teams: Team[];
  /** true of this company whether or not the founder knows it yet */
  truths: string[];
  known: string[];
  /**
   * `promised`: evidence owed at this meeting. `wants`: evidence they will ask for if it is missing and nothing was promised.
   * `settles`: larger work that, once it exists, means the smaller thing is no longer owed (the whole fix, for a pilot)
   */
  /** `buyer`: a company with a sale offer open is visited by the buyer, who does not come back to ask twice */
  meeting?: { slot: number; who: string; promised?: string; wants?: string; settles?: string[]; buyer?: boolean };
  rival?: { n: string; budget: number; weekCost: number; pull: number };
  /** what the scenario's actions do for this company: read by the scenario, never by the screen */
  n: Record<string, number>;
  /** names and other words the scenario needs to speak about this company */
  w: Record<string, string>;
};

/** `by`: the team whose lead was handed the founder's part */
export type Item = { a: string; s: number; st: 'set' | 'on' | 'done' | 'void'; why?: string; by?: string };
export type Ev = { s: number; k: string; a?: string; c?: string; n?: number; t?: string };
export type Meeting = { s: number; kept: boolean | null; prepared: boolean; evid: string[]; open: number; asked?: string; cold?: boolean };
export type Fortnight = {
  v: 1;
  id: string;
  sit: Situation;
  /** every accepted change adds one. A command carries the number it saw, so a second tap or an old page changes nothing */
  rev: number;
  /** slots fully played */
  at: number;
  plan: Item[];
  open: number;
  /** closing hours not used yet: a team that had nothing to close on Monday can catch up on Tuesday */
  spare: number;
  got: Record<string, number>;
  saved: Record<string, number>;
  closed: number;
  spent: number;
  known: string[];
  evid: { id: string; s: number }[];
  prep: number | null;
  /** who prepared the review, when it was not the founder */
  prepBy?: string;
  metrics: Record<string, number>;
  rival?: { budget: number; weeks: number };
  meet?: Meeting;
  /** a discovery stops the fortnight until the founder has seen it: it changes what can be done */
  hold?: { fact: string; a: string };
  ev: Ev[];
  done?: boolean;
};

export function open(id: string, sit: Situation): Fortnight {
  return {
    v: 1,
    id,
    sit,
    rev: 0,
    at: 0,
    plan: [],
    open: sit.cases.open,
    spare: 0,
    got: {},
    saved: {},
    closed: 0,
    spent: 0,
    known: [...sit.known],
    evid: [],
    prep: null,
    metrics: {},
    rival: sit.rival && { budget: sit.rival.budget, weeks: 1 },
    ev: [],
  };
}

const live = (i: Item) => i.st !== 'void';
/** The half-days the founder's part of the work takes: the founder's own, or the lead's when it was handed over. */
const partSlots = (i: Pick<Item, 's'>, d: ActionDef) => Array.from({ length: d.halfDays }, (_, k) => i.s + k);
const founderSlots = (i: Item, d: ActionDef) => (i.by ? [] : partSlots(i, d));
/** The last slot of the work: the founder's half-days, or the team's days if those run longer. */
export const doneSlot = (s: number, d: ActionDef, handed = false) =>
  // (work that takes none of the founder's weekday time, a weekend, is done on the half-day it is put on)
  d.takes === 'end' ? SLOTS - 1 : Math.max(s + Math.max(1, d.halfDays) - 1, d.takes ? (dayOf(s) - 1 + d.takes + (handed ? d.hand?.slower || 0 : 0)) * 2 - 1 : 0);
const byId = (defs: ActionDef[]) => Object.fromEntries(defs.map((d) => [d.id, d])) as Record<string, ActionDef>;

/** The founder's own half-days this fortnight: what they came with, and any weekend they have put on the calendar. */
export function founderHas(f: Pick<Fortnight, 'plan' | 'sit'>, defs: ActionDef[]) {
  const D = byId(defs);
  return f.sit.founderHalfDays + f.plan.filter(live).reduce((n, i) => n + (D[i.a]?.gives || 0), 0);
}
export function founderUsed(f: Fortnight, defs: ActionDef[]) {
  const D = byId(defs);
  return f.plan.filter((i) => live(i) && !i.by).reduce((n, i) => n + (D[i.a]?.halfDays || 0), 0);
}
/** Money promised to work that has not started yet. */
export function reserved(f: Fortnight, defs: ActionDef[]) {
  const D = byId(defs);
  return f.plan.filter((i) => i.st === 'set').reduce((n, i) => n + (D[i.a]?.cash || 0), 0);
}
/** Who has each team on each day: the calendar the screen shows when a booking is refused. */
export function bookings(f: Fortnight, defs: ActionDef[]) {
  const D = byId(defs);
  const out: { team: string; a: string; from: number; to: number; slots?: number[] }[] = [];
  for (const i of f.plan.filter(live)) {
    const d = D[i.a];
    if (!d) continue;
    const part = { from: dayOf(i.s), to: dayOf(i.s + d.halfDays - 1), slots: partSlots(i, d) };
    for (const b of d.book || []) {
      if ('withFounder' in b) out.push({ team: b.team, a: i.a, ...part });
      else out.push({ team: b.team, a: i.a, from: dayOf(i.s), to: dayOf(i.s) + b.days - 1 });
    }
    // the lead who was handed it is busy for the half-days the founder would have been
    if (i.by && !(d.book || []).some((b) => 'withFounder' in b && b.team === i.by)) out.push({ team: i.by, a: i.a, ...part });
  }
  return out;
}

export type Refusal =
  | 'over' | 'stale' | 'unknown' | 'duplicate' | 'past' | 'late' | 'locked' | 'time' | 'busy' | 'short' | 'booked'
  | 'cash' | 'started' | 'hold' | 'cannot-hand' | 'no-lead' | 'handed' | 'fixed';
export type Answer = { ok: true } | { ok: false; why: Refusal; team?: string };
const no = (why: Refusal, team?: string): Answer => ({ ok: false, why, ...(team ? { team } : {}) });

/**
 * Could this action start in this slot? Nothing is changed. `cash` is what the company has now.
 * `by`: the founder hands their part to the lead. It takes none of the founder's time, and only one thing a fortnight
 * can be handed over.
 */
export function check(f: Fortnight, defs: ActionDef[], a: string, s: number, cash: number, by = false): Answer {
  if (f.done) return no('over');
  const d = byId(defs)[a];
  if (!d) return no('unknown');
  if (d.needs && !f.known.includes(d.needs)) return no('locked');
  if (f.plan.some((i) => i.a === a && live(i))) return no('duplicate');
  if (!Number.isInteger(s) || s < f.at || s < 0) return no('past');
  if (d.at != null && s !== d.at) return no('fixed');
  const end = s + d.halfDays - 1;
  if (by) {
    if (!d.hand) return no('cannot-hand');
    if (!f.sit.teams.find((t) => t.id === d.hand!.team)?.standing) return no('no-lead', d.hand.team);
    if (f.plan.some((i) => live(i) && i.by)) return no('handed');
  }
  if (end >= SLOTS || doneSlot(s, d, by) >= SLOTS || (d.latest != null && end > d.latest)) return no('late');
  const D = byId(defs);
  const mine = new Set(partSlots({ s }, d));
  if (!by) {
    if (founderUsed(f, defs) + d.halfDays > founderHas(f, defs) + (d.gives || 0)) return no('time');
    if (f.plan.filter(live).some((i) => D[i.a] && founderSlots(i, D[i.a]).some((x) => mine.has(x)))) return no('busy');
  }
  const taken = bookings(f, defs);
  const book: Book[] = [...(d.book || [])];
  if (by && !book.some((b) => 'withFounder' in b && b.team === d.hand!.team)) book.push({ team: d.hand!.team, withFounder: true });
  for (const b of book) {
    const team = f.sit.teams.find((t) => t.id === b.team);
    if (!team) return no('unknown', b.team);
    const units = team.units ?? 1;
    if ('withFounder' in b) {
      for (const slot of mine)
        if (taken.filter((t) => t.team === b.team && (t.slots ? t.slots.includes(slot) : t.from <= dayOf(slot) && dayOf(slot) <= t.to)).length >= units)
          return no('booked', b.team);
      continue;
    }
    const from = dayOf(s), to = from + b.days - 1;
    for (let day = from; day <= Math.min(to, DAYS); day++)
      if (taken.filter((t) => t.team === b.team && t.from <= day && day <= t.to).length >= units) return no('booked', b.team);
    if (to > DAYS) return no('short', b.team);
  }
  if ((d.cash || 0) > cash - reserved(f, defs)) return no('cash');
  return { ok: true };
}

type Cmd = { a: string; s?: number; rev: number; by?: boolean };
/** Put an action on the calendar. All of it happens or none of it does. */
export function schedule(f: Fortnight, defs: ActionDef[], c: Cmd, cash: number): Answer {
  if (c.rev !== f.rev) return no(f.done ? 'over' : 'stale');
  if (f.hold) return no('hold');
  const answer = check(f, defs, c.a, c.s as number, cash, !!c.by);
  if (!answer.ok) return answer;
  f.plan.push({ a: c.a, s: c.s as number, st: 'set', ...(c.by ? { by: byId(defs)[c.a].hand!.team } : {}) });
  f.rev++;
  return answer;
}
/** Take work that has not started off the calendar. Its time, people and money are free again. */
export function unschedule(f: Fortnight, c: Cmd, defs: ActionDef[] = []): Answer {
  if (c.rev !== f.rev) return no(f.done ? 'over' : 'stale');
  const k = f.plan.findIndex((i) => i.a === c.a && live(i));
  if (k < 0) return no('unknown');
  if (f.plan[k].st !== 'set') return no('started');
  // time that work on the calendar is already using cannot be given back
  const gives = byId(defs)[c.a]?.gives || 0;
  if (gives && founderUsed(f, defs) > founderHas(f, defs) - gives) return no('time');
  f.plan.splice(k, 1);
  f.rev++;
  return { ok: true };
}
/** Move unstarted work to another slot. If the new slot is refused, the old one is kept. */
export function reschedule(f: Fortnight, defs: ActionDef[], c: Cmd, cash: number): Answer {
  if (c.rev !== f.rev) return no(f.done ? 'over' : 'stale');
  const k = f.plan.findIndex((i) => i.a === c.a && live(i));
  if (k < 0) return no('unknown');
  if (f.plan[k].st !== 'set') return no('started');
  const [old] = f.plan.splice(k, 1);
  const answer = check(f, defs, c.a, c.s as number, cash, !!old.by);
  if (!answer.ok) {
    f.plan.splice(k, 0, old);
    return answer;
  }
  f.plan.splice(k, 0, { ...old, s: c.s as number });
  f.rev++;
  return answer;
}
/** The founder has seen what was found. The fortnight goes on. */
export function resume(f: Fortnight, rev: number): Answer {
  if (rev !== f.rev) return no(f.done ? 'over' : 'stale');
  if (!f.hold) return no('unknown');
  delete f.hold;
  f.rev++;
  return { ok: true };
}

const add = (o: Record<string, number>, k: string, n: number) => (o[k] = (o[k] || 0) + n);

/**
 * Play the fortnight up to (not including) slot `to`. `cash` is what the company has when this is called; work that
 * can no longer be paid for when its slot comes does not start, and the rest of the plan stays.
 * Stops early, after the slot it happened in, when the founder finds something out.
 * Returns the money spent by this call, for the ledger to post.
 */
export function advance(f: Fortnight, defs: ActionDef[], to: number, cash: number): number {
  const D = byId(defs);
  let paid = 0;
  const ev = (e: Ev) => f.ev.push(e);
  while (!f.done && !f.hold && f.at < Math.min(to, SLOTS)) {
    const s = f.at, day = dayOf(s);
    // 1. a meeting due now reads what exists so far
    const m = f.sit.meeting;
    if (m && m.slot === s) {
      const evid = f.evid.filter((e) => e.s <= s).map((e) => e.id).sort();
      f.meet = { s, kept: m.promised ? evid.includes(m.promised) : null, prepared: f.prep != null && f.prep < s, evid, open: f.open };
      // something owed is missing, and the founder sent somebody else's review instead of coming to explain it
      if (f.meet.kept === false && f.meet.prepared && f.prepBy) f.meet.cold = true;
      if (!m.promised && m.wants && !evid.includes(m.wants)) f.meet.asked = m.wants;
      ev({ s, k: 'meeting', n: f.open, t: f.meet.kept === false ? 'missing' : f.meet.kept ? 'kept' : f.meet.asked ? 'asked' : 'none' });
    }
    // 2. work scheduled for this slot starts
    for (const i of f.plan.filter((x) => x.st === 'set' && x.s === s).sort((x, y) => (x.a < y.a ? -1 : 1))) {
      const d = D[i.a];
      // work handed to a lead who is no longer there to take it does not start
      const gone = !!i.by && !f.sit.teams.find((t) => t.id === i.by)?.standing;
      if (!d || gone || (d.cash || 0) > cash - paid) {
        i.st = 'void';
        i.why = !d ? 'unknown' : gone ? 'gone' : 'cash';
        ev({ s, k: 'void', a: i.a, t: i.why });
        continue;
      }
      i.st = 'on';
      ev({ s, k: 'start', a: i.a });
      if (i.by) {
        // the lead's own team closes less while they are doing the founder's part
        f.spare -= d.hand?.close || 0;
        ev({ s, k: 'handed', a: i.a, t: i.by, n: d.hand?.close || 0 });
      }
      if (d.cash) {
        paid += d.cash;
        f.spent += d.cash;
        ev({ s, k: 'spend', a: i.a, n: d.cash });
      }
    }
    // 3. the day's complaints arrive, then the day's complaints are closed
    if (s % 2 === 1) {
      const running = f.plan.filter((i) => i.st === 'on' || i.st === 'done').sort((x, y) => (x.a < y.a ? -1 : 1));
      const causes = new Set(Object.keys(f.sit.cases.arrive));
      for (const i of running) for (const e of D[i.a]?.effects || []) if (e.k === 'cases') causes.add(e.cause);
      let capacity = share(f.sit.cases.close, DAYS, day - 1);
      for (const c of [...causes].sort()) {
        let arrive = share(f.sit.cases.arrive[c] || 0, DAYS, day - 1);
        let stopped = 0;
        for (const i of running) {
          const from = dayOf(i.s);
          for (const e of D[i.a]?.effects || []) {
            if (e.k === 'prevent' && e.cause === c) stopped += share(e.n, DAYS, day - 1);
            if (e.k === 'cases' && e.cause === c) arrive += share(e.n, DAYS - from + 1, day - from);
          }
        }
        stopped = Math.min(stopped, share(f.sit.cases.arrive[c] || 0, DAYS, day - 1));
        if (stopped) {
          add(f.saved, c, stopped);
          ev({ s, k: 'prevented', c, n: stopped });
        }
        if (arrive - stopped > 0) {
          add(f.got, c, arrive - stopped);
          f.open += arrive - stopped;
          ev({ s, k: 'arrived', c, n: arrive - stopped });
        }
      }
      for (const i of running) {
        const from = dayOf(i.s);
        for (const e of D[i.a]?.effects || []) if (e.k === 'close') capacity += share(e.n, e.days, day - from);
      }
      f.spare += capacity;
      const closed = Math.min(f.open, Math.max(0, f.spare));
      if (closed) {
        f.open -= closed;
        f.spare -= closed;
        f.closed += closed;
        ev({ s, k: 'closed', n: closed });
      }
    }
    // 4. work that finishes now is delivered
    for (const i of f.plan.filter((x) => x.st === 'on' && doneSlot(x.s, D[x.a], !!x.by) === s).sort((x, y) => (x.a < y.a ? -1 : 1))) {
      // a lead who left partway took the work with them: nothing is delivered
      if (i.by && !f.sit.teams.find((t) => t.id === i.by)?.standing) {
        i.st = 'void';
        i.why = 'gone';
        ev({ s, k: 'void', a: i.a, t: 'gone' });
        continue;
      }
      i.st = 'done';
      ev({ s, k: 'done', a: i.a });
      for (const e of D[i.a].effects) {
        if (e.k === 'evidence') {
          f.evid.push({ id: e.id, s: s + 1 });
          ev({ s, k: 'evidence', a: i.a, t: e.id });
        } else if (e.k === 'prepare') {
          f.prep = s;
          if (i.by && D[i.a].hand?.cold) f.prepBy = i.by;
        }
        else if (e.k === 'metric') {
          add(f.metrics, e.key, e.n);
          ev({ s, k: 'metric', a: i.a, t: e.key, n: e.n });
        } else if (e.k === 'discover') {
          if (f.sit.truths.includes(e.fact) && !f.known.includes(e.fact)) {
            f.known.push(e.fact);
            f.hold = { fact: e.fact, a: i.a };
            ev({ s, k: 'found', a: i.a, t: e.fact });
          } else ev({ s, k: 'nothing-new', a: i.a, t: e.fact });
        }
      }
    }
    // 5. the rival: its first week ends on Friday; a second week costs it the same again, and only if it can pay
    const r = f.sit.rival;
    if (r && f.rival && (s === 9 || s === 19) && f.rival.weeks >= (s === 9 ? 1 : 2)) {
      add(f.metrics, 'toRival', r.pull);
      ev({ s, k: 'rival-pull', n: r.pull });
    }
    if (r && f.rival && s === 9) {
      const pushed = f.plan.some((i) => (i.st === 'on' || i.st === 'done') && D[i.a]?.tag === 'campaign');
      if (pushed && f.rival.budget >= r.weekCost) {
        f.rival.budget -= r.weekCost;
        f.rival.weeks = 2;
        ev({ s, k: 'rival-extends', n: r.weekCost });
      } else ev({ s, k: pushed ? 'rival-broke' : 'rival-stops' });
    }
    f.at = s + 1;
    // 6. after the last slot, the fortnight closes
    if (f.at === SLOTS) {
      f.done = true;
      ev({ s, k: 'close', n: f.open });
    }
  }
  return paid;
}

/**
 * What the investor is still owed when the fortnight ends: what was promised and missing at the meeting, or what they
 * asked for there, unless it has arrived since or larger work has settled it. The receipt, what carries forward and the
 * follow-up all read this, so they cannot disagree.
 */
export function owing(f: Pick<Fortnight, 'sit' | 'meet' | 'evid'>): string | undefined {
  const m = f.sit.meeting;
  const what = f.meet?.asked || (f.meet?.kept === false ? m?.promised : undefined);
  if (!what || f.evid.some((e) => e.id === what || (m?.settles || []).includes(e.id))) return undefined;
  return what;
}

export type Carry = { id: string; n?: number; who?: string; what?: string; why?: string };
/** What the fortnight leaves behind for the months after it. */
export function carry(f: Fortnight, defs: ActionDef[]): Carry[] {
  const out: Carry[] = [];
  const m = f.sit.meeting;
  // missing at the meeting: it came later, or larger work has since made it unnecessary, or it is still owed
  if (m?.promised && f.meet?.kept === false)
    out.push({ id: f.evid.some((e) => e.id === m.promised) ? 'promise-late' : owing(f) ? 'promise-open' : 'promise-settled', who: m.who, what: m.promised });
  if (f.open > 0) out.push({ id: 'cases', n: f.open });
  for (const key of Object.keys(f.metrics).sort()) if (f.metrics[key]) out.push({ id: 'metric:' + key, n: f.metrics[key] });
  for (const i of f.plan) if (i.st === 'void') out.push({ id: 'not-started', what: i.a, why: i.why });
  const free = founderHas(f, defs) - founderUsed(f, defs);
  if (free > 0) out.push({ id: 'time-unused', n: free });
  return out;
}

/** The numbers of a finished fortnight, each with the events it was added up from. */
export function receipt(f: Fortnight) {
  const of = (...kinds: string[]) => f.ev.filter((e) => kinds.includes(e.k));
  return {
    opened: f.sit.cases.open,
    received: { n: Object.values(f.got).reduce((a, b) => a + b, 0), from: of('arrived') },
    prevented: { n: Object.values(f.saved).reduce((a, b) => a + b, 0), from: of('prevented') },
    closed: { n: f.closed, from: of('closed') },
    open: { n: f.open, from: of('arrived', 'closed') },
    spent: { n: f.spent, from: of('spend') },
    /** complaints a lead's own team did not close while the lead did the founder's part */
    handed: { n: of('handed').reduce((n, e) => n + (e.n || 0), 0), from: of('handed') },
    metrics: Object.fromEntries(Object.keys(f.metrics).sort().map((k) => [k, { n: f.metrics[k], from: f.ev.filter((e) => (e.k === 'metric' && e.t === k) || (k === 'toRival' && e.k === 'rival-pull')) }])),
    meeting: f.meet || null,
    rival: f.rival ? { ...f.rival, from: of('rival-extends', 'rival-broke', 'rival-stops', 'rival-pull') } : null,
  };
}

/* ---------- a scenario: what one kind of business brings to the fortnight ---------- */
/** What a company looks like to a scenario: plain figures and names, read by systems/fortnight.ts. */
export type Facts = {
  sector: string;
  /** what the business counts its customers in (payments, orders, seats): the game's own `users` */
  units: number;
  cash: number;
  burn: number;
  /** what the company pays out in a month, whatever it earns: the size its spending is measured against */
  costs: number;
  /** operations health, 0 to 100 */
  health: number;
  staff: Record<string, number>;
  city: string;
  people: { ops?: string; tech?: string; fin?: string };
  /**
   * What each lead brings to this fortnight from the ones before: how far they trust the founder (0 to 100) and what
   * they say about the last one, in their own words. A person does not start every fortnight as a stranger.
   */
  minds?: { ops?: Mind; tech?: Mind; fin?: Mind };
  /** the founder: fortnights of tiredness carried in (0 to 2), and how many leads can carry work without them */
  founder?: { tired: number; leaders: number };
  /** the funding climate the whole market is in: it reaches the rival and the investor as it reaches the company */
  climate?: 'boom' | 'normal' | 'winter';
  /** what this business calls those jobs */
  roles?: { ops?: string; tech?: string };
  /** which of them the founder can hand work to: a named person, trusted, who has been here a while */
  standing?: { ops?: boolean; tech?: boolean; fin?: boolean };
  rival?: { n: string; strength: number };
  /** an investor the company is in talks with */
  investor?: { id: string; n: string; buyer?: boolean };
  /** a customer account that has asked for something of its own */
  account?: { id: string; n: string; share: number };
  /** what earlier fortnights left behind */
  /** `cause`: which of the business's problems it has now, from 0. `seen`: fortnights closed with that one still unfixed */
  before?: {
    open?: number;
    built?: string[];
    known?: string[];
    /** something promised to one investor: `id` is theirs, and nobody else is owed it */
    owed?: { what: string; who: string; id?: string };
    cause?: number;
    seen?: number;
    /** the climate the last fortnight was played in: a change is announced */
    climate?: string;
  };
};
export type Outcome = {
  /** customers gained or lost now, in the game's own units */
  units: number;
  /** customers who count only if they come back next month */
  trial: { n: number; kept: number };
  /** how an investor's view of the company moves */
  fund: number;
  /** what the fortnight does to the company's name */
  hype: number;
  /** whether the account that asked got what it asked for (null: nobody asked) */
  account: boolean | null;
  open: number;
  /** what the fortnight costs the people in it: a weekend worked is felt */
  morale?: number;
  /** how tired the founder is going into the next one (0 to 2) */
  tired?: number;
};
export type Scenario = {
  id: string;
  fits: (sector: string) => boolean;
  read: (x: Facts) => Situation | null;
  actions: (f: Pick<Fortnight, 'sit' | 'known'>) => ActionDef[];
  outcome: (f: Fortnight) => Outcome;
  /** everything built that later fortnights should know about */
  built: (f: Fortnight) => string[];
  /** how many problems, one after another, this scenario has for a sector */
  causes?: (sector: string) => number;
  words: {
    /** `s` is the one or two words that fit a calendar square */
    action: Record<string, (w: Record<string, string>) => { n: string; s: string; t: string }>;
    team: (id: string, w: Record<string, string>) => string;
    found: (fact: string, w: Record<string, string>) => { from: string; text: string };
    evidence: (id: string, w: Record<string, string>) => string;
    cases: (w: Record<string, string>) => string;
    /** the people who have the problem, and how it looks from outside before anybody has asked them about it */
    trouble: (w: Record<string, string>) => { who: string; symptom: string };
    opening: (sit: Situation) => { lines: { from: string; text: string }[]; notes: string[] };
    receipt: (f: Fortnight) => string;
    carry: (f: Fortnight) => string[];
  };
};
/** The same situation with nothing planned: what would have happened anyway. */
export function untouched(sc: Scenario, sit: Situation): Fortnight {
  const f = open(sc.id, sit);
  advance(f, sc.actions(f), SLOTS, 0);
  return f;
}
