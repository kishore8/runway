/*
 * The first fortnight scenario, for every kind of business: customers have a problem whose cause nobody has asked
 * them about, a large account wants something of its own, a rival is running an offer, and an investor is coming on
 * Wednesday of week two. The founder has four half-days.
 *
 * The shape is the same everywhere; the words are each business's own (fortnight-trades.ts). A payments company
 * hears about settlement reports, a coffee roaster about roast dates, a drone maker about dust.
 *
 * What is here: which actions exist for a situation (`actions`), the situations the tests replay (`fixture`), how a
 * company's own figures become a situation (`read`), what a finished fortnight means in the game's own units
 * (`outcome`), and how the words are put together (`WORDS`, `opening`, `receiptLine`, `carryLines`).
 *
 * The sizes in `fixture` are the test fixtures of the design brief (three plans ending at 20, 170 and 35 open) and
 * `READ` is untuned: neither is balance. Sizes are never shown beside an option.
 */
import { type ActionDef, type Facts, type Fortnight, type Outcome, type Scenario, type Situation, DAYS, dayName, dayOf, receipt, carry, owing } from './fortnight.ts';
import { TRADES, causesIn, tradeAt, type Trade } from './fortnight-trades.ts';
import { kindOf } from './fortnight-kinds.ts';

export const ID = 'squeeze';
/** This business's words, with the problem it has now (w.cause counts from 0; fortnight-trades.ts has the later ones). */
const trade = (w: Record<string, string>): Trade => tradeAt(w.trade, +w.cause || 0) || TRADES.saas;

/** Which actions this company can be offered now. Built from facts only: an action that does not fit is left out. */
export function actions(f: Pick<Fortnight, 'sit' | 'known'> & { plan?: Fortnight['plan'] }): ActionDef[] {
  const { sit } = f, n = sit.n, team = (id: string) => sit.teams.some((t) => t.id === id);
  const out: ActionDef[] = [];
  out.push({
    id: 'call-customers',
    halfDays: 1,
    book: team('ops-lead') ? [{ team: 'ops-lead', withFounder: true }] : [],
    // the operations lead can make the calls alone: their own queue goes unwatched while they do
    hand: { team: 'ops-lead', close: n.handCloses || 0 },
    effects: [{ k: 'discover', fact: 'cause' }],
  });
  if (team('core') && ((sit.cases.arrive.defect || 0) > 0 || sit.meeting?.promised === 'fix'))
    out.push({
      id: 'full-fix',
      halfDays: 2,
      // how long the team is on it, and when it is done, depend on the kind of business (fortnight-kinds.ts):
      // a kitchen changes in a week, an engineering team needs both, a redesign is finished on the last day
      book: [{ team: 'core', days: n.kFixDays || DAYS }],
      // a team whose lead has stopped believing the founder takes a day longer over it, whoever is in the room
      takes: 'kFixTakes' in n ? (n.kFixTakes ? n.kFixTakes + (n.slowTeam || 0) : 'end') : 7,
      // the tech lead can run it without the founder, a day slower: late for a Wednesday meeting. A lead who has been
      // trusted before and trusts the founder runs it as fast alone
      hand: { team: 'core', slower: n.handSlower ?? 1 },
      effects: [{ k: 'prevent', cause: 'defect', n: n.fixStops || 0 }, { k: 'evidence', id: 'fix' }],
    });
  if (n.promoCost > 0)
    out.push({
      id: 'promotion',
      halfDays: 1,
      cash: n.promoCost,
      takes: 'end',
      tag: 'campaign',
      effects: [{ k: 'cases', cause: 'promotion', n: n.promoCases || 0 }, { k: 'metric', key: 'trial', n: n.promoTrials || 0 }],
    });
  if (team('core') && n.accountCount > 0)
    out.push({
      id: 'big-account',
      halfDays: 2,
      book: [{ team: 'core', days: DAYS }],
      takes: 'end',
      effects: [{ k: 'cases', cause: 'account', n: n.accountCases || 0 }, { k: 'metric', key: 'account', n: n.accountCount }],
    });
  if (sit.meeting)
    out.push({
      id: 'prepare-review',
      // with nobody in finance, the founder puts the review together alone: twice the time
      halfDays: team('fin-lead') ? 1 : 2,
      book: team('fin-lead') ? [{ team: 'fin-lead', withFounder: true }] : [],
      latest: sit.meeting.slot - 1,
      // finance can prepare it alone; if something owed is missing, the investor notices who did not come to say so
      ...(team('fin-lead') ? { hand: { team: 'fin-lead', cold: true } } : {}),
      effects: [{ k: 'prepare' }],
    });
  if (team('lend'))
    out.push({
      id: 'lend-support',
      halfDays: 1,
      book: [{ team: 'lend', days: 5 }],
      takes: 5,
      hand: { team: 'ops-lead', close: n.handCloses || 0 },
      effects: [{ k: 'close', n: n.lendCloses || 0, days: 5 }, { k: 'metric', key: 'less', n: -(n.lendLess || 0) }],
    });
  // overtime: once there is an operations lead who can run a late shift, the extra hours are the support team's, asked
  // for and paid, and not the founder's weekend. It takes none of the founder's time; it costs money and the team's mood
  if (team('late'))
    out.push({
      id: 'overtime',
      halfDays: 0,
      cash: n.lateCost || 0,
      book: [{ team: 'late', days: 5 }],
      takes: 5,
      effects: [{ k: 'close', n: n.lateCloses || 0, days: 5 }, { k: 'metric', key: 'overtime', n: 1 }],
    });
  // until then, the founder's own weekend: one more half-day now, paid for in the fortnight after (see `tired` in read
  // and outcome). A fortnight that was already on the calendar when overtime came in has no `late` team and keeps its
  // weekend (a company read from the game carries the founder's state; the brief's fixture does not, and has neither)
  else if ('tired' in n) out.push({ id: 'work-weekend', halfDays: 0, at: WEEKEND, gives: 1, effects: [{ k: 'metric', key: 'weekend', n: 1 }] });
  // a narrower fix, offered only once the founder has heard the cause from the customers who have it
  // and only while there is still something for it to fix: not once the cause is gone, nor beside the full fix
  const fixing = (f.plan || []).some((i) => i.a === 'full-fix' && i.st !== 'void');
  // and not in a business where the whole fix is as quick as a narrow one would be
  if (team('core') && f.known.includes('cause') && (sit.cases.arrive.defect || 0) > 0 && !fixing && (n.narrowStops || 0) > 0)
    out.push({
      id: 'narrow-fix',
      halfDays: 1,
      needs: 'cause',
      book: [{ team: 'core', days: 5 }],
      takes: 5,
      hand: { team: 'core', slower: n.handSlower ?? 1 },
      effects: [{ k: 'prevent', cause: 'defect', n: n.narrowStops || 0 }, { k: 'evidence', id: 'pilot' }],
    });
  return out;
}

const SIZES = {
  fixStops: 40, narrowStops: 25, lendCloses: 40, lendLess: 20, handCloses: 10,
  promoCases: 40, promoTrials: 160, promoCost: 300000, accountCases: 30, accountCount: 80,
};
const TEAMS = [
  { id: 'core', n: 'Engineering team', lead: 'Kabir', standing: true },
  { id: 'ops-lead', n: 'Operations lead', lead: 'Ananya', standing: true },
  { id: 'fin-lead', n: 'Finance lead', lead: 'Meera', standing: true },
  { id: 'lend', n: 'Onboarding staff' },
];
const NAMES = { trade: 'upi', ops: 'Ananya', opsRole: 'operations lead', tech: 'Kabir', techRole: 'CTO', fund: 'the fund', account: 'the retail chain', rival: 'A rival', city: 'Hyderabad' };

/** The situations from the design brief, for the tests. They are a payments company's, in a payments company's words. */
export function fixture(kind: 'strained' | 'healthy' | 'short' = 'strained', tradeId = 'upi', cause = 0): Situation {
  const strained: Situation = {
    founderHalfDays: 4,
    cash: 2400000,
    burn: 600000,
    cases: { open: 120, arrive: { ordinary: 40, defect: 40 }, close: 100 },
    teams: TEAMS.map((t) => ({ ...t, ...(t.id === 'core' ? { n: (TRADES[tradeId] || TRADES.upi).team } : {}) })),
    truths: ['cause'],
    known: [],
    meeting: { slot: 14, who: NAMES.fund, promised: 'fix' },
    rival: { n: NAMES.rival, budget: 500000, weekCost: 300000, pull: 30 },
    n: { ...SIZES },
    w: { ...NAMES, trade: tradeId, cause: String(cause) },
  };
  if (kind === 'short') return { ...strained, cash: 200000 };
  if (kind === 'healthy')
    return {
      ...strained,
      cases: { open: 15, arrive: { ordinary: 30 }, close: 130 },
      truths: [],
      meeting: { slot: 14, who: NAMES.fund },
    };
  return strained;
}

/* ---------- a company's own figures become a situation ---------- */
/**
 * Untuned. The company is read as groups of `unitsPerCustomer` of whatever it counts (payments, orders, seats): one
 * group is one merchant, one client team, one neighbourhood of buyers. Everything else is per group.
 */
export const READ = {
  unitsPerCustomer: 40,
  unitsPerTrial: 4,
  minUnits: 400,
  /** problems a fortnight, per customer, when operations are perfect; a stretched company gets up to twice as many */
  arrivePerCustomer: 0.32,
  /** how much of that comes from the one cause nobody has found yet, and how much is left of it after the narrow fix */
  defectShare: 0.5,
  defectAfterPilot: 0.4,
  /** what support closes in a fortnight, as a share of the problems a healthy company gets: from operations health, 0 to 1 */
  closeAtWorst: 0.6,
  closeAtBest: 1.2,
  /** the queue carried in from the last fortnight is never more than this many fortnights of problems */
  backlogCap: 3,
  /** two people lent to support for a week sign this share fewer new customers (what they close is the kind's) */
  lendLess: 0.01,
  handCloses: 0.1,
  /** a week of the support team staying late: what it closes, as a share of a fortnight's closing, and what the hours
      cost, as a share of a month's costs. First guesses, not tuned */
  lateCloses: 0.2,
  lateCost: 0.03,
  /**
   * people: a lead who trusts the founder this much covers their own queue while away (half the complaints left open)
   * and runs handed work as fast as with the founder; one who trusts this little does the job and no more
   */
  trusts: 70,
  doubts: 40,
  doubtCloses: 0.9,
  /** an offer: the people it brings and how many a rival takes in a week, before the kind of business scales them */
  promoTrials: 0.8,
  rivalPull: 0.1,
  accountCases: 0.375,
  customersLostPerOpenCase: 0.1,
  /** a problem that never happens keeps more customers than one that happens and is closed: per problem prevented */
  customersKeptPerPrevented: 0.05,
  trialsKept: 0.35,
  trialsKeptWhenBehind: 0.15,
  behindAt: 0.5,
};
const round = Math.round;
/** Friday afternoon of week one: the weekend follows it. */
export const WEEKEND = 9;
/**
 * The founder's own stamina and the market's money (the brief's longer arcs: founder life and economic cycles).
 *   - a weekend worked gives a half-day now and takes one from the next fortnight, unless enough leads can carry work
 *     without the founder; two fortnights of it is the floor
 *   - a funding winter or boom is the same weather for everybody: the rival has less or more to spend on its offer,
 *     customers come to an offer less or more readily, and an investor forgives a missing promise less or more
 */
export const LIFE = { halfDays: 4, floor: 2, weekendMorale: -2, overtimeMorale: -2, leadersToRest: 2 };
export const CLIMATE: Record<string, { money: number; demand: number; miss: number; kept: number }> = {
  boom: { money: 1.3, demand: 1.1, miss: -6, kept: 5 },
  normal: { money: 1, demand: 1, miss: -8, kept: 6 },
  winter: { money: 0.5, demand: 0.75, miss: -12, kept: 8 },
};
export function read(x: Facts): Situation | null {
  const t = TRADES[x.sector];
  // what differs between a payments company, a kitchen and a scooter plant (fortnight-kinds.ts)
  const K = kindOf(x.sector);
  const core = x.staff.eng || 0;
  const tired = Math.max(0, Math.min(LIFE.halfDays - LIFE.floor, x.founder?.tired || 0));
  const C = CLIMATE[x.climate || 'normal'] || CLIMATE.normal;
  // how each lead stands with the founder: nobody named, or nothing known, is neither trusted nor doubted
  const trusts = (k: 'ops' | 'tech') => (x.minds?.[k]?.trust ?? 55) >= READ.trusts, doubts = (k: 'ops' | 'tech') => (x.minds?.[k]?.trust ?? 55) < READ.doubts;
  if (!t || x.units < READ.minUnits || core < 1) return null;
  const customers = Math.max(10, round(x.units / READ.unitsPerCustomer));
  const health = Math.max(0, Math.min(1, x.health / 100)), strain = 1 - health;
  const normal = customers * READ.arrivePerCustomer;
  const arrive = round(normal * (1 + strain));
  const built = x.before?.built || [];
  // which of this business's problems it has now: when the last one is fixed there is nothing left to find
  const cause = x.before?.cause || 0;
  const broken = cause < causesIn(x.sector) && !built.includes('fix');
  const defect = broken ? round(arrive * READ.defectShare * (built.includes('pilot') ? READ.defectAfterPilot : 1)) : 0;
  // what support can close follows the health the game already keeps for operations, so it grows with the company
  const close = Math.max(1, round(normal * (READ.closeAtWorst + (READ.closeAtBest - READ.closeAtWorst) * health)));
  const open = Math.min(x.before?.open ?? round(arrive * (0.5 + strain * 2)), round(arrive * READ.backlogCap));
  // a promise is owed to the investor it was made to, and to nobody else
  const o = x.before?.owed;
  const owed = !!o && !!x.investor && (o.id ? o.id === x.investor.id : o.who === x.investor.n);
  // what an investor can be shown by the review, and so the only thing a promise for that day can be. Where the whole
  // fix is not finished until the fortnight's last day (a new formula, a redesign) it is the results from the pilot;
  // once those exist there is nothing more to show by then, and nothing is asked for. Nobody is held to a date the
  // business cannot meet
  const byReview = K.fixTakes ? 'fix' : built.includes('pilot') ? '' : 'pilot';
  // a fortnight is worth the founder's attention when something pulls against something else: a problem with an unfound
  // cause, something owed, or an account asking for the team. Without one of those there is nothing to plan
  if (!defect && !x.account && !owed) return null;
  const teams: Situation['teams'] = [{ id: 'core', n: t.team, lead: x.people.tech, standing: !!x.standing?.tech }];
  if (x.people.ops) teams.push({ id: 'ops-lead', n: x.roles?.ops || 'Operations lead', lead: x.people.ops, standing: !!x.standing?.ops });
  if (x.people.fin) teams.push({ id: 'fin-lead', n: 'Finance lead', lead: x.people.fin, standing: !!x.standing?.fin });
  if ((x.staff.rep || 0) >= 2) teams.push({ id: 'lend', n: cap(t.lend) });
  // somebody who can run a late shift, and people to work it
  const late = !!x.people.ops && !!x.standing?.ops && (x.staff.sup || 0) + (x.staff.ops || 0) >= 2;
  if (late) teams.push({ id: 'late', n: 'Support team' });
  const share = x.account ? Math.min(0.6, x.account.share) : 0;
  const count = x.account ? Math.max(2, round(customers * share * K.grows)) : 0;
  return {
    founderHalfDays: Math.max(LIFE.floor, LIFE.halfDays - tired),
    cash: x.cash,
    burn: x.burn,
    cases: { open, arrive: defect ? { ordinary: arrive - defect, defect } : { ordinary: arrive }, close: doubts('ops') ? Math.max(1, round(close * READ.doubtCloses)) : close },
    teams,
    truths: defect ? ['cause'] : [],
    known: x.before?.known || [],
    meeting: x.investor && { slot: 14, who: x.investor.n, ...(x.investor.buyer ? { buyer: true } : {}), ...(broken && byReview ? { ...(owed ? { promised: byReview } : { wants: byReview }), ...(byReview === 'pilot' ? { settles: ['fix'] } : {}) } : {}) },
    rival: x.rival && { n: x.rival.n, budget: round(x.costs * (0.5 + x.rival.strength) * C.money), weekCost: round(x.costs / 2), pull: Math.max(1, round(customers * READ.rivalPull * K.bite)) },
    n: {
      fixStops: round(defect * K.fixNow),
      // a pilot that has already run is in the pilot stores already: running it again would stop nothing more
      narrowStops: built.includes('pilot') ? 0 : round(defect * K.narrowNow),
      lendCloses: round(close * K.lend),
      lendLess: Math.max(1, round(customers * READ.lendLess)),
      handCloses: round(close * READ.handCloses * (trusts('ops') ? 0.5 : 1)),
      handSlower: trusts('tech') ? 0 : 1,
      ...(late ? { lateCloses: Math.max(1, round(close * READ.lateCloses)), lateCost: Math.max(20000, round((x.costs * READ.lateCost) / 10000) * 10000) } : {}),
      // the founder and the market
      tired, leaders: x.founder?.leaders || 0, fundMiss: C.miss, fundKept: C.kept,
      slowTeam: doubts('tech') ? 1 : 0,
      promoCases: round(arrive * K.flood),
      promoTrials: round(customers * READ.promoTrials * K.bring * C.demand),
      promoCost: Math.max(50000, round(x.costs / 2 / 10000) * 10000),
      accountCases: count ? Math.max(1, round(count * READ.accountCases)) : 0,
      accountCount: count,
      // the kind of business, for the full fix's calendar and for what the fortnight means afterwards (outcome)
      customers,
      kFixDays: K.fixDays, kFixTakes: K.fixTakes, kFixNow: K.fixNow, kLend: K.lend,
      kLeave: K.leave, kRepute: K.repute, kKeep: K.keep, kKeepBehind: K.keepBehind,
      kMissUnits: x.account ? round(x.units * share * K.miss) : 0,
    },
    w: {
      fixReach: K.fixNow === 0 ? 'later' : K.fixNow < 1 ? 'new' : '', lendWeak: K.lend <= 0.2 ? '1' : '',
      trade: x.sector, cause: String(Math.min(cause, causesIn(x.sector) - 1)), again: x.before?.seen ? '1' : '', city: x.city,
      ops: x.people.ops || '', opsRole: (x.roles?.ops || 'operations lead').toLowerCase(),
      // what each lead says about the last fortnight, and whether they have stopped going out of their way
      climate: x.climate && x.climate !== 'normal' ? x.climate : '', turned: x.climate && x.before?.climate && x.before.climate !== x.climate ? '1' : '',
      opsSaid: x.minds?.ops?.said || '', techSaid: x.minds?.tech?.said || '', opsDoubts: doubts('ops') ? '1' : '', techDoubts: doubts('tech') ? '1' : '',
      tech: x.people.tech || '', techRole: (x.roles?.tech || '').toLowerCase(),
      fund: x.investor?.n || '', buyer: x.investor?.buyer ? '1' : '', account: x.account?.n || '', rival: x.rival?.n || '',
    },
  };
}

/* ---------- what a finished fortnight means for the company ---------- */
/** In the game's own units: customers gained and lost now, those who came for the offer, and what the fund makes of it. */
export function outcome(f: Fortnight): Outcome & { parts: Record<string, number>; behind: boolean } {
  const m = f.metrics;
  const account = m.account || 0, less = -(m.less || 0), toRival = m.toRival || 0;
  // counted in the game's own units, so that a small company is not rounded down to nothing
  const per = READ.unitsPerCustomer;
  const n = f.sit.n;
  const leaving = Math.round(f.open * (n.kLeave ?? READ.customersLostPerOpenCase) * per);
  const spared = Math.round(Object.values(f.saved).reduce((a, b) => a + b, 0) * READ.customersKeptPerPrevented * per);
  const behind = f.open > f.sit.cases.open * READ.behindAt;
  const kept = Math.floor((m.trial || 0) * (behind ? (n.kKeepBehind ?? READ.trialsKeptWhenBehind) : (n.kKeep ?? READ.trialsKept)));
  const asked = n.accountCount > 0, served = f.plan.some((i) => i.a === 'big-account' && i.st === 'done');
  // an account kept waiting past its date takes some of its business elsewhere: how much depends on the kind of business
  const waiting = asked && !served ? n.kMissUnits || 0 : 0;
  return {
    units: (account - less) * per + spared - leaving - waiting - toRival * READ.unitsPerTrial,
    parts: { account, spared, less, leaving, waiting, toRival },
    /** what people say: where customers cannot simply leave (they have already bought), unanswered problems cost the company's name */
    hype: n.customers ? -Math.round((f.open / n.customers) * (n.kRepute || 0) * 100) : 0,
    /** people who came for the offer: these count only if they come back next month */
    trial: { n: m.trial || 0, kept: kept * READ.unitsPerTrial },
    behind,
    /** how the fund's view of the company moves: a kept promise and a prepared review help, a missing one costs */
    fund: f.meet ? (f.meet.kept === false ? (n.fundMiss ?? -8) : f.meet.kept ? (n.fundKept ?? 6) : 0) + (f.meet.prepared ? 3 : -2) + (f.meet.cold ? -3 : 0) : 0,
    // a weekend worked is felt now, and in the founder's time next fortnight unless enough leads can carry work alone:
    // rest takes one fortnight off the tiredness, and a staffed team another
    morale: (m.weekend || 0) * LIFE.weekendMorale + (m.overtime || 0) * LIFE.overtimeMorale + 0,
    tired: Math.max(0, Math.min(LIFE.halfDays - LIFE.floor, (n.tired || 0) + (m.weekend || 0) - (m.weekend ? 0 : 1) - ((n.leaders || 0) >= LIFE.leadersToRest ? 1 : 0))),
    account: asked ? served : null,
    open: f.open,
  };
}

/* ---------- words ---------- */
type Words = { n: string; s: string; t: string };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const short = (t: Trade) => t.short || t.owed;
/** What each option is called and what it does. Nothing here says what it is good or bad for: that is the founder's to work out. */
export const WORDS: Record<string, (w: Record<string, string>) => Words> = {
  'call-customers': (w) => ({ n: trade(w).call, s: 'Calls', t: 'You hear the problem in their words.' }),
  'full-fix': (w) => ((t) => ({ n: t.fix.n, s: t.fix.s, t: t.fix.t + (w.fixReach === 'later' ? ' It changes what you make from now on, not what is already out there.' : w.fixReach === 'new' ? ' It reaches new orders first.' : '') }))(trade(w)),
  promotion: (w) => ((t) => ({ n: t.promo.n, s: t.promo.s, t: t.promo.t }))(trade(w)),
  'big-account': (w) => ((t) => ({ n: t.account.n(w.account || 'your largest account'), s: t.account.s, t: t.account.t }))(trade(w)),
  'prepare-review': (w) =>
    w.buyer
      ? { n: 'Prepare for the buyer’s visit', s: 'Visit', t: `Put what you have in order for ${w.fund}.` }
      : { n: 'Prepare the investor review', s: 'Review', t: `Put what you have in order for ${w.fund || 'the fund'}.` },
  'lend-support': (w) => ((t) => ({ n: `Lend two ${t.lend} to support`, s: 'Support', t: `For one week they answer ${t.cases}${w.lendWeak ? ', as far as people from sales can' : ''}.` }))(trade(w)),
  'narrow-fix': (w) => ((t) => ({ n: t.narrow.n, s: t.narrow.s, t: t.narrow.t }))(trade(w)),
  'work-weekend': () => ({ n: 'Work through the weekend', s: 'Weekend', t: 'One more half-day of your own time this fortnight.' }),
  overtime: (w) => ({ n: 'Ask the support team for a week of overtime', s: 'Overtime', t: `For one week they stay late and answer ${trade(w).cases}. They are paid for the hours.` }),
};
const EVIDENCE = (id: string, w: Record<string, string>) => (id === 'fix' ? trade(w).owed : id === 'pilot' ? 'pilot results' : id);
/** What an investor is owed, by its name; the short name where a sentence already says whose it is. */
const owedName = (id: string, w: Record<string, string>, long = false) => (id === 'fix' && !long ? short(trade(w)) : EVIDENCE(id, w));
const TEAM = (id: string, w: Record<string, string>) => (({ core: trade(w).team, 'ops-lead': cap(w.opsRole || 'operations lead'), 'fin-lead': 'Finance lead', lend: `Two ${trade(w).lend}`, late: 'Support team' }) as Record<string, string>)[id] || id;
const FOUND = (fact: string, w: Record<string, string>) => ({ from: `One of the ${trade(w).who} you called`, text: fact === 'cause' ? trade(w).found : '' });

/** The opening: who is saying what on Monday morning. Built from the situation's own figures and names. */
export function opening(sit: Situation) {
  const t = trade(sit.w), w = sit.w, lines: { from: string; text: string }[] = [];
  const said = (name: string, role: string, fallback: string) => (!name ? fallback : /^Your /.test(name) ? name : role ? `${name}, ${role}` : name);
  // a problem the founder has already been told about and left is said again, as one that has not gone away
  // and each lead adds what they remember of the last fortnight, as something that happened, not as advice
  const also = (x: string) => (x ? ' ' + x : '');
  if (sit.cases.arrive.defect) lines.push({ from: said(w.ops, w.opsRole, 'Support'), text: (w.again ? 'It has not gone away. ' : '') + t.symptom + also(w.opsSaid) });
  if (sit.teams.some((x) => x.id === 'core'))
    lines.push({
      from: said(w.tech, w.techRole, t.team),
      text: `The ${lower(t.team)} is free for the next fortnight.` + (sit.n.accountCount ? ` ${cap(w.account || 'your largest account')} wants ${t.account.ask} by Friday of week two.` : '') + also(w.techSaid),
    });
  const notes: string[] = [];
  // a lead who has stopped going out of their way: said plainly, as the rest of the game says it of a person
  const first = (name: string) => name.split(' ')[0];
  if (w.opsDoubts && w.ops && !/^Your /.test(w.ops)) notes.push(`${first(w.ops)} does what the job asks, and no more.`);
  if (w.techDoubts && w.tech && !/^Your /.test(w.tech)) notes.push(`${first(w.tech)} does what the job asks, and no more.`);
  // the founder's own state and the market's, as facts
  if (sit.n.tired) notes.push(`You are tired: ${sit.founderHalfDays === 3 ? 'three' : 'two'} half-days of your own time this fortnight, not four.`);
  if (w.climate === 'winter') notes.push(`${w.turned ? 'The market has turned. ' : ''}Money is tight: funds are slow to commit${sit.rival ? ', ' + sit.rival.n.replace(/^A /, 'a ') + ' has less to spend' : ''}, and customers are cutting back.`);
  if (w.climate === 'boom') notes.push(`${w.turned ? 'The market has turned. ' : ''}Money is easy: funds are quick to commit${sit.rival ? ', ' + sit.rival.n.replace(/^A /, 'a ') + ' has more to spend' : ''}, and customers are spending.`);
  if (sit.rival) notes.push(`${sit.rival.n} ${t.rival}.`);
  if (sit.meeting?.buyer) notes.push(`${cap(sit.meeting.who)} has an offer open and is coming to see the company next ${dayName(dayOf(sit.meeting.slot))}.`);
  else if (sit.meeting) notes.push(`${cap(sit.meeting.who)} will meet you next ${dayName(dayOf(sit.meeting.slot))}.` + (sit.meeting.promised ? ` Your last update promised the ${EVIDENCE(sit.meeting.promised, sit.w)} by then.` : ''));
  return { lines, notes };
}

/** One or two lines for a finished fortnight. Every number in it comes from `receipt`. */
export function receiptLine(f: Fortnight) {
  const r = receipt(f), t = trade(f.sit.w), parts: string[] = [];
  const m0 = f.sit.meeting, due = (long = false) => owedName(m0?.promised || m0?.wants || 'fix', f.sit.w, long);
  const count = r.metrics.account?.n;
  if (count) parts.push(t.account.live(count));
  parts.push(`We closed ${r.closed.n} ${t.cases} and received ${r.received.n}, leaving ${r.open.n} open.`);
  const m = f.sit.meeting;
  if (m && f.meet) {
    const day = dayName(dayOf(m.slot));
    if (f.meet.kept === false) parts.push(`At ${day}’s meeting ${m.who} asked for the missing ${due()}.`);
    else if (f.meet.kept) parts.push(`${cap(m.who)} saw the ${due(true)} at ${day}’s meeting.`);
    else if (f.meet.asked && m.buyer) parts.push(`On ${day}’s visit ${m.who} asked about the ${due(true)}, and there was nothing to show.`);
    else if (f.meet.asked) parts.push(`At ${day}’s meeting ${m.who} asked to see the ${due(true)} at the next review.`);
    else parts.push(`${cap(m.who)} met you on ${day}${f.meet.prepared ? ', and you came prepared' : ''}.`);
  }
  return parts.join(' ');
}

/** What carries forward, in words. */
export function carryLines(f: Fortnight) {
  const defs = actions(f), out: string[] = [], m = f.metrics, t = trade(f.sit.w), w = f.sit.w;
  const did = (a: string) => f.plan.some((i) => i.a === a && i.st === 'done');
  const due = owedName(f.sit.meeting?.promised || f.sit.meeting?.wants || 'fix', w);
  if (did('full-fix')) out.push(t.fix.done);
  if (did('narrow-fix')) out.push(t.narrow.done);
  // the founder's own time: what the weekend costs next, or that the rest has been had
  const next = outcome(f).tired || 0, was = f.sit.n.tired || 0;
  if (m.weekend) out.push(next > was ? 'You worked the weekend. You start the next fortnight with a half-day less.' : 'You worked the weekend. Your leads carried enough that it does not follow you.');
  else if (was && next < was) out.push(next ? 'You are less tired than you were.' : 'You are rested.');
  if (m.overtime) out.push('The support team worked late for a week, and it shows in their mood.');
  if (m.account) out.push(`Added ${m.account} ${t.account.unit}.`);
  if (m.trial) out.push(`${m.trial} ${t.trial} came for the offer: they count if they come back.`);
  if (f.spent) out.push(`Spent ₹${(f.spent / 100000).toFixed(f.spent % 100000 ? 1 : 0)} lakh.`);
  if (m.less) out.push(`${cap(t.less)} fell by ${-m.less}.`);
  if (f.sit.n.accountCount && !did('big-account')) out.push(`${cap(w.account || 'your largest account')} did not get ${t.account.ask}.`);
  for (const c of carry(f, defs)) {
    if (c.id === 'promise-open' && !did('narrow-fix')) out.push(`${cap(c.who!)} still lacks the promised ${due}.`);
    if (c.id === 'promise-late') out.push(`The ${due} came after the meeting.`);
    if (c.id === 'promise-settled') out.push(`${cap(c.who!)} is no longer owed the ${due}: the whole fix is done.`);
    if (c.id === 'not-started') out.push(`${WORDS[c.what!](w).n} did not ${c.why === 'gone' ? 'happen: the person it was handed to has left' : 'start: the money was not there'}.`);
  }
  // asked for at the meeting, and still not there at the end
  if (f.meet?.asked && owing(f) && !f.sit.meeting?.buyer) out.push(`${cap(f.sit.meeting!.who)} now expects the ${due} at the next review.`);
  const days = f.plan.filter((i) => i.st !== 'void').flatMap((i) => (defs.find((d) => d.id === i.a)?.book || []).filter((b) => b.team === 'core' && 'days' in b).map((b: any) => b.days as number));
  if (f.sit.teams.some((x) => x.id === 'core') && days.reduce((a, b) => a + b, 0) === 5) out.push(`The ${lower(t.team)} has one week free.`);
  if (m.toRival) out.push(`${m.toRival} ${t.trial} went to ${(f.sit.rival?.n || 'a rival').replace(/^A /, 'a ')}.`);
  if (f.sit.meeting?.promised === 'fix' && !did('full-fix') && did('narrow-fix')) out.push(`The ${short(t)} is still owed.`);
  return out;
}

/* ---------- the scenario, as the game sees it ---------- */
export const SCENARIO: Scenario = {
  id: ID,
  fits: (sector) => !!TRADES[sector],
  read,
  actions,
  outcome,
  built: (f) => f.evid.map((e) => e.id),
  causes: causesIn,
  words: { action: WORDS, team: TEAM, found: FOUND, evidence: EVIDENCE, cases: (w) => trade(w).cases, trouble: (w) => ({ who: trade(w).who, symptom: trade(w).symptom }), opening, receipt: receiptLine, carry: carryLines },
};
