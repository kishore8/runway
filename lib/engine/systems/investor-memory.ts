/*
 * investors with memory, and a board with opinions
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { S, PK } from '../state.ts';
import { partner } from '../partners.ts';
import * as Track from '../track-record.ts';
import * as Promises from '../promises.ts';
import {
  CITYR,
  OUT,
  PACE,
  ROLES,
  cityDesks,
  clamp,
  companyNow,
  deskMap,
  heads,
  hireCost,
  homeCity,
  inboxAdd,
  lev,
  log,
  money,
  mrr,
  netBurn,
  pendIn,
  placedIn,
  rOK,
  rn,
  rnd,
  runwayM,
  st,
  stat,
  toast,
  moneyLead,
} from '../core.ts';

/*
   Investors remember: turning down their term sheet costs goodwill, taking their money earns it, and
   the plan you agreed at the round (double revenue in a year) is checked. Board members push agendas. */
/* where a new person would sit: HQ for everyone while it has room; once it is full, city roles go to a city office
   with a free desk, and central roles (engineering, finance, legal, product) cannot join */
export function deskFor(r: any) {
  const home = homeCity(),
    hd = deskMap()[home].desks,
    central =
      heads() -
      Object.keys(S.place || {}).reduce((a, c) => a + placedIn(c), 0) +
      S.pend.filter((p: any) => !p.c).length;
  if (central < hd) return { ok: true, at: null };
  if (!CITYR.includes(r)) return { ok: false };
  const at = S.cities.find((c: any) => c !== home && placedIn(c) + pendIn(c) < cityDesks(c));
  return at ? { ok: true, at } : { ok: false };
}
// Inbox recommendations reserve the same desks and count against the same role limits as direct offers.
export function inboxHire(m: any, c: any, p: any, late: boolean): { failed: boolean; note?: string } | null {
  const role =
    c.hire ||
    c.alumHire?.role ||
    (c.hireOps
      ? 'ops'
      : c.refer
        ? p && p.role !== 'cofounder'
          ? p.role
          : 'eng'
        : c.agendaYes === 'cfo'
          ? 'fin'
          : null);
  if (!role) return null;
  const fail = (reason: string) => {
    if (c.alumHire && !late)
      S.alumni = [
        { ...c.alumHire, after: S.mi + 3 },
        ...(S.alumni || []).filter((x: any) => x.n !== c.alumHire.n),
      ].slice(0, 3);
    m.hiring = 'blocked';
    m.res = reason + ' No offer was sent and no fee was charged.';
    m.read = 1;
    m.pick = c.l;
    log(m.res, 'bad');
    if (!late) toast(m.res);
    return { failed: true };
  };
  if (late || S.phase !== 'hq' || !ROLES[role] || !rOK(role)) return fail('This offer is unavailable.');
  const count = st(role) + S.pend.filter((x: any) => x.r === role).length;
  if (ROLES[role].max && count >= ROLES[role].max) return fail('The role limit has been reached for ' + rn(role) + '.');
  const desk = deskFor(role);
  if (!desk.ok) {
    m.noDesk = 1;
    return fail('No eligible desk is free for ' + rn(role) + '.');
  }
  const fee = c.hire || c.hireOps ? (c.fee ?? hireCost(role)) : 0;
  if (fee > S.cash) return fail('You need ' + money(fee) + ' for the hiring fee.');
  if (fee) {
    S.cash -= OUT(fee, 'hire', 'Inbox hire · ' + rn(role));
    if (S.hireDisc) S.hireDisc = 0;
  }
  const len = 30 * PACE();
  S.pend.push({
    r: role,
    at: S.clock + len,
    len,
    inboxId: m.id,
    ...(desk.at ? { c: desk.at } : {}),
    ...(c.alumHire ? { alum: c.alumHire } : {}),
  });
  stat('hire');
  m.hiring = 'pending';
  const city = desk.at || homeCity();
  const note = rn(role) + ' · ' + city + ' · Offer accepted. Team count and payroll update after notice.';
  toast(note);
  return { failed: false, note };
}
export const AGENDA = {
  profit: {
    t: 'wants you to cut burn',
    d: 'They think the next round will be hard and want 20% lower spending before then.',
    yes: 'Cut marketing by 30%',
    fx: () => {
      lev().budget = Math.round(lev().budget * 0.7);
    },
  },
  growth: {
    t: 'wants faster growth',
    d: 'Growth has slowed and they want you to spend more of the money you raised.',
    yes: 'Spend 50% more on marketing',
    fx: () => {
      lev().budget = Math.round(Math.max(lev().budget, 50000) * 1.5);
    },
  },
  cfo: {
    t: 'wants a finance lead',
    d: 'They want proper monthly reporting before the next round, and someone senior to own it.',
    yes: 'Hire a finance lead',
    fx: () => {},
  },
  expand: {
    t: 'wants a new city this year',
    d: 'They think you have won your home city and should open a second one before rivals do.',
    yes: 'Agree to expand this year',
    fx: () => {},
  },
};
function companySnapshot(): Track.Snapshot {
  const C = companyNow();
  return { revenue: C.revenue, burn: C.burn, cities: C.cities, finance: C.finance };
}
export function trackInfo() {
  if (!S?.clim || S.phase !== 'hq') return null;
  const r = Track.record(S),
    p = S.review;
  if (!p && !r.rows.length) return null;
  return {
    ...r,
    plan: p
      ? {
          goal: Track.goalText(p, money),
          left: p.due - S.mi,
          last: p.previous ? Track.evidence(p, p.previous, money) : null,
          now: Track.evidence(p, companySnapshot(), money),
        }
      : null,
  };
}
export function boardStep__() {
  if (!S.clim || S.phase !== 'hq') return;
  const mi = S.mi || 0,
    pr = S.promise;
  if (S.review) {
    const outcome = Track.check(S, companySnapshot(), money);
    if (outcome) {
      const delta = outcome.met ? 6 : -6;
      S.boardConf = clamp((S.boardConf || 0) + delta, -30, 30);
      const title =
        (outcome.counter ? 'Your counterproposal' : 'The board plan') + (outcome.met ? ' worked' : ' fell short');
      const text = outcome.detail + ' Board confidence ' + (delta > 0 ? '+' : '') + delta + '.';
      inboxAdd({ title, text, from: 'Board review' });
      log(title + '. ' + text, outcome.met ? 'good' : 'bad');
    }
  }
  /* one promise, judged against the figure it named. Every promise comes here on its own month: the latest
     (S.promise) and any earlier one a later round would once have replaced (S.promiseQ, lib/engine/promises.ts) */
  const judge = (pr: any) => {
    const hit = mrr() >= pr.need,
      mm = (S.imem = S.imem || {});
    Track.remember(
      S,
      'investor',
      pr.n + ' · ' + money(pr.need) + ' promised, ' + money(mrr()) + ' monthly revenue delivered',
      hit,
    );
    if (!PK && partner(pr.inv)) (S.partnerResults ||= {})[pr.inv] = { hit, need: pr.need, actual: mrr() };
    mm[pr.inv] = (mm[pr.inv] || 0) + (hit ? 10 : -15);
    S.boardConf = clamp((S.boardConf || 0) + (hit ? 6 : -10), -30, 30);
    inboxAdd({
      title: hit ? `${pr.n}: you hit the plan` : `${pr.n}: you missed the plan`,
      from: pr.n,
      text: hit
        ? `A year ago you promised to double revenue. You did it (${money(pr.from)} to ${money(mrr())} a month). They will back you again.`
        : `A year ago you promised to double revenue to ${money(pr.need)} a month. You are at ${money(mrr())}. They are less sure about the next round.`,
    });
  };
  const waiting = Promises.due(S.promiseQ, mi);
  if (waiting.now.length) {
    if (waiting.later.length) S.promiseQ = waiting.later;
    else delete S.promiseQ;
    waiting.now.forEach(judge);
  }
  if (pr && mi >= pr.at) {
    S.promise = null;
    judge(pr);
  }
  if (
    S.review ||
    (S.boardSeats || 0) < 1 ||
    mi < (S.agendaAt || 0) ||
    (S.inbox || []).some((m: any) => m.agenda && !m.res)
  )
    return;
  S.agendaAt = mi + 9 + rnd(5);
  const h = S.hist || [],
    g = h.length > 3 && h[h.length - 4] > 0 ? Math.pow(h[h.length - 1] / h[h.length - 4], 1 / 3) - 1 : 0,
    rw = runwayM();
  const k =
    netBurn() > 0 && rw < 12
      ? 'profit'
      : g < 0.04 && rw > 18
        ? 'growth'
        : !st('fin') && !moneyLead()
          ? 'cfo'
          : S.cities.length < 2
            ? 'expand'
            : null;
  if (!k) return;
  const A = AGENDA[k],
    who = (pr && pr.n) || 'Your lead investor';
  const base = companySnapshot(),
    plan = Track.proposal(S, k, base),
    counter = Track.proposal(S, 'alternative', base);
  const context = Track.question(S, k);
  const spend =
    k === 'growth'
      ? Math.round(Math.max(lev().budget, 50000) * 1.5)
      : k === 'profit' && lev().budget
        ? Math.round(lev().budget * 0.7)
        : null;
  const label =
    spend != null
      ? 'Set monthly marketing to ' + money(spend)
      : k === 'cfo'
        ? 'Set a finance hiring target (hire separately)'
        : k === 'profit'
          ? 'Commit to cutting burn'
          : A.yes;
  const instruction =
    k === 'cfo'
      ? ' Hire a finance analyst or a finance head in Team, or fill the CFO seat, to meet this target.'
      : k === 'expand'
        ? ' Open a new city before the final two months.'
        : '';
  const accept = {
    l: label,
    commitment: plan,
    fx: {},
    /* both promises are checked the same way; what differs is whose plan the company runs */
    pro: ['it is the target the board asked for'],
    con: [k === 'cfo' ? 'you must hire for it, and pay them' : 'you give up your own plan'],
    t: 'The board will check the last two months of your plan.' + instruction,
    ...(spend != null ? { lev: { budget: spend } } : {}),
  };
  const text =
    context +
    'Board target · ' +
    Track.goalText(plan, money) +
    ' within ' +
    plan.months +
    ' months. Your alternative · ' +
    Track.goalText(counter, money) +
    ' within ' +
    counter.months +
    ' months. Both final months must qualify. A pass adds 6 board confidence points. A miss costs 6.';
  inboxAdd({
    title: `${who} ${A.t}`,
    from: 'Board meeting',
    agenda: k,
    text,
    exp: mi + 2,
    c: [
      accept,
      {
        l: 'Counter with the cash plan',
        commitment: counter,
        fx: {},
        pro: ['you keep control of spending'],
        con: ['every rupee is watched until the deadline'],
        t: 'You keep control of spending. The board will check revenue and cash burn.',
      },
      { l: 'Decline both targets', fx: { boardConf: -2 }, t: 'The board wanted a commitment. No targets were set.' },
    ],
  });
}
