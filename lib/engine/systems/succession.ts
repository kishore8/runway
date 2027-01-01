/* Handing the company on, in the game: who could take it, what they would do to this company, and the look back a year
   later (`S.succ`). The rule and the words are in ../succession.ts. */
import { S } from '../state.ts';
import * as Succ from '../succession.ts';
import { STAGES } from '../ambition.ts';
import { handedOver, inProfit } from '../handed-on.ts';
import {
  clamp,
  founderAge,
  hh,
  listingRecord,
  log,
  mcapNow,
  money,
  monthCosts,
  pickName,
  removeStaff,
  rn,
  surname,
} from '../core.ts';

const live = () => (S.ppl || []).filter((p: any) => !p.gone && p.role !== 'cofounder');
const cofounder = () => (S.ppl || []).find((p: any) => !p.gone && p.role === 'cofounder');
/** The named person who could take the company: here two years, trusting the founder, longest trusted first. */
function insider() {
  return (
    live()
      // an executive brought in from outside did not come up through the company (leadership.ts)
      .filter((p: any) => !p.exec)
      .filter((p: any) => (S.mi || 0) - (p.mi || 0) >= Succ.INSIDE.months && (p.trust ?? 50) >= Succ.INSIDE.trust)
      .sort(
        (a: any, b: any) =>
          (b.trust ?? 50) - (a.trust ?? 50) || (a.mi || 0) - (b.mi || 0) || String(a.id).localeCompare(String(b.id)),
      )[0]
  );
}
const books = () => S.fin?.months || [];
function given(who: Succ.Who, pid?: string): Succ.Given {
  return {
    profit: inProfit(handedOver(S, listingRecord(books()), books())),
    listed: !!S.listed,
    partner: cofounder()?.trust ?? 50,
    passed: who === 'inside' ? live().filter((p: any) => p.id !== pid && p.tr === 'ambitious').length : 0,
    aim: !!S.aim,
  };
}
/** Everyone who could run the company next. The first three are the ones there have always been, in the same places. */
export function succOpts() {
  const age = founderAge(),
    // a co-founder who has left is not there to be asked
    withPriya = S.flags && S.flags.priya === 'cofounder' && S.cast && !S.cofLeft,
    one = (k: number, who: Succ.Who, name: string, role: string, years: number, pid?: string) => {
      return { k, who, name, role, age: years, d: Succ.reads(who, given(who, pid)), ...(pid ? { pid } : {}) };
    },
    p = insider();
  return [
    one(
      0,
      'child',
      `${pickName(hh('kidg') % 2 ? 'm' : 'f', 'kid').split(' ')[0]} ${surname()}`,
      'Your child',
      27 + (hh('kida') % 6),
    ),
    one(
      1,
      'partner',
      withPriya ? S.cast.priya : pickName('f', 'coo'),
      withPriya ? 'Your co-founder' : 'Your chief operating officer',
      Math.max(35, age - 4),
    ),
    one(2, 'outside', pickName('m', 'ceo'), 'An outside chief executive', 49 + (hh('ceoa') % 6)),
    ...(p ? [one(3, 'inside', p.n, rn(p.role), 31 + (hh('ins' + p.id) % 12), p.id)] : []),
  ];
}
/** The last twelve months, one-off money left out. */
const year = () => {
  const m = books().slice(-12);
  return {
    rev: m.reduce((n: number, x: any) => n + (x.rev || 0), 0),
    profit: m.reduce((n: number, x: any) => n + (x.net || 0) - (x.oneoff || 0), 0),
  };
};
/** What the new person in charge does to the company they are given. It is told in the log once it is done. */
export function takeOver(o: { who: Succ.Who; name: string; pid?: string }) {
  const d = Succ.does(o.who, given(o.who, o.pid)),
    add = (p: any, n: number) => (p.trust = Math.max(0, Math.min(100, (p.trust ?? 50) + n)));
  S.morale = clamp(S.morale + d.morale);
  S.hype = clamp(S.hype + d.hype);
  if (d.px && S.listed) {
    S.px = Math.round(S.px * (1 + d.px / 100) * 100) / 100;
    S.mcap = mcapNow();
  }
  if (o.pid) {
    // they run the company now: their old desk is empty, and so is any job they held
    const p = (S.ppl || []).find((p: any) => p.id === o.pid);
    if (p) removeStaff(p.role, undefined, p);
    for (const t in S.heads || {}) if (S.heads[t]?.pid === o.pid) delete S.heads[t];
    for (const k in S.mandates || {}) if (S.mandates[k]?.pid === o.pid) delete S.mandates[k];
    if (S.mandate?.pid === o.pid) delete S.mandate;
    if (S.industry?.charge?.pid === o.pid) delete S.industry.charge;
    if (S.aim?.who) S.aim.who = S.aim.who.filter((id: string) => id !== o.pid);
  }
  for (const p of live()) {
    if (d.trust) add(p, d.trust);
    if (d.passed && p.tr === 'ambitious') add(p, d.passed);
  }
  if (d.aim === 'back' && S.aim) S.aim.n = S.aim.stage ? STAGES[S.aim.stage - 1] : 0;
  log(`${o.name.split(' ')[0]}’s first week: ${Succ.says(d)}.`);
  const before = year();
  S.succ = { at: S.mi || 0, who: o.who, name: o.name, rev: Math.round(before.rev), profit: Math.round(before.profit) };
}
/** Twelve months on, the two years side by side. */
export function succMonth() {
  const m: Succ.Mark | undefined = S.succ;
  if (!m || S.phase !== 'hq' || (S.mi || 0) < m.at + 12) return;
  delete S.succ;
  const now = year();
  S.endQ = S.endQ || [];
  S.endQ.push(Succ.yearCard(m, Succ.yearOn(m, now.rev, now.profit), { co: S.co, money, month: monthCosts() }));
}
