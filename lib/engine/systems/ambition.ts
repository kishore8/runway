/* The company's long aim, in the game: which one the founder has chosen (`S.aim`), the ones behind it (`S.aims`), the
   month's count, and what the stages change. The rule is ../ambition.ts. A company with no aim is exactly as it was. */
import { S } from '../state.ts';
import * as Aim from '../ambition.ts';
import { celebrate } from './cast.ts';
import { OUT, U, cityHealth, clamp, log, mQual, money, monthCosts, no, supCov } from '../core.ts';

const people = () => (S.ppl || []).filter((p: any) => !p.gone && p.role !== 'cofounder');
function facts(): Aim.Facts {
  const last = (S.fin?.months || []).slice(-1)[0],
    accts = S.accts || [],
    cs: string[] = S.cities || [];
  return {
    worst: accts.length ? Math.min(...accts.map((a: any) => a.sat ?? 60)) : null,
    support: supCov(),
    net: last ? (last.net || 0) - (last.oneoff || 0) : 0,
    raised: S.lastRaise != null && S.lastRaise >= (S.mi || 0) - 1,
    morale: S.morale,
    people: people().map((p: any) => String(p.id)),
    quality: mQual(),
    cities: cs.length,
    cityWorst: cs.length ? Math.min(...cs.map((c) => cityHealth(c))) : 1,
  };
}
const words = () => ({ co: S.co, people: U(), rival: S.rival?.n || '', month: monthCosts(), money });
const all = () => [...(S.aims || []), ...(S.aim ? [S.aim] : [])];
/** What the stages reached so far do to one of the company's figures: 1 with none. */
export const aimWorth = (what: Aim.Lasting): number => (S.aim || S.aims ? Aim.lasting(what, all()) : 1);

/** Once a month, for the month that has just closed. */
export function aimMonth() {
  if (!S.aim || S.phase !== 'hq') return;
  const f = facts(),
    d = Aim.AIMS[S.aim.k as Aim.Kind],
    cost = Math.round(monthCosts() * d.cost);
  if (cost) S.cash -= OUT(cost, 'event', `Keeping to “${d.n}”`);
  const r = Aim.month(S.aim, f, S.mi || 0);
  S.aim = r.aim;
  const ask = (c: Aim.Card, why: string) => {
    S.endQ = S.endQ || [];
    S.endQ.push({ ...c, why, aim: 1 });
  };
  if (r.reached) {
    log(`“${d.n}”: stage ${r.reached} of 3 reached. ${d.gives[0].toUpperCase() + d.gives.slice(1)}.`, 'good');
    ask(Aim.card(r.aim.k, r.reached, words()), `Why now: ${Aim.STAGES[r.reached - 1]} good months towards “${d.n}”.`);
    if (r.reached === 3) {
      finish(true);
      celebrate('aim', d.n, `${S.co} said what it was for, and kept to it.`);
    }
  } else if (r.trouble)
    ask(Aim.troubleCard(r.aim.k, Aim.short(r.aim.k, f, r.aim), words()), `Why now: three months short of “${d.n}”.`);
}
function finish(done: boolean) {
  S.aims = [
    ...(S.aims || []),
    { k: S.aim.k, stage: S.aim.stage, at: S.aim.at, end: S.mi || 0, ...(done ? { done: 1 } : {}) },
  ];
  delete S.aim;
}

/** For the screen: the aim and how it stands, the ones behind it, and the ones that could be chosen. Null before its time. */
export function aimInfo() {
  if (!S?.clim || S.phase !== 'hq') return null;
  const mi = S.mi || 0,
    past = S.aims || [],
    f = facts(),
    show = (k: Aim.Kind) => {
      const { n, line, standard, costs, gives } = Aim.AIMS[k];
      return { k, n, line, standard, costs, gives };
    };
  const last = past[past.length - 1],
    from = Math.max(Aim.FROM, last ? last.end + Aim.REST : 0);
  if (!S.aim && !past.length && mi < Aim.FROM) return null;
  const a: Aim.Aim | undefined = S.aim;
  return {
    now: a
      ? {
          ...show(a.k),
          since: mi - a.at,
          stage: a.stage,
          good: a.n,
          next: a.stage < 3 ? Aim.STAGES[a.stage] : null,
          last: a.last || '',
          short: Aim.short(a.k, f, a),
        }
      : null,
    past: past.map((p: any) => ({
      n: Aim.AIMS[p.k as Aim.Kind].n,
      stage: p.stage,
      done: !!p.done,
      gives: Aim.AIMS[p.k as Aim.Kind].gives,
    })),
    wait: a ? 0 : Math.max(0, from - mi),
    // the same aim is not kept twice once it has been finished
    open:
      a || mi < from
        ? []
        : Aim.KINDS.filter((k) => !past.some((p: any) => p.k === k && p.done)).map((k) => ({
            ...show(k),
            short: Aim.short(k, f, Aim.begin(k, mi, f)),
          })),
    stages: Aim.STAGES,
  };
}
/** { id: one of the aims } chooses it; with no id, gives up the one being kept. */
export function aimAct(a: any) {
  const info = aimInfo();
  if (!info) return 'not now';
  if (!a.id) {
    if (!S.aim) return 'no aim to give up';
    const n = Aim.AIMS[S.aim.k as Aim.Kind].n;
    finish(false);
    S.morale = clamp(S.morale - 4);
    log(`You told everyone that “${n}” is over.`);
    return;
  }
  if (!Aim.isKind(a.id)) return 'no such aim';
  if (S.aim) return no('The company already has an aim. It can only keep one at a time.');
  if (!info.open.some((x) => x.k === a.id)) return 'not now';
  S.aim = Aim.begin(a.id, S.mi || 0, facts());
  log(`You told everyone what ${S.co} is for: “${Aim.AIMS[a.id as Aim.Kind].n}”.`, 'good');
}
