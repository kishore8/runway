/*
 * The fortnight's work, in the building it is done in.
 *
 * A fortnight is planned on one page: a calendar of half-days and a list of things to do (fortnight-screen.ts). But
 * each of those things is somebody's work, done somewhere: the fix is built in the lab, the calls are made where
 * customers are looked after, the review is prepared at headquarters. This file says where, and shows each building
 * the fortnight's work that belongs to it: what is planned or running there and who has it, and for work not yet
 * placed, a way to start it from that building: at the first half-day the rules allow, by the founder or handed to
 * the team's lead.
 *
 * Nothing about the fortnight's rules changes. The button sends the move the calendar page sends (add this work at
 * this half-day), with the half-day the engine itself lists as the earliest allowed; what the engine refuses, and
 * why, is shown in its words. The calendar page is still there for choosing a different half-day or moving things.
 *
 * Words and layout only. Styles: `.fh-` in app/monsoon.css.
 */
import type { Built } from './workplace.ts';

/* Where each kind of fortnight work is done: the first of these that stands in the city, else headquarters. `works`
   is the company's works (lib/engine/works.ts). */
export const HOME: Record<string, string[]> = {
  'call-customers': ['hub', 'sales'],
  'lend-support': ['hub', 'sales'],
  'big-account': ['sales'],
  promotion: ['mkt', 'sales'],
  'full-fix': ['lab', 'works'],
  'narrow-fix': ['lab', 'works'],
  'prepare-review': ['hq'],
  'work-weekend': ['hq'],
  overtime: ['hub', 'sales'],
};

/** The building a piece of fortnight work is done in, out of the finished buildings of this city. */
export function homeOf(action: string, here: Built[], works?: number | null): Built | null {
  const done = here.filter((b) => b.lvl > 0);
  for (const t of [...(HOME[action] || []), 'hq']) {
    const at =
      t === 'works'
        ? done.find((b) => works != null && b.i === works && b.t !== 'hq')
        : done.filter((b) => b.t === t).sort((a, b) => b.lvl - a.lvl || a.i - b.i)[0];
    if (at) return at;
  }
  return null;
}
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
/** "Monday", "Thursday of week two", for a half-day slot (0 to 19). */
export const whenOf = (slot: number) => {
  const day = Math.floor(slot / 2) + 1;
  return `${DAYS[(day - 1) % 5]}${slot % 2 ? ' afternoon' : ''}${day > 5 ? ' of week two' : ''}`;
};

type Kit = { esc: (s: any) => string; money: (n: number) => string };
/** The fortnight as the engine reports it (E.fortnightInfo()): its state and the work on offer. */
export type Fortnight = {
  st: string;
  cur: null | { actions: any[]; hold?: any };
  /** the fortnight that last ended: its one-line receipt and the pieces of work that were on its plan */
  last?: null | { line?: string; did?: { id: string; n: string; done: boolean; by?: string }[] };
  /** true in the month it ended */
  fresh?: boolean;
};

/** The fortnight's work that belongs to building `i`. */
export function workAt(
  fn: Fortnight | null | undefined,
  here: Built[],
  works: number | null | undefined,
  i: number,
): any[] {
  if (!fn?.cur || (fn.st !== 'plan' && fn.st !== 'run')) return [];
  return fn.cur.actions.filter((a: any) => homeOf(a.id, here, works)?.i === i);
}

export function fortnightHere(fn: Fortnight | null | undefined, list: any[], kit: Kit): string {
  if (!fn?.cur || !list.length) return '';
  const { esc, money } = kit,
    waiting = !!fn.cur.hold;
  const row = (a: any) => {
    const cost = [
      a.halfDays ? `${a.halfDays} half-day${a.halfDays === 1 ? '' : 's'} of your time` : a.gives ? '' : 'None of your time',
      a.cash ? money(a.cash) : '',
      ...(a.with || []),
    ]
      .filter(Boolean)
      .join(' · ');
    let state = '';
    if (a.item)
      state = `<em>${a.item.st === 'done' ? 'Done' : a.item.st === 'on' ? 'Under way' : 'Planned'}${!a.gives && a.item.st !== 'done' ? ' · from ' + whenOf(a.item.s) : ''}${a.item.by ? ' · ' + esc(a.item.by) + ' has it' : ''}</em>`;
    else if (waiting) state = '<span class="muted">Read what you found on the calls first.</span>';
    else {
      const mine = a.slots?.length
          ? `<button type="button" class="btn alt sm" data-act="fnHere" data-v="${esc(a.id)}|${a.slots[0]}">${a.halfDays ? 'Do it from ' + whenOf(a.slots[0]) : a.gives ? 'Plan it' : 'Start it on ' + whenOf(a.slots[0])}</button>`
          : '',
        theirs = a.hand?.slots?.length
          ? `<button type="button" class="btn alt sm" data-act="fnHere" data-v="${esc(a.id)}|${a.hand.slots[0]}|1">Hand it to ${esc(a.hand.to)} from ${whenOf(a.hand.slots[0])}</button>`
          : '';
      state =
        mine || theirs
          ? `<div class="fh-do">${mine}${theirs}</div>${theirs && a.hand.takes?.filter(Boolean).length ? `<span class="muted">Handed over, it takes ${esc(a.hand.takes.filter(Boolean).join(', '))}.</span>` : ''}`
          : `<span class="muted">${esc(a.why || 'Not this fortnight.')}</span>`;
    }
    return `<li><b>${esc(a.n)}</b>${cost ? `<span>${esc(cost)}</span>` : ''}${state}</li>`;
  };
  /* It can be begun from any building that has its work, once something is on the plan: the count is of the whole
     company's plan, so the founder knows what beginning sets going. */
  const planned = fn.cur.actions.filter((a: any) => a.item).length,
    begin =
      fn.st === 'plan' && planned && !waiting
        ? `<div class="fh-begin"><button type="button" class="btn sm" data-act="fnBegin">Begin the fortnight</button><span class="muted">${planned} ${planned === 1 ? 'thing is' : 'things are'} on the plan across the company. Once it begins the days run.</span></div>`
        : '';
  return `<section class="fh" aria-label="This fortnight, here"><small>${fn.st === 'plan' ? 'This fortnight, here · not begun yet' : 'This fortnight, here'}</small><ul>${list.map(row).join('')}</ul>${begin}<button type="button" class="btn alt sm" data-act="fortnightOpen">The whole fortnight</button></section>`;
}

/* ---- afterwards: what the fortnight that just ended did in this building ---- */
/** The pieces of the last fortnight's plan that belonged to building `i`. Empty unless it ended this month and no new one is on. */
export function didAt(
  fn: Fortnight | null | undefined,
  here: Built[],
  works: number | null | undefined,
  i: number,
): { id: string; n: string; done: boolean; by?: string }[] {
  if (!fn?.fresh || !fn.last?.did || fn.st === 'plan' || fn.st === 'run') return [];
  return fn.last.did.filter((d) => homeOf(d.id, here, works)?.i === i);
}
export function fortnightDone(
  fn: Fortnight | null | undefined,
  list: { id: string; n: string; done: boolean; by?: string }[],
  kit: Kit,
): string {
  if (!fn?.last || !list.length) return '';
  const { esc } = kit;
  const row = (d: { n: string; done: boolean; by?: string }) =>
    `<li><b>${esc(d.n)}</b><em>${d.done ? 'Done' : 'Not finished'}${d.by ? ' · ' + esc(d.by) + ' had it' : ''}</em></li>`;
  return `<section class="fh" aria-label="The fortnight that just ended, here"><small>The fortnight that just ended, here</small><ul>${list.map(row).join('')}</ul>${fn.last.line ? `<p>${esc(fn.last.line)}</p>` : ''}<button type="button" class="btn alt sm" data-act="fortnightOpen">What it came to</button></section>`;
}

/* ---- from outside: which buildings have fortnight work still to place ---- */
/** The longest name of a piece of work that a sign over a building shows in full. */
export const SIGN = 28;
export type Waiting = { i: number; n: number; /** the sign's words */ label: string; why: string };
/** Work the fortnight's rules would still take, and nobody has placed. */
const open = (a: any) => !a.item && ((a.slots && a.slots.length) || (a.hand && a.hand.slots && a.hand.slots.length));
/**
 * The buildings with fortnight work waiting, one entry each. Nothing once every piece is placed, refused or done,
 * nothing while the founder still has to read what was found, and nothing with no fortnight on.
 */
export function waiting(fn: Fortnight | null | undefined, here: Built[], works?: number | null): Waiting[] {
  if (!fn?.cur || (fn.st !== 'plan' && fn.st !== 'run') || fn.cur.hold) return [];
  const by = new Map<number, any[]>();
  for (const a of fn.cur.actions.filter(open)) {
    const at = homeOf(a.id, here, works);
    if (at) by.set(at.i, [...(by.get(at.i) || []), a]);
  }
  return [...by.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([i, list]) => ({
      i,
      n: list.length,
      /* the work's own name where it fits on a sign, its short name where it does not */
      label:
        list.length === 1
          ? `Fortnight · ${String(list[0].n).length <= SIGN ? list[0].n : list[0].s || list[0].n}`
          : `Fortnight · ${list.length} things to plan`,
      why: list.map((a) => a.n).join(' · '),
    }));
}
