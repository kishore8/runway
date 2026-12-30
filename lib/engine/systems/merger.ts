/*
 * buying a rival, the company's side
 *
 * The rules are in ../merger.ts. This file reads the company (support cover, service health, room) each month, moves
 * that month's customers, and tells the founder what happened and what held it back.
 */
import { S } from '../state.ts';
import * as MG from '../merger.ts';
import { unitWord as U, roomNow as cap, fmtN as fmt, inboxAdd, log, opsInfo, supCov } from '../core.ts';

const WHY: Record<MG.Limit, string> = {
  support: 'Support could not answer the rest.',
  service: 'The service did not hold for the rest.',
  room: 'There was no room for the rest.',
};

/** What buying this rival would bring: the customers new to you, and the share who already are yours. */
export function mergerPlan(name: string, gainPct: number) {
  return MG.plan(name, (S.users * gainPct) / 100, S.sector, S.mi || 0);
}
export function mergerBegin(name: string, gainPct: number) {
  S.merge = mergerPlan(name, gainPct);
  return S.merge as MG.Move;
}
function company(): MG.Company {
  const o: any = opsInfo();
  return { support: supCov(), service: (o ? o.health : 70) / 100, room: Math.max(0, cap() - S.users) };
}
/** Once a month: this month's share of the bought company's customers arrives. */
export function mergerMonth() {
  const m: MG.Move | undefined = S.merge;
  if (!m || S.phase !== 'hq' || MG.over(m)) return;
  const r = MG.month(m, company());
  S.users += r.stay;
  const now = (S.merge = MG.after(m, r));
  log(
    `${fmt(r.come)} of ${m.n}'s ${U()} moved over this month and ${fmt(r.stay)} stayed.${r.limit ? ' ' + WHY[r.limit] : ''}`,
    r.stay >= r.come * 0.8 ? 'good' : 'bad',
  );
  if (MG.over(now))
    inboxAdd({
      from: 'Operations',
      title: `${m.n}'s ${U()} have moved over`,
      text: `${fmt(now.stayed)} of the ${fmt(now.came)} who were new to you stayed. The rest left during the move.`,
      learn:
        'A purchase buys the right to serve a customer. Whether they stay is decided by the company they arrive at, in the months after the money has gone.',
    });
}
/** For the screen: where the move stands. Null when nothing is moving. */
export function mergerInfo() {
  const m: MG.Move | undefined = S?.merge;
  if (!m || S.phase !== 'hq') return null;
  return {
    name: m.n,
    pool: m.pool,
    came: m.came,
    stayed: m.stayed,
    left: MG.MERGE.months - m.done,
    over: MG.over(m),
    why: m.limit ? WHY[m.limit] : '',
  };
}
