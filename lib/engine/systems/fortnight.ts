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
import { READ, SCENARIO as SQUEEZE } from '../fortnight-squeeze.ts';
import * as L from '../fortnight-lasting.ts';
import { kindOf } from '../fortnight-kinds.ts';
import { INVD, OUT, apply, cap, inboxAdd, log, money, netBurn, opsCost, opsNow, payroll, recordPage, rn, st, toast } from '../core.ts';

export const SCENARIOS: F.Scenario[] = [SQUEEZE];
/** Seconds of game clock in one half-day: 120 seconds make a month, a fortnight is half of one. */
export const SLOT = 3;
/**
 * Months between the end of one fortnight and the offer of the next. A founder who never fixes the problem is asked
 * about it again, but not every other month: bots that ignored the fix were being offered forty of these a game.
 */
export const GAP = 5;
/** Months after a problem is fixed before the business's next one shows itself. */
export const NEXT_CAUSE = 12;
const FUND_ANSWER = { recommit: { fund: 2, morale: -2 }, withdraw: { fund: -6, boardConf: -2 } };

const scenario = (id?: string) => SCENARIOS.find((x) => (id ? x.id === id : x.fits(S.sector)));
const person = (...roles: string[]) => {
  for (const r of roles) {
    const p = (S.ppl || []).find((x: any) => x.role === r && !x.gone);
    if (p) return p;
  }
};
/** The three people a fortnight can name: who runs operations, who speaks for the core team, who keeps the books. */
const leads = () => ({ ops: person('ops'), tech: person('eng', 'cofounder'), fin: person('cfo', 'fin') });
/** Months here and trust before the founder can hand somebody work and walk away. A co-founder always can. */
export const STANDING = { months: 3, trust: 50 };
const standing = (p: any) => !!p && (p.role === 'cofounder' || ((S.mi || 0) - (p.mi || 0) >= STANDING.months && (p.trust ?? 50) >= STANDING.trust));
/**
 * Who the fortnight's review is with. An investor the company is in talks with comes first. Otherwise it is the
 * largest investor already on the cap table: they hold shares, so they are owed a review whether or not a round is
 * open. (Playing 120 whole games, no company had an investor in talks on the day a fortnight was offered, so the
 * meeting never took place.) An id starting "cap:" is a holder, named as the cap table names them.
 */
/** Every investor the company has: the ones it is in talks with, then the ones on the cap table, largest first. */
function funds(): { id: string; n: string }[] {
  const talking = (S.fr?.inv || []).filter((x: any) => ['asked', 'meeting', 'partner'].includes(x.st)).map((x: any) => ({ id: x.id as string, n: (INVD(x.id)?.n || 'the fund') as string }));
  const holders = (S.cap || []).filter((x: any) => x.kind === 'inv' && x.p > 0).sort((a: any, b: any) => b.p - a.p || (a.n < b.n ? -1 : 1)).map((x: any) => ({ id: 'cap:' + x.n, n: x.n as string }));
  return [...talking, ...holders];
}
/**
 * Whether a promise still stands is one fact; who is coming this fortnight is another. A promise stands for as long
 * as the investor it was made to is still an investor in the company, whoever the visitor is. (They were one test:
 * a buyer's visit made the buyer "the investor", the promise's owner was not the visitor, and the promise was
 * deleted though the fund still held its shares.)
 */
const promisedTo = (o: { who: string; id?: string }) => funds().find((x) => (o.id ? x.id === o.id : x.n === o.who));
function investor(): { id: string; n: string; buyer?: boolean } | undefined {
  // a company with offers on the table is visited by a buyer, not reviewed by a fund: the largest open offer's
  const b = buyer();
  if (b) return { id: 'buy:' + b.i, n: b.o.buyer, buyer: true };
  // somebody who was promised something is the one who comes to see whether it was kept
  const owed = S.fn?.before?.owed;
  return (owed && promisedTo(owed)) || funds()[0];
}
/**
 * A company preparing for a sale. Offers stay open three months (core.ts); while one is, the fortnight's visitor is the
 * buyer behind the largest of them, and what they find on the day moves that offer instead of a round or the board.
 */
export const VISIT = {
  /** the problem they asked about is still there, with nothing to show for it */
  missing: 0.08,
  /** nobody had put the company's papers in order */
  unprepared: 0.04,
  /** the person who met them could not answer for the company */
  cold: 0.04,
};
function buyer(): { i: number; o: any } | undefined {
  const e = S.exit;
  if (!e || (S.mi || 0) - e.at >= 3) return undefined;
  const open = (e.offers || []).map((o: any, i: number) => ({ i, o })).filter((x: any) => x.o.st === 'open' || x.o.st === 'raised');
  return open.sort((a: any, b: any) => b.o.val - a.o.val || a.i - b.i)[0];
}
/** What the buyer makes of the visit: a cut for each thing found wanting, and no more than was found. Never a rise. */
function buyerSees(id: string, meet: F.Meeting) {
  const o = S.exit?.offers?.[Number(id.slice(4))];
  if (!o || (o.st !== 'open' && o.st !== 'raised')) return;
  const why: string[] = [];
  let cut = 0;
  if (meet.kept === false || meet.asked) (cut += VISIT.missing), why.push('the problem they asked about was still there');
  if (!meet.prepared) (cut += VISIT.unprepared), why.push('nothing had been put in order for them');
  if (meet.cold) (cut += VISIT.cold), why.push('the person who met them could not answer for the company');
  if (!cut) return log(`${o.buyer} visited and found the company as it was described. Its offer stands.`, 'good');
  const was = o.val;
  o.val = Math.round(o.val * (1 - cut));
  o.visit = { cut: Math.round(cut * 100), mi: S.mi || 0 };
  log(`${o.buyer} cut its offer from ${money(was)} to ${money(o.val)} after its visit: ${why.join(', ')}.`, 'bad');
}
/** What an investor makes of the fortnight. In talks it moves their interest in the round; a holder's view moves the board's confidence. */
function tell(id: string | undefined, fund: number) {
  if (!id || !fund) return false;
  if (id.startsWith('cap:')) {
    if (!(S.cap || []).some((x: any) => x.kind === 'inv' && x.p > 0 && 'cap:' + x.n === id)) return false;
    apply({ boardConf: Math.max(-4, Math.min(3, Math.round(fund / 3))) });
    return true;
  }
  const x = (S.fr?.inv || []).find((y: any) => y.id === id && y.st !== 'pass');
  if (!x) return false;
  x.bonus = (x.bonus || 0) + fund;
  return true;
}

/** A satisfied account does not ask a supplier it is unhappy with for more, nor one it has only just signed. */
export const ASKS = { sat: 55, months: 3 };
function asking() {
  const every = kindOf(S.sector).asks, mi = S.mi || 0;
  if (!every || mi - (S.fn?.acctAt ?? -99) < every) return undefined;
  return (S.accts || []).filter((a: any) => (a.sat ?? 60) >= ASKS.sat && mi - (a.since ?? 0) >= ASKS.months).sort((x: any, y: any) => y.share - x.share || (x.id < y.id ? -1 : 1))[0];
}
function facts(): F.Facts {
  const N: any = opsNow(), inv = investor(), b = S.fn?.before, who = leads();
  // the account that is asking: one that already asked for something to be built, or, by the rhythm of this kind of
  // business (fortnight-kinds.ts), the largest account that is content enough to want more from the company
  const account = (S.accts || []).filter((a: any) => a.want).sort((x: any, y: any) => y.share - x.share)[0] || asking();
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
      ops: who.ops?.n || (staff.ops ? `Your ${String(rn('ops')).toLowerCase()}` : undefined),
      tech: who.tech?.n,
      fin: who.fin?.n || (staff.cfo || staff.fin ? 'Your finance lead' : undefined),
    },
    roles: { ops: rn('ops'), tech: who.tech ? (who.tech.role === 'cofounder' ? 'Co-founder' : rn('eng')) : '' },
    standing: { ops: standing(who.ops), tech: standing(who.tech), fin: standing(who.fin) },
    minds: { ops: mind(who.ops), tech: mind(who.tech), fin: mind(who.fin) },
    // the founder's own state, and the market everybody is in
    founder: { tired: b?.tired || 0, leaders: [who.ops, who.tech, who.fin].filter((p) => standing(p)).length },
    climate: S.clim?.k === 'boom' || S.clim?.k === 'winter' ? S.clim.k : 'normal',
    rival: S.rival?.n ? { n: S.rival.n, strength: Math.max(0, Math.min(1, S.rival.str ?? 0.4)) } : undefined,
    investor: inv,
    account: account && { id: account.id, n: account.n, share: account.share },
    before: b && { open: b.open, built: b.built, known: b.known, owed: b.owed, cause: b.cause, seen: b.seen, climate: b.climate },
  };
}

/**
 * What the problem is costing every month now, said as a fact on the receipt. It names what is happening to the
 * company, in the terms of its own kind of business, and nothing about what to do.
 */
function lasting(): string[] {
  const b = S.fn?.before, n = customersNow();
  if (!b || !L.weight(b, n)) return [];
  const customers = L.churnFactor(S.sector, b, n) - 1 >= L.weight(b, n) * 0.5, name = L.nameLoss(S.sector, b, n) >= L.weight(b, n);
  const what = customers && name ? 'More customers leave over it every month, and it is talked about.' : name ? 'It is talked about more every month.' : 'More customers leave over it every month.';
  return ['The problem is still there. ' + what];
}

/** The company's customers, counted the way a fortnight counts them. */
const customersNow = () => Math.max(10, Math.round((S.users || 0) / READ.unitsPerCustomer));

/**
 * How much faster customers leave each month because of a problem that has been left (fortnight-lasting.ts): 1 for a
 * company that has dealt with it. The game's own churn is multiplied by this (churnM in core.ts).
 */
export function fortnightChurn(): number {
  if (!S || S.phase !== 'hq' || !S.fn?.before) return 1;
  return L.churnFactor(S.sector, S.fn.before, customersNow());
}

/** Once a month on the campus: trial customers come back or do not, a plan nobody began begins, the next is offered. */
export function fortnightMonth() {
  if (S.phase !== 'hq' || !S.clim) return;
  const fn = S.fn, mi = S.mi || 0;
  // a problem that has been left costs the company's name a little every month, most where customers cannot leave
  if (fn?.before) {
    const owed = (fn.nameOwed || 0) + L.nameLoss(S.sector, fn.before, customersNow()), whole = Math.floor(owed);
    if (whole >= 1) apply({ hype: -whole });
    if (owed - whole > 0) fn.nameOwed = Math.round((owed - whole) * 100) / 100;
    else delete fn.nameOwed;
  }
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
  // a year after a fix, the next thing goes wrong: nothing is known about it and nothing has been built for it
  if (fn?.nextCause && mi >= fn.nextCause.at) {
    fn.before = { open: fn.before?.open, cause: fn.nextCause.i, built: [], known: [] };
    delete fn.nextCause;
  }
  if (fn?.cur?.st === 'plan' && fn.cur.mi < mi) {
    // nobody began it: it begins anyway. Two weeks with nothing on the calendar still happen: the queue is answered
    // or not, the investor still comes on Wednesday, and a problem that was left is left once more
    begin();
    return;
  }
  if (fn?.cur) return;
  // a promise made to an investor who has since gone is owed to nobody
  if (fn?.before?.owed && !promisedTo(fn.before.owed)) delete fn.before.owed;
  const sc = scenario();
  if (!sc || (fn && mi - (fn.at ?? -99) < GAP)) return;
  const x = facts(), sit = sc.read(x);
  if (!sit) return;
  const inv = investor(), who = leads();
  S.fn = {
    ...(fn || { n: 0 }),
    // when an account last asked for the team: the next ask waits its turn
    ...(x.account ? { acctAt: mi } : {}),
    cur: { ...F.open(sc.id, sit), st: 'plan', t: 0, mi, applied: 0, inv: inv?.id, acct: x.account?.id, who: { ops: who.ops?.id, tech: who.tech?.id, fin: who.fin?.id } },
  };
  if (!QUIET) toast('Two weeks to plan');
}

function begin() {
  const cur = S.fn?.cur;
  if (!cur || cur.st !== 'plan') return 'not now';
  refresh(cur);
  // who was leading each team on Monday morning: only they can remember the whole fortnight
  cur.whoAt = { ...cur.who };
  cur.st = 'run';
  cur.t = 0;
  cur.rev++;
}

/**
 * People leave and are hired while a fortnight is on the calendar. Who leads each team, and whether they can be handed
 * work, is read again from the company before the fortnight is moved or changed. Work that was handed over was handed
 * to one person: if they have gone, nobody else has it, and the rules (fortnight.ts) stop it there.
 */
const LEAD_OF: Record<string, 'tech' | 'ops' | 'fin'> = { core: 'tech', 'ops-lead': 'ops', 'fin-lead': 'fin' };
function refresh(cur: any) {
  const who: Record<string, any> = leads();
  cur.who = cur.who || {};
  for (const t of cur.sit.teams as F.Team[]) {
    const k = LEAD_OF[t.id];
    if (!k) continue;
    const p = who[k];
    if ((cur.plan as F.Item[]).some((i) => i.by === t.id && (i.st === 'set' || i.st === 'on'))) {
      t.standing = !!p && p.id === cur.who[k] && standing(p);
      continue;
    }
    cur.who[k] = p?.id;
    t.standing = standing(p);
    t.lead = p?.n || (t.id === 'core' ? undefined : t.id === 'ops-lead' ? `Your ${String(rn('ops')).toLowerCase()}` : 'Your finance lead');
    if (k === 'ops') cur.sit.w.ops = t.lead || '';
    if (k === 'tech') cur.sit.w.tech = t.lead || '';
  }
}

/** Every tick of the campus clock: play the half-days that have passed, pay for what started, close when it ends. */
export function fortnightTick(dt: number) {
  const cur = S.fn?.cur;
  if (cur) refresh(cur);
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
    if (e.k === 'void' && !QUIET) toast(sc.words.action[e.a!](cur.sit.w).n + (e.t === 'gone' ? ' did not happen: the person it was handed to has left' : ' did not start: the money was not there'));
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
  // what people say about the company: again only what the founder's choices changed
  const hype = Math.round(out.hype - base.hype);
  if (hype) apply({ hype });
  // what the fortnight cost the people in it (a weekend worked, a week of overtime), again against the same two weeks left alone
  const morale = Math.round((out.morale || 0) - (base.morale || 0));
  if (morale) apply({ morale });
  if (out.trial.n) fn.trial = { n: out.trial.n, kept: Math.max(0, Math.round(out.trial.kept)), at: (S.mi || 0) + 1 };
  // the investor who was met
  // they come back for what was missing, unless it has arrived since or larger work has settled it (F.owing)
  const still = F.owing(cur);
  // a buyer does not come back to ask again: what they found is in their offer now
  const sale = !!cur.inv && cur.inv.startsWith('buy:');
  if (cur.meet && sale) buyerSees(cur.inv!, cur.meet);
  else if (cur.meet && (tell(cur.inv, out.fund) || out.fund === 0) && cur.meet.kept === false && still)
    fn.follow = { at: (S.mi || 0) + 1, inv: cur.inv, who: cur.sit.meeting!.who, what: still };
  // the rival: stronger if its offer took customers or found the company behind, weaker if it paid for nothing
  if (S.rival?.n && cur.sit.rival && cur.rival) {
    const d = L.rivalShift({ ran: true, took: cur.metrics.toRival || 0, open: cur.open, customers: cur.sit.n.customers || customersNow() });
    if (d) S.rival.str = Math.round(Math.max(0.05, Math.min(0.95, (S.rival.str ?? 0.4) + d)) * 100) / 100;
  }
  // the account that asked: served, or kept waiting past its date
  const acct = cur.acct && (S.accts || []).find((a: any) => a.id === cur.acct);
  if (acct && out.account != null) {
    acct.sat = Math.max(0, Math.min(100, (acct.sat || 60) + (out.account ? 8 : -10)));
    if (out.account) acct.want = null;
  }
  const built = [...new Set([...(fn.before?.built || []), ...sc.built(cur)])];
  const owedNow = still;
  const cause = fn.before?.cause || 0, fixed = built.includes('fix');
  fn.before = {
    open: cur.open,
    built,
    known: cur.known,
    cause,
    // how many fortnights have ended with this problem still there: the next one is opened as one that has not gone away
    seen: fixed ? 0 : (fn.before?.seen || 0) + 1,
    // the founder's tiredness and the climate this was played in go into the next one
    ...(out.tired ? { tired: out.tired } : {}),
    climate: cur.sit.w.climate || 'normal',
    // a buyer's visit settles nothing with a fund: what was promised to one before it is still owed after it, unless it
    // has been built in the meantime
    ...(sale
      ? fn.before?.owed && !built.includes(fn.before.owed.what)
        ? { owed: fn.before.owed }
        : {}
      : owedNow && !built.includes(owedNow)
        ? { owed: { what: owedNow, who: cur.sit.meeting!.who, id: cur.inv } }
        : {}),
  };
  if (fixed && !fn.nextCause && sc.causes && cause + 1 < sc.causes(S.sector)) fn.nextCause = { i: cause + 1, at: (S.mi || 0) + NEXT_CAUSE };
  fn.n = (fn.n || 0) + 1;
  fn.at = S.mi || 0;
  fn.last = { mi: S.mi || 0, f: cur, units, hype, people: remember(sc, cur) };
  delete fn.cur;
  recordPage('fortnight-' + fn.n, 'Two weeks', line);
  log(line);
  if (!QUIET) toast('The fortnight is over');
}

/**
 * What the named people take away from the fortnight. Each memory is in their own words, as the rest of the game keeps
 * them (p.mem), and moves their trust in the founder. Only people who are still here and were part of it remember it.
 */
const MEMORY: { who: 'ops' | 'tech' | 'fin'; m: string; d: number; say: [string, string]; when: (did: (a: string) => F.Item | undefined, f: F.Fortnight) => boolean }[] = [
  { who: 'ops', m: 'was trusted to make the customer calls alone', d: 4, say: ['I made the calls myself last time.', 'I have made the calls myself twice now.'], when: (did) => did('call-customers')?.by === 'ops-lead' },
  { who: 'ops', m: 'sat beside you on the customer calls', d: 2, say: ['We made those calls together last time.', 'We have made those calls together twice now.'], when: (did) => !!did('call-customers') && !did('call-customers')!.by },
  { who: 'ops', m: 'kept the team late for a week because you asked', d: -2, say: ['We worked late for you last time.', 'We have worked late for you twice now.'], when: (did) => !!did('overtime') },
  { who: 'ops', m: 'was left with the queue while you chased growth', d: -4, say: ['Last time the queue was left to us.', 'Twice now the queue has been left to us.'], when: (did, f) => !did('lend-support') && !did('full-fix') && !did('narrow-fix') && (!!did('promotion') || !!did('big-account')) && f.open > f.sit.cases.open },
  { who: 'tech', m: 'ran the fix without you looking over it', d: 5, say: ['The last fix was ours to run.', 'The last two fixes were ours to run.'], when: (did) => did('full-fix')?.by === 'core' || did('narrow-fix')?.by === 'core' },
  { who: 'tech', m: 'got two weeks to fix it properly', d: 4, say: ['Last time we got the two weeks.', 'Twice now we have had the two weeks.'], when: (did) => !!did('full-fix') && !did('full-fix')!.by },
  { who: 'tech', m: 'watched the fix wait while we chased growth', d: -5, say: ['We knew the cause last time, and the fix waited.', 'We have known the cause twice now, and the fix has waited twice.'], when: (did, f) => f.known.includes('cause') && !did('full-fix') && !did('narrow-fix') && (!!did('promotion') || !!did('big-account')) },
  { who: 'fin', m: 'took the investor review off your hands', d: 3, say: ['I took the last review myself.', 'I have taken the last two reviews myself.'], when: (did, f) => did('prepare-review')?.by === 'fin-lead' && !f.meet?.cold },
  { who: 'fin', m: 'was sent alone to a meeting where something was missing', d: -4, say: ['I was in that room alone last time, with something missing.', 'Twice now I have been in that room alone with something missing.'], when: (_did, f) => !!f.meet?.cold },
];
const AGAIN = ', again';
/** How a lead stands with the founder now, and what they say about the last fortnight they were part of. */
function mind(p: any): F.Mind | undefined {
  if (!p) return undefined;
  const last = [...(p.mem || [])].reverse().find((e: any) => MEMORY.some((x) => e.m === x.m || e.m === x.m + AGAIN));
  const x = last && MEMORY.find((y) => last.m === y.m || last.m === y.m + AGAIN);
  return { trust: Math.round(p.trust ?? 50), ...(x ? { said: x.say[last.m.endsWith(AGAIN) ? 1 : 0] } : {}) };
}
function remember(sc: F.Scenario, cur: any) {
  const did = (a: string) => (cur.plan as F.Item[]).find((i) => i.a === a && i.st === 'done');
  const out: { n: string; m: string; d: number }[] = [];
  for (const x of MEMORY) {
    // somebody who took the job over partway was not there for what is being remembered
    const id = (cur.whoAt || cur.who)?.[x.who];
    const p = id && id === cur.who?.[x.who] && (S.ppl || []).find((q: any) => q.id === id && !q.gone);
    if (!p || out.some((o) => o.n === p.n) || !x.when(did, cur)) continue;
    // the same thing a second time is not the same size: it is remembered as having happened again, and weighs enough
    // for the person to bring it up themselves months later (the game's own "Because you…", core.ts)
    const again = (p.mem || []).some((e: any) => e.m === x.m || e.m === x.m + AGAIN);
    const m = again ? x.m + AGAIN : x.m, d = again ? Math.round(x.d * 2.5) : x.d;
    p.mem = (p.mem || []).concat({ mi: S.mi || 0, m, d }).slice(-6);
    p.trust = Math.max(0, Math.min(100, (p.trust ?? 50) + d));
    out.push({ n: p.n, m, d });
  }
  return out;
}

/** The fund asked for something that was promised and did not come. The founder says what happens now. */
function answerFund(k: 'recommit' | 'withdraw', late = false) {
  const fn = S.fn, f = fn?.follow;
  if (!f) return 'not now';
  const fx = FUND_ANSWER[k] as any;
  tell(f.inv, fx.fund);
  apply({ ...(fx.morale ? { morale: fx.morale } : {}), ...(fx.boardConf ? { boardConf: fx.boardConf } : {}) });
  if (k === 'withdraw' && fn.before) delete fn.before.owed;
  if (k === 'recommit' && fn.before) fn.before.owed = { what: f.what, who: f.who, id: f.inv };
  const what = (fn.last && scenario(fn.last.f.id)?.words.evidence(f.what, fn.last.f.sit.w)) || f.what;
  const note = k === 'recommit' ? `You told ${f.who} the ${what} will be there at the next review.` : late ? `${f.who} stopped waiting for the ${what}.` : `You told ${f.who} the ${what} is not coming this quarter.`;
  log(note);
  if (late && !QUIET) inboxAdd({ title: 'No answer about the ' + what, from: f.who, text: note });
  delete fn.follow;
}

/** Every change the founder makes to the fortnight. Returns why it was refused, or nothing. */
export function fortnightAct(a: { do?: string; a?: string; s?: number; rev?: number; by?: number }) {
  const fn = S.fn, cur = fn?.cur;
  if (a.do === 'recommit' || a.do === 'withdraw') return fn?.follow && (S.mi || 0) >= fn.follow.at ? answerFund(a.do) : 'not now';
  if (!cur) return 'no fortnight';
  const sc = scenario(cur.id);
  if (!sc) return 'no fortnight';
  if (a.rev !== cur.rev) return REFUSED.stale;
  refresh(cur);
  const cash = Math.max(0, Math.floor(S.cash)), defs = sc.actions(cur);
  let r: F.Answer;
  if (a.do === 'add') r = F.schedule(cur, defs, { a: String(a.a), s: a.s, rev: cur.rev, by: !!a.by }, cash);
  else if (a.do === 'move') r = F.reschedule(cur, defs, { a: String(a.a), s: a.s, rev: cur.rev }, cash);
  else if (a.do === 'drop') r = F.unschedule(cur, { a: String(a.a), rev: cur.rev }, defs);
  else if (a.do === 'go') r = F.resume(cur, cur.rev);
  else if (a.do === 'begin') return begin();
  else return 'unknown';
  if (!r.ok) return REFUSED[r.why] + (r.team ? ` (${sc.words.team(r.team, cur.sit.w)})` : '');
}
export const REFUSED: Record<F.Refusal, string> = {
  over: 'The fortnight is over.', stale: 'The plan changed. Look again.', unknown: 'That is not on offer now.', fixed: 'That can only go on the Friday before the weekend.',
  duplicate: 'Already on the calendar.', past: 'That half-day has gone.', late: 'There are not enough days left for it.',
  locked: 'You do not know enough to ask for this yet.', time: 'You have no half-days left.', busy: 'You are already somewhere else that half-day.',
  short: 'The team would not finish inside the fortnight.', booked: 'That team is already booked then.',
  cash: 'There is not enough money in the bank for it.', started: 'It has already started.', hold: 'Read what you found first.',
  'cannot-hand': 'This one needs you.', 'no-lead': 'Nobody here has the standing to take this from you yet.', handed: 'You have already handed one thing over this fortnight.',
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
      halfDays: F.founderHas(f, defs), used: F.founderUsed(f, defs), reserved: F.reserved(f, defs),
      open: f.open, opened: f.sit.cases.open, cases: sc.words.cases(w),
      meeting: f.sit.meeting && { slot: f.sit.meeting.slot, who: f.sit.meeting.who, owes: f.sit.meeting.promised ? sc.words.evidence(f.sit.meeting.promised, w) : '' },
      // what was just found is read first: the work it opens is offered after that
      actions: defs.filter((d) => !f.hold || d.needs !== f.hold.fact).map((d) => {
        const item = f.plan.find((i: F.Item) => i.a === d.id && i.st !== 'void');
        const every = Array.from({ length: F.SLOTS }, (_, s) => s);
        const slots = item || f.done || f.hold ? [] : every.filter((s) => F.check(f, defs, d.id, s, cash).ok);
        // handing it to the lead: who, when they could start, and what it takes in place of the founder's time.
        // "A day longer" is said only where the engine really finishes it later: work that ends on the fortnight's
        // last day ends there whoever runs it
        const lead = d.hand && f.sit.teams.find((t: F.Team) => t.id === d.hand!.team);
        const hand = !d.hand || !lead?.lead || /^Your /.test(lead.lead) || item || f.done || f.hold ? null : {
          to: lead.lead,
          slots: every.filter((s) => F.check(f, defs, d.id, s, cash, true).ok),
          why: REFUSED[(F.check(f, defs, d.id, Math.max(f.at, 0), cash, true) as any).why as F.Refusal] || '',
          takes: [d.hand.close ? `${lead.lead} away from ${sc.words.cases(w)}` : '', d.hand.slower && F.doneSlot(Math.max(f.at, 0), d, true) > F.doneSlot(Math.max(f.at, 0), d) ? 'a day longer' : '', d.hand.cold ? 'you do not see it first' : ''].filter(Boolean),
        };
        // why it cannot go anywhere: the reason that says most, of those the remaining half-days give
        const refusals = item || slots.length || f.done || f.hold ? [] : Array.from({ length: F.SLOTS - f.at }, (_, k) => F.check(f, defs, d.id, f.at + k, cash));
        const first = (['time', 'cash', 'booked', 'short', 'late', 'busy'] as const).map((why) => refusals.find((r) => !r.ok && r.why === why)).find(Boolean) || refusals[0] || null;
        return {
          id: d.id, ...sc.words.action[d.id](w), halfDays: d.halfDays, gives: d.gives || 0, cash: d.cash || 0,
          with: (d.book || []).map((b) => team(b.team) + ('days' in b ? (b.days >= F.DAYS ? ' for both weeks' : b.days === 5 ? ' for one week' : ` for ${b.days} days`) : '')),
          slots, hand, item: item && { s: item.s, st: item.st, end: F.doneSlot(item.s, d, !!item.by), by: item.by ? f.sit.teams.find((t: F.Team) => t.id === item.by)?.lead || '' : '' },
          why: first && !first.ok ? REFUSED[first.why] : '',
          blockedBy: first && !first.ok && first.team ? F.bookings(f, defs).filter((b) => b.team === first.team).map((b) => ({ n: name(b.a), from: b.from, to: b.to })) : [],
        };
      }),
      calendar: Array.from({ length: F.SLOTS }, (_, s) => {
        const i = f.plan.find((x: F.Item) => x.st !== 'void' && !x.by && D[x.a] && x.s <= s && s < x.s + D[x.a].halfDays);
        return i ? sc.words.action[i.a](w).s : '';
      }),
      teams: f.sit.teams.map((t: F.Team) => ({ id: t.id, n: team(t.id), booked: F.bookings(f, defs).filter((b) => b.team === t.id && !b.slots).map((b) => ({ n: name(b.a), from: b.from, to: b.to })) })),
      hold: f.hold && sc.words.found(f.hold.fact, w),
      voided: f.plan.filter((i: F.Item) => i.st === 'void').map((i: F.Item) => ({ n: name(i.a), why: i.why })),
    };
  };
  const last = fn.last && {
    mi: fn.last.mi,
    line: sc.words.receipt(fn.last.f),
    carry: [...sc.words.carry(fn.last.f), ...(fn.last.hype <= -1 ? ['What people say about you got worse.'] : fn.last.hype >= 1 ? ['What people say about you got better.'] : []), ...lasting()],
    units: fn.last.units,
    numbers: receiptRows(sc, fn.last.f),
    people: fn.last.people || [],
    /* the pieces of work that were on the plan, for showing each in the building it was done in: which were
       finished, and who had them when a lead did */
    did: (fn.last.f.plan || []).filter((i: F.Item) => i.st !== 'void' && sc.words.action[i.a]).map((i: F.Item) => ({
      id: i.a, n: sc.words.action[i.a](fn.last.f.sit.w).n, done: i.st === 'done',
      by: i.by ? fn.last.f.sit.teams.find((t: F.Team) => t.id === i.by)?.lead || '' : '',
    })),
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
            { k: 'recommit', n: 'Promise it for the next review' },
            { k: 'withdraw', n: 'Say it is not coming this quarter' },
          ] }
      : null,
    trial: fn.trial ? { n: fn.trial.n, at: fn.trial.at } : null,
  };
}
/**
 * The customers who have a problem now, for the building where customers are looked after: how many are waiting, what
 * support hears, and, once somebody has asked them, what they said. Null when there is no such problem, or when one has
 * begun that nobody has been told about yet: this never says anything the founder has not been shown.
 */
export function customerTrouble() {
  const fn = S.fn;
  if (!fn || S.phase !== 'hq') return null;
  const cur = fn.cur, b = fn.before, sc = scenario(cur?.id || fn.last?.f.id);
  if (!sc) return null;
  if (cur ? !cur.sit.cases.arrive.defect : !b?.seen || (b.built || []).includes('fix')) return null;
  const w = cur ? cur.sit.w : fn.last?.f.sit.w, known: string[] = (cur ? cur.known : b.known) || [], built: string[] = [...(b?.built || []), ...(cur ? sc.built(cur) : [])];
  // what was just found is read on the calendar page first
  const heard = known.includes('cause') && !cur?.hold;
  return {
    open: Math.round(cur ? cur.open : b.open || 0), cases: sc.words.cases(w), ...sc.words.trouble(w),
    from: w.ops || 'Support', heard: heard ? sc.words.found('cause', w) : null,
    pilot: built.includes('pilot') && !built.includes('fix'), fixed: built.includes('fix'), times: b?.seen || 0,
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
  if (r.handed.n) rows.splice(rows.length - 1, 0, { n: 'Not closed, because a lead was doing your part', v: r.handed.n, days: days(r.handed.from) });
  if (r.spent.n) rows.push({ n: 'Money spent', v: r.spent.n, days: days(r.spent.from) });
  return rows;
}
