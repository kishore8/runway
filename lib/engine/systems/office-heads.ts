/* The heads of the sales office and of marketing, in the game: who holds each post (`S.heads`), what it does to what
   the buildings make, and what is counted when a month closes. The rule is ../office-heads.ts. Nobody is at the head
   unless the founder says so, and then nothing here changes anything. */
import { S } from '../state.ts';
import * as Heads from '../office-heads.ts';
import { heart, SEASONED } from '../in-charge.ts';
import { apply } from './effect-rules.ts';
import { jobLock, worksInfo } from './operations.ts';
import { bname, log, no } from '../core.ts';

const isOffice = (t: any): t is Heads.Office => Heads.OFFICES.includes(t);
const post = (o: Heads.Office) => S.heads?.[o] as { pid: string; name: string; from: number } | undefined;
const person = (id: string) => (S.ppl || []).find((p: any) => p.id === id && !p.gone);
const headOf = (p: any, from: number, month: number): Heads.Head => ({
  tr: p.tr,
  trust: p.trust ?? 50,
  months: Math.max(0, month - from),
});
/** Income fell in the month that closed last. */
const falling = () => {
  const h = S.hist || [];
  return h.length > 1 && h[h.length - 1] < h[h.length - 2];
};

/** What the person at the head does to what this kind of building makes: 1 with nobody, or before they start. */
export function headMakes(t: any): number {
  if (!isOffice(t)) return 1;
  const c = post(t);
  if (!c || S.phase !== 'hq' || S.mi < c.from) return 1;
  const p = person(c.pid);
  return p ? Heads.makes(t, headOf(p, c.from, S.mi), falling()) : 1;
}
function settle(x: Heads.Close) {
  if (x.sat) for (const a of S.accts || []) a.sat = Math.max(0, Math.min(100, (a.sat ?? 60) + x.sat));
  if (x.hype || x.morale) apply({ ...(x.hype ? { hype: x.hype } : {}), ...(x.morale ? { morale: x.morale } : {}) });
}
/** Once a month, for the month that has just closed. */
export function headsMonth() {
  if (!S.heads || S.phase !== 'hq') return;
  const closed = S.mi - 1;
  for (const o of Heads.OFFICES) {
    const c = post(o);
    if (!c) continue;
    const p = person(c.pid);
    if (!p) {
      log(c.name + ' has left. Nobody is at the head of ' + bname(o) + '.');
      delete S.heads[o];
    } else if (closed >= c.from) settle(Heads.close(o, headOf(p, c.from, closed)));
  }
}

/** Who is at the head of this kind of building and who could be, in the same shape as the works (chargeInfo). Null
    where there is no such building, and where it is the company's works: that building has its own person in charge. */
export function headInfo(o: any) {
  if (!S?.clim || S.phase !== 'hq' || !isOffice(o) || !S.b.some((b: any) => b.t === o && b.lvl > 0)) return null;
  if (worksInfo()?.t === o) return null;
  const c = post(o),
    holder = c && person(c.pid);
  const row = (p: any, months: number) => {
    const s = (Heads.HEADS[o] as any)[p.tr];
    const base = { pid: p.id, name: p.n, tr: p.tr, trust: p.trust ?? 50 };
    return s ? { ...base, n: s.n, give: s.give, take: s.take, heart: heart(p.trust ?? 50, months) } : base;
  };
  return {
    from: S.mi + 1,
    seasoned: SEASONED,
    falling: falling(),
    holder:
      holder && c
        ? {
            ...row(holder, Math.max(0, S.mi - c.from)),
            from: c.from,
            months: Math.max(0, S.mi - c.from),
            started: S.mi >= c.from,
          }
        : null,
    people: (S.ppl || [])
      .filter((p: any) => !p.gone && p.id !== holder?.id)
      .map((p: any) => ({ ...row(p, 0), lock: jobLock(p) })),
  };
}
/** { t: 'sales' or 'mkt', id: a person } puts them at its head from next month; with no id, takes whoever is there off it. */
export function officeHead(a: any) {
  const info = headInfo(a.t);
  if (!info) return 'not here';
  const o = a.t as Heads.Office,
    c = post(o);
  const leave = () => {
    const p = c && person(c.pid);
    // what the building made so far this month is kept, so the month's cost is too
    if (c && p && S.mi >= c.from) settle(Heads.close(o, headOf(p, c.from, S.mi), true));
    if (c) delete S.heads[o];
  };
  if (!a.id) {
    if (!c) return 'nobody is at the head';
    leave();
    log(c.name + ' is no longer at the head of ' + bname(o) + '.');
    return;
  }
  const p = person(a.id);
  if (!p) return 'no such person';
  if (c?.pid === p.id) return no(p.n + ' is already at its head.');
  const lock = jobLock(p);
  if (lock) return no(p.n + ': ' + lock.toLowerCase() + '.');
  leave();
  S.heads = { ...S.heads, [o]: { pid: p.id, name: p.n, from: S.mi + 1 } };
  log(p.n + ' will be at the head of ' + bname(o) + ' from next month.');
}
