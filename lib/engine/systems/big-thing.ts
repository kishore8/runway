/* The big thing, in the game: which one is going on (`S.big`), the ones behind it (`S.bigs`), the two people who ask
   for the year, the month's count, and its questions. The rule and the words are ../big-thing.ts. A company that gives
   the year to nobody is as it was. */
import { S } from '../state.ts';
import * as Big from '../big-thing.ts';
import * as L from '../leadership.ts';
import { hash, celebrate } from './cast.ts';
import { wants } from './leadership.ts';
import { apply } from './effect-rules.ts';
import { OUT, U, cityHealth, clamp, hqL, inboxAdd, log, mQual, money, monthCosts, netBurn, opsNow, supCov, heads, staffN } from '../core.ts';

const draw = (...x: any[]) => hash([S.name, S.co, 'big', ...x].join('|'));
const people = () => (S.ppl || []).filter((p: any) => !p.gone && !p.leaving);
const person = (id: string) => people().find((p: any) => p.id === id);
function facts(): Big.Facts {
  const accts = S.accts || [], cs: string[] = S.cities || [], burn = netBurn();
  return {
    support: supCov(), quality: (mQual() - 0.75) / 0.45, health: opsNow().h / 100, morale: S.morale / 90, name: (S.hype || 0) / 80,
    cash: burn > 0 ? Math.max(0, S.cash) / burn / 15 : 0.9, care: accts.length ? Math.min(...accts.map((a: any) => a.sat ?? 60)) / 85 : 0.6,
    cities: cs.length ? Math.min(...cs.map((c) => cityHealth(c))) : 1,
  };
}
const shape = () => ({ cities: (S.cities || []).length, listed: !!S.listed, accounts: (S.accts || []).length, heads: heads() + staffN() });
const words = (who: string): Big.Words => ({ co: S.co, people: U().toLowerCase(), rival: S.rival?.n || 'Your rival', who, month: monthCosts(), money });
/** `say`: the page keeps each speaker on a line of their own. */
const ask = (c: any) => void (S.endQ = S.endQ || []).push({ ...c, say: 1 });
/** What the finished ones do to one of the company's figures: 1 with none. */
export const bigWorth = (what: Parameters<typeof Big.lasting>[0]): number => (S.bigs ? Big.lasting(what, S.bigs) : 1);
/** Whoever does the job nearest to it, and otherwise whoever has been here longest. */
function bringer(k: Big.Kind, not?: string): any {
  const at = (p: any) => { const i = Big.BIG[k].roles.indexOf(p.role); return i < 0 ? 9 : i; };
  return people().filter((p: any) => p.id !== not).sort((a: any, b: any) => at(a) - at(b) || (a.mi ?? 0) - (b.mi ?? 0))[0];
}

/** Once a month, for the month that has just closed. */
export function bigMonth() {
  if (S.phase !== 'hq' || !S.clim) return;
  const mi = S.mi || 0;
  if (S.big) return going(mi);
  const old: Big.Past | undefined = (S.bigs || []).find((p: Big.Past) => !p.back && mi - p.end >= Big.BACK);
  if (old && !S.endQ?.length) {
    S.bigs = S.bigs.map((p: Big.Past) => (p === old ? { ...p, back: 1 } : p));
    const w = words(person(old.who)?.n || 'Somebody on the team');
    ask({ ...(old.how === 'landed' || old.how === 'half' ? Big.card(old.k, 3, w) : Big.regretCard(old.k, old.how, w)), why: `Why now: about a year since “${Big.BIG[old.k].n}” ended.` });
    return;
  }
  const last = Math.max(S.bigAsk ?? -99, ...(S.bigs || []).map((p: Big.Past) => p.end));
  if (mi < Big.FROM || mi - last < (S.bigAsk === last ? 10 : Big.REST) || S.endQ?.length || hqL() < 2) return;
  const two = Big.pair(S.bigs || [], shape(), S.bigLast || [], draw(mi));
  if (two.length < 2) return;
  const a = bringer(two[0]), b = a && bringer(two[1], a.id);
  if (!b) return;
  S.bigAsk = mi;
  S.bigLast = two;
  const lower = (t: string) => t[0].toLowerCase() + t.slice(1), month = monthCosts();
  const give = (k: Big.Kind, p: any) => {
    const x = Big.begin(k, mi, p, month), d = Big.BIG[k];
    return { l: `Give it to ${p.n}: ${lower(d.n)} · ${money(x.pay)} a month for ${d.months} months`, fx: { cash: -x.pay }, x: `big:go:${k}:${p.id}`, t: `${p.n} has a room, a list and a date. It rests on ${Big.RESTS[d.rests[0]]}, and on ${Big.RESTS[d.rests[1]]}.`, pro: ['the work begins'] };
  };
  ask({
    title: `${Big.BIG[two[0]].n}, or ${lower(Big.BIG[two[1]].n)}`,
    why: 'Why now: two people have asked for the same year.',
    text: `${a.n}: “${Big.BIG[two[0]].pitch}”\n${b.n}: “${Big.BIG[two[1]].pitch}”\nThere is enough money and attention for one. It will take most of the year, and it may not work.`,
    c: [give(two[0], a), give(two[1], b), { l: 'Neither. Keep the year for what we already do', fx: { morale: 3, hype: -2 }, x: `big:none:${a.id}:${b.id}`, t: 'Most people are relieved. Two are not.' }],
  });
}
function going(mi: number) {
  const b: Big.Big = S.big, p = person(b.pid), d = Big.BIG[b.k];
  // the first month is paid when it is given
  if (b.gone) S.cash -= OUT(b.pay, 'event', d.n);
  const r = Big.month(b, facts(), p ? (p.trust ?? 50) : 30);
  S.big = r.big;
  if (r.over) return finish(Big.ended(r.big));
  if (r.ask) {
    const c = Big.card(b.k, r.ask, words(p?.n || 'Whoever runs it now'));
    const c2 = c.c.map(({ push, ...o }) => ({ ...o, x: `big:push:${push || 0}` }));
    ask({ ...c, c: c2, text: `${c.text}\n${Big.standing(r.big)}`, why: `Why now: “${d.n}” is ${r.ask === 1 ? 'a third' : 'two-thirds'} of the way through its time.` });
  }
  void mi;
}
function finish(how: Big.Past['how']) {
  const b: Big.Big = S.big, d = Big.BIG[b.k], p = person(b.pid);
  S.bigs = [...(S.bigs || []), { k: b.k, end: S.mi || 0, how, who: b.pid }];
  delete S.big;
  if (how === 'stopped') {
    apply({ morale: -3 });
    if (p) p.trust = Math.max(0, (p.trust ?? 50) - 10);
    log(`You stopped “${d.n}” after ${b.gone} ${b.gone === 1 ? 'month' : 'months'}. ${money(b.pay * Math.max(1, b.gone))} had been spent on it.`, 'bad');
    return;
  }
  const i = how === 'landed' ? 0 : how === 'half' ? 1 : 2;
  apply(how === 'landed' ? { morale: 4, hype: 5 } : how === 'half' ? { hype: 1 } : { morale: -5, hype: -3 });
  if (p) { p.trust = clamp((p.trust ?? 50) + [8, 2, -4][i]); p.xp = (p.xp || 0) + [4, 2, 2][i]; }
  const gave = how === 'failed' ? 'It changed nothing for good.' : `${GIVES[d.lasts]}, ${how === 'landed' ? '' : 'a little, '}for good.`;
  log(`“${d.n}” ${how === 'landed' ? 'is done' : how === 'half' ? 'is done, in part' : 'did not work'}. ${gave}`, how === 'failed' ? 'bad' : 'good');
  inboxAdd({ title: `“${d.n}”: ${how === 'landed' ? 'done' : how === 'half' ? 'done, in part' : 'it did not work'}`, from: p?.n || 'The team', text: `${d.ends[i]}\n${gave} It took ${b.months} months and cost ${money(b.pay * b.months)} in all, and it rested on ${Big.RESTS[d.rests[0]]} and ${Big.RESTS[d.rests[1]]}.` });
  if (how === 'landed') celebrate('big', d.n, d.ends[0]);
}
const GIVES: Record<string, string> = { leads: 'More new customers come', costs: 'Running costs are lower', pay: 'Salaries cost less', churn: 'Fewer customers leave', quality: 'The product is better' };

/** The answer to one of its questions (`x` on the option). */
export function bigAnswer(x: string) {
  const [, t, a, b] = x.split(':');
  if (t === 'push') {
    if (S.big) S.big = { ...S.big, done: Math.max(0, S.big.done + (Number(a) || 0)) };
    return;
  }
  const move = (id: string, by: number) => { const p = person(id); if (p) p.trust = clamp((p.trust ?? 50) + by); };
  if (t === 'none') { move(a, -4); move(b, -4); return; }
  const p = person(b);
  if (t !== 'go' || S.big || !Big.isKind(a) || !p) return;
  S.big = Big.begin(a, S.mi || 0, p, monthCosts());
  move(b, 6);
  log(`${p.n} has the year for “${Big.BIG[a].n}”.`, 'good');
  // the leadership table has a view: it follows from what each of them believes the company is for
  const seats: any[] = Object.values(S.mandates || {}), glad: string[] = [], not: string[] = [];
  for (const s of seats) {
    const q = person(s.pid);
    if (!q || q.id === b || (S.mi || 0) < s.from) continue;
    const w = wants(q);
    if (w === Big.BIG[a].want) { move(q.id, 3); glad.push(q.n); } else if (L.opposed(w, Big.BIG[a].want)) { move(q.id, -4); not.push(q.n); }
  }
  if (not.length) log(`${not.join(' and ')} would have spent the year on something else, and said so.`, 'bad');
  if (glad.length) log(`${glad.join(' and ')} had been hoping for it.`, 'good');
}
/** For the screen: the one going on, and the ones behind it. Null when there has been none. */
export function bigInfo() {
  if (!S?.clim || S.phase !== 'hq' || (!S.big && !S.bigs?.length)) return null;
  const b: Big.Big | undefined = S.big, f = facts(), p = b && person(b.pid);
  return {
    now: b ? { n: Big.BIG[b.k].n, who: p?.n || '', gone: b.gone, months: b.months, done: b.done, pay: b.pay, standing: b.gone ? Big.standing(b) : 'It has just begun.', rests: Big.BIG[b.k].rests.map((k) => ({ n: Big.RESTS[k], v: Math.round(clamp(f[k] * 100)) })) } : null,
    past: (S.bigs || []).map((x: Big.Past) => ({ n: Big.BIG[x.k].n, how: x.how })),
  };
}
/** Ends the one going on. */
export function bigStop() {
  if (!S.big) return 'nothing to stop';
  finish('stopped');
}
/** For the simulated players: which of the two rests on what the company is better at. */
export function bigBetter(c: any[]): number {
  const f = facts(), of = (o: any) => { const [, t, k] = String(o?.x || '').split(':'); return t === 'go' && Big.isKind(k) ? f[Big.BIG[k].rests[0]] + f[Big.BIG[k].rests[1]] : -1; };
  return c.reduce((b, o, i) => (of(o) > of(c[b]) ? i : b), 0);
}
