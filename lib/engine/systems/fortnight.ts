/*
 * The founder's fortnight inside one company: when it is offered, how the game clock moves it, what the founder may do
 * with it, and what it leaves behind. The rules are in ../fortnight.ts; each kind of business brings its own scenario
 * (../fortnight-squeeze.ts is the first, in every business's own words), listed in SCENARIOS below.
 *
 * It is S.fn. `cur` is the fortnight on the calendar now: 'plan' until the founder begins it (or the month ends), then
 * 'run' on the game clock, twenty half-day slots over half a month, so SLOT seconds each.
 *
 * What it changes in the company:
 *   - money, when work that costs money starts: posted to the ledger once, under the work's own name
 *   - customers, when it closes: only the difference from the same fortnight with nothing planned, because operations
 *     already charge the company for its service every month. A fortnight nobody touched changes nothing
 *   - the investor it met (a kept or broken promise, a prepared review) and the account that asked for something
 *   - what the next fortnight starts from: complaints still open, what was built, what the founder knows, what is owed
 * No dice: the browser's guess of time passing and the server's answer play it the same way.
 */
import { QUIET, S } from '../state.ts';
import * as F from '../fortnight.ts';
import { SCENARIO as SQUEEZE } from '../fortnight-squeeze.ts';
import { INVD, OUT, apply, cap, inboxAdd, log, netBurn, opsCost, opsNow, payroll, recordPage, rn, st, toast } from '../core.ts';

export const SCENARIOS: F.Scenario[] = [SQUEEZE];
/** Seconds of game clock in one half-day: 120 seconds make a month, a fortnight is half of one. */
export const SLOT = 3;
/**
 * Months between the end of one fortnight and the offer of the next. A founder who never fixes the problem is asked
 * about it again, but not every other month: bots that ignored the fix were being offered forty of these a game.
 */
export const GAP = 5;
const FUND_ANSWER = { recommit: { fund: 2, morale: -2 }, withdraw: { fund: -6, boardConf: -2 } };

const scenario = (id?: string) => SCENARIOS.find((x) => (id ? x.id === id : x.fits(S.sector)));
const person = (...roles: string[]) => (S.ppl || []).find((p: any) => roles.includes(p.role) && !p.gone);
const investor = () => (S.fr?.inv || []).find((x: any) => ['asked', 'meeting', 'partner'].includes(x.st));

function facts(): F.Facts {
  const N: any = opsNow(), inv = investor(), b = S.fn?.before;
  const account = (S.accts || []).filter((a: any) => a.want).sort((x: any, y: any) => y.share - x.share)[0];
  const staff: Record<string, number> = {};
  for (const r of ['eng', 'sup', 'rep', 'ops', 'fin', 'cfo', 'mkt']) staff[r] = st(r) + (r === 'eng' ? S.team || 0 : 0);
  return {
    sector: S.sector,
    units: S.users,
    cash: Math.max(0, Math.floor(S.cash)),
    burn: Math.max(0, Math.round(netBurn())),
    costs: Math.max(0, Math.round(payroll() + opsCost())),
    health: Math.round(N?.h ?? 70),
    staff,
    city: S.city,
    people: {
      ops: person('ops')?.n || (staff.ops ? `Your ${String(rn('ops')).toLowerCase()}` : undefined),
      tech: person('eng', 'cofounder')?.n,
      fin: person('cfo', 'fin')?.n || (staff.cfo || staff.fin ? 'Your finance lead' : undefined),
    },
    roles: { ops: rn('ops'), tech: person('eng') ? rn('eng') : person('cofounder') ? 'Co-founder' : '' },
    rival: S.rival?.n ? { n: S.rival.n, strength: Math.max(0, Math.min(1, S.rival.str ?? 0.4)) } : undefined,
    investor: inv && { id: inv.id, n: INVD(inv.id)?.n || 'the fund' },
    account: account && { id: account.id, n: account.n, share: account.share },
    before: b && { open: b.open, built: b.built, known: b.known, owed: b.owed },
  };
}

/** Once a month on the campus: trial customers come back or do not, a plan nobody began begins, the next is offered. */
export function fortnightMonth() {
  if (S.phase !== 'hq' || !S.clim) return;
  const fn = S.fn, mi = S.mi || 0;
  if (fn?.trial && mi >= fn.trial.at) {
    const kept = fn.trial.kept;
    if (kept > 0) {
      S.users = Math.min(cap(), S.users + kept);
      apply({});
    }
    if (!QUIET) log(kept > 0 ? `Of the ${fn.trial.n} who came on trial, some paid again: ${kept} more a month.` : `None of the ${fn.trial.n} who came on trial paid again.`, kept > 0 ? 'good' : '');
    delete fn.trial;
  }
  if (fn?.follow && mi > fn.follow.at + 2) answerFund('withdraw', true);
  if (fn?.cur?.st === 'plan' && fn.cur.mi < mi) {
    // nobody touched it: the fortnight passes like any other, and the company is no different for it
    if (!fn.cur.plan.length) {
      delete fn.cur;
      fn.at = mi;
    } else begin();
    return;
  }
  if (fn?.cur) return;
  const sc = scenario();
  if (!sc || (fn && mi - (fn.at ?? -99) < GAP)) return;
  const x = facts(), sit = sc.read(x);
  if (!sit) return;
  const inv = investor();
  S.fn = { ...(fn || { n: 0 }), cur: { ...F.open(sc.id, sit), st: 'plan', t: 0, mi, applied: 0, inv: inv?.id, acct: x.account?.id } };
  if (!QUIET) toast('Two weeks to plan');
}

function begin() {
  const cur = S.fn?.cur;
  if (!cur || cur.st !== 'plan') return 'not now';
  cur.st = 'run';
  cur.t = 0;
  cur.rev++;
}

/** Every tick of the campus clock: play the half-days that have passed, pay for what started, close when it ends. */
export function fortnightTick(dt: number) {
  const cur = S.fn?.cur;
  if (!cur || cur.st !== 'run' || cur.hold || cur.done) return;
  const sc = scenario(cur.id);
  if (!sc) return void delete S.fn.cur;
  cur.t += dt;
  step(sc, Math.floor(cur.t / SLOT));
}
function step(sc: F.Scenario, to: number) {
  const cur = S.fn.cur;
  const from = cur.ev.length;
  F.advance(cur, sc.actions(cur), to, Math.max(0, Math.floor(S.cash)));
  for (const e of cur.ev.slice(from)) {
    if (e.k === 'spend' && e.n) S.cash -= OUT(e.n, 'event', sc.words.action[e.a!](cur.sit.w).n);
    if (e.k === 'void' && !QUIET) toast(sc.words.action[e.a!](cur.sit.w).n + ' did not start: the money was not there');
    if (e.k === 'found' && !QUIET) toast('You learnt something on the calls');
  }
  // while the founder reads what was found, the fortnight waits at that half-day
  if (cur.hold) cur.t = cur.at * SLOT;
  if (cur.done) close(sc);
}

function close(sc: F.Scenario) {
  const fn = S.fn, cur = fn.cur as F.Fortnight & { inv?: string; acct?: string; mi: number };
  const out = sc.outcome(cur), base = sc.outcome(F.untouched(sc, cur.sit));
  const line = sc.words.receipt(cur);
  // customers: what the founder's choices changed, against the same two weeks left alone
  const units = Math.round(out.units - base.units);
  if (units) {
    S.users = Math.max(0, Math.min(cap(), S.users + units));
    apply({});
  }
  if (out.trial.n) fn.trial = { n: out.trial.n, kept: Math.max(0, Math.round(out.trial.kept)), at: (S.mi || 0) + 1 };
  // the investor who was met
  const inv = cur.inv && (S.fr?.inv || []).find((x: any) => x.id === cur.inv && x.st !== 'pass');
  if (inv && cur.meet) {
    inv.bonus = (inv.bonus || 0) + out.fund;
    const who = cur.sit.meeting!.who;
    if (cur.meet.kept === false) fn.follow = { at: (S.mi || 0) + 1, inv: cur.inv, who, what: cur.sit.meeting!.promised };
  }
  // the account that asked: served, or kept waiting past its date
  const acct = cur.acct && (S.accts || []).find((a: any) => a.id === cur.acct);
  if (acct && out.account != null) {
    acct.sat = Math.max(0, Math.min(100, (acct.sat || 60) + (out.account ? 8 : -10)));
    if (out.account) acct.want = null;
  }
  const built = [...new Set([...(fn.before?.built || []), ...sc.built(cur)])];
  const owedNow = cur.meet?.asked || (cur.meet?.kept === false ? cur.sit.meeting!.promised : undefined);
  fn.before = {
    open: cur.open,
    built,
    known: cur.known,
    ...(owedNow && !built.includes(owedNow) ? { owed: { what: owedNow, who: cur.sit.meeting!.who } } : {}),
  };
  fn.n = (fn.n || 0) + 1;
  fn.at = S.mi || 0;
  fn.last = { mi: S.mi || 0, f: cur, units };
  delete fn.cur;
  recordPage('fortnight-' + fn.n, 'Two weeks', line);
  log(line);
  if (!QUIET) toast('The fortnight is over');
}

/** The fund asked for something that was promised and did not come. The founder says what happens now. */
function answerFund(k: 'recommit' | 'withdraw', late = false) {
  const fn = S.fn, f = fn?.follow;
  if (!f) return 'not now';
  const inv = (S.fr?.inv || []).find((x: any) => x.id === f.inv && x.st !== 'pass');
  const fx = FUND_ANSWER[k] as any;
  if (inv) inv.bonus = (inv.bonus || 0) + fx.fund;
  apply({ ...(fx.morale ? { morale: fx.morale } : {}), ...(fx.boardConf ? { boardConf: fx.boardConf } : {}) });
  if (k === 'withdraw' && fn.before) delete fn.before.owed;
  if (k === 'recommit' && fn.before) fn.before.owed = { what: f.what, who: f.who };
  const what = (fn.last && scenario(fn.last.f.id)?.words.evidence(f.what, fn.last.f.sit.w)) || f.what;
  const note = k === 'recommit' ? `You told ${f.who} the ${what} will be there at the next review.` : late ? `${f.who} stopped waiting for the ${what}.` : `You told ${f.who} the ${what} is not coming this quarter.`;
  log(note);
  if (late && !QUIET) inboxAdd({ title: 'No answer about the ' + what, from: f.who, text: note });
  delete fn.follow;
}

/** Every change the founder makes to the fortnight. Returns why it was refused, or nothing. */
export function fortnightAct(a: { do?: string; a?: string; s?: number; rev?: number }) {
  const fn = S.fn, cur = fn?.cur;
  if (a.do === 'recommit' || a.do === 'withdraw') return fn?.follow && (S.mi || 0) >= fn.follow.at ? answerFund(a.do) : 'not now';
  if (!cur) return 'no fortnight';
  const sc = scenario(cur.id);
  if (!sc) return 'no fortnight';
  if (a.rev !== cur.rev) return REFUSED.stale;
  const cash = Math.max(0, Math.floor(S.cash)), defs = sc.actions(cur);
  let r: F.Answer;
  if (a.do === 'add') r = F.schedule(cur, defs, { a: String(a.a), s: a.s, rev: cur.rev }, cash);
  else if (a.do === 'move') r = F.reschedule(cur, defs, { a: String(a.a), s: a.s, rev: cur.rev }, cash);
  else if (a.do === 'drop') r = F.unschedule(cur, { a: String(a.a), rev: cur.rev });
  else if (a.do === 'go') r = F.resume(cur, cur.rev);
  else if (a.do === 'begin') return begin();
  else return 'unknown';
  if (!r.ok) return REFUSED[r.why] + (r.team ? ` (${sc.words.team(r.team, cur.sit.w)})` : '');
}
export const REFUSED: Record<F.Refusal, string> = {
  over: 'The fortnight is over.', stale: 'The plan changed. Look again.', unknown: 'That is not on offer now.',
  duplicate: 'Already on the calendar.', past: 'That half-day has gone.', late: 'There are not enough days left for it.',
  locked: 'You do not know enough to ask for this yet.', time: 'You have no half-days left.', busy: 'You are already somewhere else that half-day.',
  short: 'The team would not finish inside the fortnight.', booked: 'That team is already booked then.',
  cash: 'There is not enough money in the bank for it.', started: 'It has already started.', hold: 'Read what you found first.',
};

/** Everything the screen needs, and nothing it should not show: no sizes, no chances, nothing not yet found out. */
export function fortnightInfo() {
  const fn = S.fn;
  if (!fn || S.phase !== 'hq') return null;
  const cur = fn.cur, sc = scenario(cur?.id || fn.last?.f.id);
  if (!sc) return null;
  const cash = Math.max(0, Math.floor(S.cash));
  const view = (f: any) => {
    const defs = sc.actions(f), w = f.sit.w, D = Object.fromEntries(defs.map((d) => [d.id, d]));
    const name = (id: string) => sc.words.action[id](w).n;
    const team = (id: string) => {
      const t = f.sit.teams.find((x: F.Team) => x.id === id);
      return t?.lead ? `${t.lead}${id === 'core' ? '’s team' : ''}` : sc.words.team(id, w);
    };
    return {
      rev: f.rev, at: f.at, day: F.dayOf(Math.min(f.at, F.SLOTS - 1)),
      halfDays: f.sit.founderHalfDays, used: F.founderUsed(f, defs), reserved: F.reserved(f, defs),
      open: f.open, opened: f.sit.cases.open, cases: sc.words.cases(w),
      meeting: f.sit.meeting && { slot: f.sit.meeting.slot, who: f.sit.meeting.who, owes: f.sit.meeting.promised ? sc.words.evidence(f.sit.meeting.promised, w) : '' },
      // what was just found is read first: the work it opens is offered after that
      actions: defs.filter((d) => !f.hold || d.needs !== f.hold.fact).map((d) => {
        const item = f.plan.find((i: F.Item) => i.a === d.id && i.st !== 'void');
        const slots = item || f.done || f.hold ? [] : Array.from({ length: F.SLOTS }, (_, s) => s).filter((s) => F.check(f, defs, d.id, s, cash).ok);
        // why it cannot go anywhere: the reason that says most, of those the remaining half-days give
        const refusals = item || slots.length || f.done || f.hold ? [] : Array.from({ length: F.SLOTS - f.at }, (_, k) => F.check(f, defs, d.id, f.at + k, cash));
        const first = (['time', 'cash', 'booked', 'short', 'late', 'busy'] as const).map((why) => refusals.find((r) => !r.ok && r.why === why)).find(Boolean) || refusals[0] || null;
        return {
          id: d.id, ...sc.words.action[d.id](w), halfDays: d.halfDays, cash: d.cash || 0,
          with: (d.book || []).map((b) => team(b.team) + ('days' in b ? (b.days >= F.DAYS ? ' for both weeks' : b.days === 5 ? ' for one week' : ` for ${b.days} days`) : '')),
          slots, item: item && { s: item.s, st: item.st, end: F.doneSlot(item.s, d) },
          why: first && !first.ok ? REFUSED[first.why] : '',
          blockedBy: first && !first.ok && first.team ? F.bookings(f, defs).filter((b) => b.team === first.team).map((b) => ({ n: name(b.a), from: b.from, to: b.to })) : [],
        };
      }),
      calendar: Array.from({ length: F.SLOTS }, (_, s) => {
        const i = f.plan.find((x: F.Item) => x.st !== 'void' && D[x.a] && x.s <= s && s < x.s + D[x.a].halfDays);
        return i ? sc.words.action[i.a](w).s : '';
      }),
      teams: f.sit.teams.map((t: F.Team) => ({ id: t.id, n: team(t.id), booked: F.bookings(f, defs).filter((b) => b.team === t.id && !b.slots).map((b) => ({ n: name(b.a), from: b.from, to: b.to })) })),
      hold: f.hold && sc.words.found(f.hold.fact, w),
      voided: f.plan.filter((i: F.Item) => i.st === 'void').map((i: F.Item) => name(i.a)),
    };
  };
  const last = fn.last && {
    mi: fn.last.mi,
    line: sc.words.receipt(fn.last.f),
    carry: sc.words.carry(fn.last.f),
    units: fn.last.units,
    numbers: receiptRows(sc, fn.last.f),
  };
  const what = fn.follow && ((fn.last && sc.words.evidence(fn.follow.what, fn.last.f.sit.w)) || fn.follow.what);
  return {
    st: cur ? cur.st : 'none',
    cur: cur ? { ...view(cur), opening: sc.words.opening(cur.sit), secondsLeft: cur.st === 'run' ? Math.max(0, Math.ceil(F.SLOTS * SLOT - cur.t)) : null } : null,
    last,
    fresh: !!fn.last && fn.last.mi === (S.mi || 0),
    follow: fn.follow && (S.mi || 0) >= fn.follow.at
      ? { from: fn.follow.who, text: `We asked for the ${what} at the review. It was not there. Is it coming?`,
          c: [
            { k: 'recommit', n: 'Promise it for the next review', pro: ['the fund'], con: ['the team: a date on top of the queue'] },
            { k: 'withdraw', n: 'Say it is not coming this quarter', pro: ['the team: no new date'], con: ['the fund', 'the board'] },
          ] }
      : null,
    trial: fn.trial ? { n: fn.trial.n, at: fn.trial.at } : null,
  };
}
/** The receipt, opened: each number with the days that made it. */
function receiptRows(sc: F.Scenario, f: F.Fortnight) {
  const r = F.receipt(f), days = (list: F.Ev[]) => {
    const by: Record<number, number> = {};
    for (const e of list) by[F.dayOf(e.s)] = (by[F.dayOf(e.s)] || 0) + (e.n || 0);
    return Object.entries(by).map(([d, n]) => ({ day: +d, n }));
  };
  const rows = [
    { n: 'Open at the start', v: r.opened, days: [] as { day: number; n: number }[] },
    { n: 'Received', v: r.received.n, days: days(r.received.from) },
    { n: 'Closed', v: r.closed.n, days: days(r.closed.from) },
    { n: 'Open at the end', v: r.open.n, days: [] },
  ];
  if (r.prevented.n) rows.splice(2, 0, { n: 'Never arrived, because of what you fixed', v: r.prevented.n, days: days(r.prevented.from) });
  if (r.spent.n) rows.push({ n: 'Money spent', v: r.spent.n, days: days(r.spent.from) });
  return rows;
}
