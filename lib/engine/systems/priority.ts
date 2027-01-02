/* What the academy, marketing and the finance people were told comes first, in the game (`S.prio`). The ways and the
   words are in ../priority.ts. A department that has not been told anything changes nothing. */
import { S } from '../state.ts';
import * as P from '../priority.ts';
import { bname, clamp, log, moneyLead, no, st } from '../core.ts';

const building = (t: string) => (S.b || []).some((b: any) => b.t === t && b.lvl > 0);
/** There is somebody to tell: the academy or the marketing building stands, or there is a finance person. */
const open = (t: P.Dept): boolean => S.phase === 'hq' && (t === 'fin' ? st('fin') > 0 || moneyLead() : building(t));
export const prioWorth = (what: P.What): number => (S.prio ? P.worth(what, S.prio, S.mi || 0, open) : 1);

/** What somebody learns in a month, in whole points: half a point comes every other month. */
export const learns = (points: number): number => Math.floor(points * prioWorth('learn') + ((S.mi || 0) % 2) / 2);
/** Once a month, for the month that has just closed. */
export function prioMonth() {
  if (!S.prio || S.phase !== 'hq') return;
  for (const t of P.DEPTS) {
    const at: P.Told | undefined = S.prio[t],
      d = at && (S.mi || 0) > at.from && open(t) ? P.way(t, at.k)?.drift : undefined;
    if (!d) continue;
    if (d.morale) S.morale = clamp(S.morale + d.morale);
    if (d.hype) S.hype = clamp(S.hype + d.hype);
    if (d.trust) for (const p of S.ppl || []) if (!p.gone) p.trust = Math.min(100, (p.trust ?? 50) + d.trust);
  }
}
/** For the screen: the three ways, which one it is on, and when it can change. Null where there is nobody to tell. */
export function prioInfo(t: any) {
  if (!S?.clim || !P.isDept(t) || !open(t)) return null;
  const at: P.Told | undefined = S.prio?.[t],
    mi = S.mi || 0;
  return {
    t,
    ask: P.WAYS[t].ask,
    now: at ? P.way(t, at.k)?.k || '' : '',
    starts: at ? Math.max(0, at.from - mi) : 0,
    held: P.held(at, mi),
    ways: P.WAYS[t].ways.map(({ k, n, line, more, less }) => ({ k, n, line, more, less })),
  };
}
/** { t: department, id: what comes first }; with no id, back to a bit of everything. */
export function prioAct(a: any) {
  const info = prioInfo(a.t);
  if (!info) return 'not now';
  const who = info.t === 'fin' ? 'The finance team' : bname(info.t);
  if (info.held)
    return no(
      `${who} has been told what comes first. It can change in ${info.held} month${info.held === 1 ? '' : 's'}.`,
    );
  if (!a.id) {
    if (!info.now) return 'nothing to change';
    const { [info.t]: _, ...rest } = S.prio;
    if (Object.keys(rest).length) S.prio = rest;
    else delete S.prio;
    log(`${who} goes back to a bit of everything.`);
    return;
  }
  const w = P.way(info.t, a.id);
  if (!w || w.k === info.now) return 'no change';
  S.prio = { ...S.prio, [info.t]: { k: w.k, from: (S.mi || 0) + 1 } };
  log(`${who}: “${w.n}” comes first, from next month.`, 'good');
}
