/* The founder and their main rival, in the game: the agreement running now and how the earlier ones ended (`S.between`).
   The rule and the words are in ../rivalry.ts. Nothing is agreed unless the founder asks, and then nothing here
   changes anything. A rival who is a real player's company is never spoken for. */
import { S } from '../state.ts';
import * as R from '../rivalry.ts';
import { celebrate, rivalFounder } from './cast.ts';
import { U, clamp, log, money, monthCosts, no, runwayInfo } from '../core.ts';

const rival = () => (S.rival?.n && S.rival.p && !S.rival.fr && !S.rival.real ? S.rival : null);
/** What stands between them; a rival who has gone takes it with them. */
const between = (): R.Between | undefined => (S.between && S.between.with === S.rival?.n ? S.between : undefined);
const style = () => S.rival.p as R.Style;
const seen = () => {
  const ri = runwayInfo();
  return R.weak({ morale: S.morale, runway: ri.k === 'burn' ? ri.m : null, misses: S.service?.misses || 0 });
};
const words = () => ({
  r: S.rival.n,
  boss: rivalFounder(S) || `The founder of ${S.rival.n}`,
  co: S.co,
  people: U(),
  money,
  month: monthCosts(),
});

export const pactWorth = (what: string): number => (S.between?.pact ? R.worth(what, between()?.pact) : 1);
/** While each leaves the other's name out of it, the rival starts nothing aimed at the founder. */
export const truce = (): boolean => !!S.between?.pact && between()?.pact?.k === 'truce';
export const rivalPrice = () => R.price(between());
export const rivalEar = () => R.ear(between());

/** Once a month, for the month that has just closed. */
export function pactMonth() {
  const b = between();
  if (!b?.pact || S.phase !== 'hq') return;
  const p = b.pact,
    mi = S.mi || 0,
    w = words(),
    weak = seen(),
    r = R.month(p, style(), weak, mi),
    say = (t: string, tone?: string) => {
      S.between = R.noted(S.between, mi, t);
      log(t, tone);
    },
    ask = (c: any) => (S.endQ = S.endQ || []).push(c);
  if (p.k === 'truce') S.hype = clamp(S.hype - 1);
  S.rival.str = Math.min(0.95, (S.rival.str || 0.3) + R.grows(p.k));
  S.between = { ...b, pact: r.pact };
  if (r.did === 'quiet') say(`${w.r} has stopped returning calls about ${R.PACTS[p.k].wordless}.`);
  if (r.did === 'back') say(`${w.r} is returning calls again.`);
  if (r.did === 'kept') {
    S.between.kept++;
    say(`A year of ${R.PACTS[p.k].wordless}, kept by both sides.`, 'good');
    if (S.between.kept === 3) celebrate('pact', 'Three years kept', `${S.co} and ${w.r} have stood by every one.`);
    ask(R.keptCard(p.k, S.between.kept, w));
  }
  if (r.did === 'broke') {
    S.between.theirs++;
    say(`${w.r} ended ${R.PACTS[p.k].wordless} early.`, 'bad');
    ask(R.brokeCard(p.k, weak, w));
  }
}

/** For the screen. Null while there is nobody to ask. */
export function betweenInfo() {
  if (!S?.clim || S.phase !== 'hq' || !rival()) return null;
  const mi = S.mi || 0,
    b = between() || R.fresh(S.rival.n),
    wait = b.no ? Math.max(0, b.no.at + R.WAIT - mi) : 0;
  if (mi < R.FROM && !b.pact) return null;
  return {
    rival: S.rival.n as string,
    boss: words().boss,
    kept: b.kept,
    broke: b.broke,
    theirs: b.theirs,
    log: b.log.map((x) => ({ ago: mi - x.mi, t: x.t })),
    now: b.pact
      ? { k: b.pact.k, ...R.PACTS[b.pact.k], left: Math.max(0, b.pact.until - mi), quiet: b.pact.quiet != null }
      : null,
    no: b.no ? { n: R.PACTS[b.no.k].n, why: b.no.why } : null,
    wait,
    open: b.pact || wait ? [] : R.KINDS.map((k) => ({ k, ...R.PACTS[k] })),
  };
}
/** { id: one of the three } asks for it; with no id, ends the one that is running. */
export function pactAct(a: any) {
  const info = betweenInfo();
  if (!info) return 'not now';
  const mi = S.mi || 0,
    b = between() || R.fresh(S.rival.n);
  if (!a.id) {
    if (!b.pact) return 'nothing to end';
    const t = `You ended ${R.PACTS[b.pact.k].wordless} early.`;
    S.between = R.noted({ ...b, broke: b.broke + 1, brokeAt: mi, pact: undefined }, mi, t);
    // they say so wherever they can
    S.hype = clamp(S.hype - 3);
    log(t);
    return;
  }
  if (!R.isKind(a.id)) return 'no such agreement';
  if (b.pact) return no(`You already have an agreement with ${S.rival.n}. It runs for ${info.now!.left} more months.`);
  if (info.wait) return no(`${S.rival.n} said no. Ask again in ${info.wait} month${info.wait === 1 ? '' : 's'}.`);
  const r = R.answer(a.id, style(), b, mi),
    n = R.PACTS[a.id as R.Kind].n;
  if (!r.yes) {
    const t = `${S.rival.n} said no to “${n}”.`;
    S.between = R.noted({ ...b, no: { k: a.id, at: mi, why: r.why } }, mi, t);
    log(`${t} ${r.why}`);
    return;
  }
  const { no: _, ...rest } = b,
    t = `You and ${S.rival.n} agreed: “${n}”, for a year.`;
  S.between = R.noted({ ...rest, pact: { k: a.id, at: mi, until: mi + R.YEAR } }, mi, t);
  log(t, 'good');
}
