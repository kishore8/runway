/* The leadership table, in the game: who sits where (`S.mandates`, the same store the acting executives always used),
   what each month does to them and what they do to it, and the quarrels (`S.table`). The rule is ../leadership.ts.
   Nobody sits unless the founder says so, and then nothing here changes anything. */
import { S } from '../state.ts';
import * as L from '../leadership.ts';
import { apply } from './effect-rules.ts';
import { jobLock } from './operations.ts';
import { POOL, hash } from './cast.ts';
import { IN, OUT, cashKeep, detachPerson, hqL, inboxAdd, log, money, mrr, netBurn, no, opsNow, rn, roleSal, sayGoodbye, toast } from '../core.ts';

type Post = { pid: string; key: L.Seat; from: number; name: string; budget?: number; /** the month's plan (operations.ts) */ note?: string; /** what last month came to */ did?: string };
type Table = { q: Record<string, number>; told?: Record<string, 1>; u?: number; did?: number; last?: string };
const table = (): Table => S.table || { q: {} };
const person = (id: string) => (S.ppl || []).find((p: any) => p.id === id && !p.gone);
const seatDraw = (...x: any[]) => hash([S.name, S.co, ...x].join('|'));
export const wants = (p: any): L.Want => p.want || L.wantOf(p.role, seatDraw('want', p.id));
const said = (w: L.Want, id: string) => L.SAID[w][seatDraw('said', id) % L.SAID[w].length];
const posts = (): Record<string, Post> => S.mandates || (S.mandate ? { [S.mandate.key]: S.mandate } : {});
/** Everyone at work in a seat in this month, who still trusts the founder enough to do the job. */
function sitting(month: number): (L.Sitting & { p: any; post: Post })[] {
  return L.SEATS.flatMap((r) => {
    const post = posts()[r.key], p = post && person(post.pid);
    return p && month >= post.from && (p.trust ?? 50) >= 40 ? [{ key: r.key, want: wants(p), trust: p.trust ?? 50, months: Math.max(0, month - post.from), p, post }] : [];
  });
}
/** Somebody is at work as CFO: what investors pay more for (finM), and who the founder hears about money from. */
export const cfoAtWork = (): any => (S?.phase === 'hq' && S.ppl && (S.mandates?.cfo || S.mandate?.key === 'cfo') ? sitting(S.mi || 0).find((x) => x.key === 'cfo')?.p || null : null);
/** The title somebody goes by: the seat they are at work in, the one they take next month beside their job, or ''. */
export function seatTitle(p: any, job: string): string {
  const post = p && Object.values(posts()).find((x) => x.pid === p.id), r = post && L.seatRule(post.key);
  return !r ? '' : S.mi >= post.from ? r.title : p.exec ? `${r.title} from next month` : `${job}, ${r.title} from next month`;
}
/** Pay of the people brought in from outside, a month. In payroll() (core.ts). */
export const execPay = () => (S.ppl || []).reduce((n: number, p: any) => n + (p.exec && !p.gone ? p.pay || 0 : 0), 0);
export const execs = () => (S.ppl || []).filter((p: any) => p.exec && !p.gone).length;

const signed = (n: number) => (n > 0 ? '+' : '−') + Math.abs(Math.round(n * 10) / 10);
function lineOf(x: L.Part, rev: number): string {
  const cash = Math.round(x.cash * rev), out: string[] = [];
  if (cash) out.push((cash > 0 ? money(cash) + ' saved' : money(-cash) + ' spent'));
  if (x.users) out.push(signed(x.users * 100) + '% customers');
  if (x.debt) out.push(signed(x.debt) + ' unsolved problems');
  if (x.morale) out.push(signed(x.morale) + ' morale');
  return out.join(', ');
}

/** Once a month, for the month that has just closed. */
export function tableMonth() {
  /* the CFO of the older rules has gone: the next finance head is one under the rules of today (save-format.ts, 2) */
  if (S.cfoWas && !(S.staff?.cfo > 0) && !(S.pend || []).some((p: any) => p.r === 'cfo')) delete S.cfoWas;
  if (S.phase !== 'hq' || !Object.keys(posts()).length) return;
  S.mandates = posts();
  delete S.mandate;
  const t = sitting(S.mi - 1), tb: Table = { ...table(), q: { ...table().q } };
  const was = tb.u;
  tb.u = S.users;
  S.table = tb;
  if (!t.length) return;
  const last = (S.fin?.months || []).slice(-1)[0] || {}, burn = netBurn();
  const m: L.MonthSeen = {
    net: (last.net || 0) - (last.oneoff || 0),
    runway: burn > 0 ? Math.max(0, S.cash) / burn : 99,
    users: was ? S.users / was - 1 : null,
    health: opsNow().h,
    morale: S.morale,
  };
  const rev = mrr(), sum: L.Part = { cash: 0, users: 0, debt: 0, morale: 0 };
  for (const s of t) {
    const x = L.monthOf(s, L.moodOf(s, t, tb.q)), j = L.judge(s.want, m);
    for (const k of ['cash', 'users', 'debt', 'morale'] as const) sum[k] += x[k];
    s.p.trust = Math.max(0, Math.min(100, (s.p.trust ?? 50) + (j > 0 ? L.PLEASED : j < 0 ? L.AGAINST : 0)));
    s.post.did = `${lineOf(x, rev)}.${j < 0 ? ` “${L.GRUMBLE[s.want]}.”` : ''}`;
  }
  const cash = Math.round(sum.cash * rev);
  if (cash > 0) S.cash += IN(cash, 'op', 'Savings found by the leadership team');
  else if (cash < 0) S.cash -= OUT(-cash, 'op', 'Leadership team spending');
  if (sum.users) S.users = Math.max(1, Math.round(S.users * (1 + sum.users)));
  if (sum.debt) S.opsDebt = Math.max(0, (S.opsDebt || 0) + sum.debt);
  if (sum.morale) apply({ morale: Math.round(sum.morale * 10) / 10 });
  quarrels(t, m, tb);
}
function quarrels(t: ReturnType<typeof sitting>, m: L.MonthSeen, tb: Table) {
  const now = L.pairs(t) as [(typeof t)[number], (typeof t)[number]][], calm = t.some((s) => s.key === 'chro');
  const live = new Set(now.map(([a, b]) => L.pairKey(a.key, b.key)));
  for (const k of Object.keys(tb.q)) if (!live.has(k)) delete tb.q[k];
  let gone = false;
  for (const [a, b] of now) {
    const k = L.pairKey(a.key, b.key), v = Math.max(0, Math.min(L.BREAK, (tb.q[k] || 0) + L.drift(a, b, m, calm)));
    tb.q[k] = v;
    if (v >= L.BREAK && !gone) {
      gone = true;
      const loser = (a.p.trust ?? 50) <= (b.p.trust ?? 50) ? a : b, other = loser === a ? b : a;
      delete tb.q[k];
      walkOut(loser.p, loser.key, other.p.n);
    } else if (v >= L.ODDS && !tb.told?.[a.p.id + b.p.id]) {
      tb.told = { ...tb.told, [a.p.id + b.p.id]: 1 };
      const A = L.seatRule(a.key)!.title, B = L.seatRule(b.key)!.title;
      log(`${a.p.n} (${A}) and ${b.p.n} (${B}) are at odds.`, 'bad');
      inboxAdd({
        title: `${a.p.n} and ${b.p.n} have stopped agreeing`,
        from: 'Your leadership team',
        text: `${a.p.n}: “${said(a.want, a.p.id)}”\n${b.p.n}: “${said(b.want, b.p.id)}”\nThey were polite about it in the meeting. People who work for them were not. You will find them both under Company, People.`,
      });
    }
  }
}
/** Somebody has had enough. One brought in from outside leaves; one promoted from inside goes back to their old job. */
function walkOut(p: any, key: L.Seat, other: string) {
  const title = L.seatRule(key)!.title;
  delete posts()[key];
  apply({ morale: -3, hype: p.exec ? -3 : 0 });
  if (p.exec) {
    log(`${p.n}, your ${title}, has resigned over ${other}.`, 'bad');
    leave(p);
  } else {
    p.trust = Math.max(0, (p.trust ?? 50) - 10);
    log(`${p.n} has given up the ${title} seat over ${other}, and gone back to their old job.`, 'bad');
  }
  inboxAdd({ title: `${p.n} is out`, from: p.n, text: `I said what I thought would happen, and then I watched it happen, and then I said it again. I would rather stop than say it a third time. I hope ${other} is right.` });
}
function leave(p: any) {
  detachPerson(p);
  sayGoodbye(p);
}

/* ---- people from outside ---- */
const TRAITS = ['ambitious', 'restless', 'perfectionist', 'loyal', 'steady'];
const PAST = ['a listed company', 'a company that was sold', 'a company that closed', 'a family business', 'a rival’s supplier', 'a bank'];
/** Two people who would take the seat this quarter. The same two for everybody looking at this company. */
function candidates(r: L.SeatRule) {
  const q = Math.floor((S.mi || 0) / 3), rate = Math.max(roleSal('cfo'), mrr() * 0.01) * r.pay;
  const first = seatDraw('seat', r.key, q);
  return [0, 1].map((i) => {
    const h = seatDraw('seat', r.key, q, i), P = POOL[Object.keys(POOL)[h % Object.keys(POOL).length]], g = (h >>> 3) % 2 ? 'f' : 'm';
    /* never two who want the same: there is always a choice to make */
    const w0 = L.wantOf(r.as, first), want = i ? L.WANTS[(L.WANTS.indexOf(w0) + 1 + ((h >>> 6) % 3)) % 4] : w0;
    const pay = Math.round((rate * (0.9 + ((h >>> 9) % 5) * 0.06)) / 1000) * 1000;
    return { i, q, n: `${P[g][(h >>> 4) % P[g].length]} ${P.l[(h >>> 8) % P.l.length]}`, tr: TRAITS[(h >>> 12) % 5], want, pay, fee: pay * 2, past: PAST[(h >>> 15) % PAST.length], said: L.SAID[want][(h >>> 18) % 3] };
  });
}

/** Everything the screen needs. Null until there is a headquarters. */
export function tableInfo() {
  if (!S?.clim || S.phase !== 'hq') return null;
  const t = sitting(S.mi), q = table().q, level = hqL();
  return {
    level,
    did: table().did === S.mi,
    hype: -L.TALK.hype,
    seats: L.SEATS.map((r) => {
      const post = posts()[r.key], p = post && person(post.pid), months = post ? Math.max(0, S.mi - post.from) : 0;
      const open = !!p || level >= r.opens;
      return {
        key: r.key, title: r.title, name: r.name, goal: r.goal, opens: r.opens, open, votes: r.votes,
        holder: p
          ? { pid: p.id, n: p.n, out: !!p.exec, pay: p.exec ? p.pay || 0 : 0, trust: Math.round(p.trust ?? 50), started: S.mi >= post.from, months, said: said(wants(p), p.id), want: months >= L.KNOWN ? L.PLAIN[wants(p)] : '', note: post.note || '', did: post.did || '', works: (p.trust ?? 50) >= 40, budget: post.budget }
          : null,
        inside: p || !open ? [] : (S.ppl || []).filter((x: any) => fits(x, r)).map((x: any) => ({ pid: x.id, n: x.n, role: rn(x.role), trust: Math.round(x.trust ?? 50), said: said(wants(x), x.id), lock: jobLock(x) })),
        /* the right job and not ready yet: said, so an empty seat is never a riddle */
        soon: p ? [] : (S.ppl || []).filter((x: any) => mayGrow(x, r) && (!open || !fits(x, r))).map((x: any) => ({ n: x.n, role: rn(x.role), trust: Math.round(x.trust ?? 50), xp: x.xp || 0 })),
        was: !p && r.key === 'cfo' && !!S.cfoWas && S.staff?.cfo > 0,
        outside: p || !open ? [] : candidates(r).map(({ want, ...c }) => ({ ...c, ok: S.cash - c.fee >= Math.max(0, netBurn()) })),
      };
    }),
    rows: (L.pairs(t) as [(typeof t)[number], (typeof t)[number]][])
      .filter(([a, b]) => Math.min(a.months, b.months) >= 1)
      .map(([a, b]) => ({ a: a.key, b: b.key, an: a.p.n, bn: b.p.n, v: Math.round(q[L.pairKey(a.key, b.key)] || 0), odds: (q[L.pairKey(a.key, b.key)] || 0) >= L.ODDS }))
      .sort((x, y) => y.v - x.v),
    same: t.length >= 2 && t.every((s) => s.want === t[0].want && s.months >= L.KNOWN),
  };
}
const mayGrow = (p: any, r: L.SeatRule) => !p.gone && !p.exec && p.role !== 'cofounder' && r.roles.includes(p.role);
const fits = (p: any, r: L.SeatRule) => mayGrow(p, r) && (p.trust ?? 50) >= L.READY.trust && (p.xp || 0) >= L.READY.xp;

/** One move at the table.
    { t: seat, id: person } promotes, { t: seat, i: 0 or 1, k: quarter } hires from outside, { t: seat } empties it,
    { t: seat, r: seat } backs the first against the second, { t: seat, r: seat, on: true } makes them agree a line. */
export function seat(a: any) {
  if (S.phase !== 'hq' || !S.clim) return 'not now';
  const r = L.seatRule(a.t);
  if (!r) return 'no such seat';
  if (a.r) return settle(r, a);
  const held = (S.mandates = S.mandates || posts());
  delete S.mandate;
  const post = held[r.key], p = post && person(post.pid);
  if (!a.id && a.i == null) {
    if (!post) return 'nobody sits there';
    delete held[r.key];
    if (p?.exec) {
      const pay = p.pay || 0;
      S.cash -= OUT(pay, 'op', 'A last month’s pay · ' + p.n);
      apply({ morale: -2 });
      log(`${p.n} has left the ${r.title} seat and the company.`, 'bad');
      leave(p);
    } else log(`${post.name} is no longer ${r.title}.`);
    return;
  }
  if (p) return no(p.n + ' sits there. Empty the seat first.');
  if (hqL() < r.opens) return no(`The ${r.title} seat opens with level ${r.opens} of your headquarters.`);
  if (a.id) {
    const x = person(a.id);
    if (!x || !fits(x, r)) return 'not ready for the seat';
    const lock = jobLock(x);
    if (lock) return no(x.n + ': ' + lock.toLowerCase() + '.');
    sit(r, x, a.budget);
    log(`${x.n} will act as ${r.title} from next month.`, 'good');
    return;
  }
  const c = candidates(r)[a.i];
  if (!c || a.k !== c.q % 100) return no('They have taken another job. Look at who is free now.');
  if (S.cash < c.fee || !cashKeep(c.fee)) return no('That would leave less than a month of costs in the bank.', 'keep');
  S.cash -= OUT(c.fee, 'op', `Finding a ${r.title} · ${c.n}`);
  const id = 'x' + (S.pplN = (S.pplN || 0) + 1);
  const x: any = { id, n: c.n, role: r.as, tr: c.tr, trust: 50, mi: S.mi || 0, xp: 8, exec: r.title, want: c.want, pay: c.pay, from: c.past };
  (S.ppl = S.ppl || []).push(x);
  sit(r, x, a.budget);
  log(`${c.n} joins as ${r.title} from next month, at ${money(c.pay)} a month.`, 'good');
}
function sit(r: L.SeatRule, p: any, budget?: number) {
  S.mandates[r.key] = { pid: p.id, key: r.key, budget: budget || 1e9, from: S.mi + 1, name: p.n };
}
function settle(r: L.SeatRule, a: any) {
  const t = sitting(S.mi), x = t.find((s) => s.key === r.key), y = t.find((s) => s.key === a.r);
  if (!x || !y || !L.opposed(x.want, y.want)) return 'they are not in a quarrel';
  const tb: Table = { ...table(), q: { ...table().q } }, k = L.pairKey(x.key, y.key);
  if (tb.did === S.mi) return no('You have already stepped in this month.');
  tb.did = S.mi;
  tb.q[k] = Math.max(0, (tb.q[k] || 0) + (a.on ? L.TALK.calm : L.BACK.calm));
  S.table = tb;
  if (a.on) {
    apply({ hype: L.TALK.hype });
    toast('Two evenings, one page, both signatures.');
    log(`You sat ${x.p.n} and ${y.p.n} down until they agreed a line. It took two evenings you had promised to other people.`);
    return;
  }
  x.p.trust = Math.min(100, (x.p.trust ?? 50) + L.BACK.win);
  y.p.trust = Math.max(0, (y.p.trust ?? 50) + L.BACK.lose);
  log(`You backed ${x.p.n} over ${y.p.n}. Both will remember it.`);
}

/** What the finance chief lets the table spend on the month's plan: everything above the reserve, or a fifth of it after
    a month that lost money. Null with no CFO at work. */
export function cfoLimit(reserve: number): { name: string; max: number } | null {
  const s = sitting(S.mi).find((x) => x.key === 'cfo'), last = (S.fin?.months || []).slice(-1)[0];
  return s && last && (last.net || 0) < 0 ? { name: s.p.n, max: Math.max(0, reserve * 0.2) } : null;
}
