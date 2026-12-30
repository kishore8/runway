/*
 * The first fortnight scenario: a UPI payments company whose merchants cannot reconcile the next morning's settlement
 * report, with a retail chain waiting to be connected, a rival paying cashback and a fund coming on Wednesday of
 * week two.
 *
 * What is here: which actions exist for a situation (`actions`), the situations the tests replay (`fixture`), how a
 * company's own figures become a situation (`read`), what a finished fortnight means in the game's own units
 * (`outcome`), and every word the screen shows (`WORDS`, `receiptLine`, `carryLines`).
 *
 * The sizes in `fixture` and `READ` are test fixtures from the design brief, not tuned balance: they make the three
 * plans come out at 20, 170 and 35 open complaints. Sizes are never shown beside an option.
 */
import { type ActionDef, type Facts as Company, type Fortnight, type Outcome, type Scenario, type Situation, DAYS, dayName, dayOf, receipt, carry } from './fortnight.ts';

export const ID = 'upi-settlement';

/** Which actions this company can be offered now. Built from facts only: an action that does not fit is left out. */
export function actions(f: Pick<Fortnight, 'sit' | 'known'>): ActionDef[] {
  const { sit } = f, n = sit.n, team = (id: string) => sit.teams.some((t) => t.id === id);
  const out: ActionDef[] = [];
  out.push({
    id: 'call-merchants',
    halfDays: 1,
    book: team('ops-lead') ? [{ team: 'ops-lead', withFounder: true }] : [],
    effects: [{ k: 'discover', fact: 'cutoff' }],
  });
  if (team('eng') && ((sit.cases.arrive.cutoff || 0) > 0 || sit.meeting?.promised === 'report'))
    out.push({
      id: 'rebuild-reports',
      halfDays: 2,
      book: [{ team: 'eng', days: DAYS }],
      takes: 7,
      effects: [{ k: 'prevent', cause: 'cutoff', n: n.rebuildStops || 0 }, { k: 'evidence', id: 'report' }],
    });
  if (n.cashbackCost > 0)
    out.push({
      id: 'cashback-pilot',
      halfDays: 1,
      cash: n.cashbackCost,
      takes: 'end',
      tag: 'campaign',
      effects: [{ k: 'cases', cause: 'cashback', n: n.cashbackCases || 0 }, { k: 'metric', key: 'trial', n: n.cashbackTrials || 0 }],
    });
  if (team('eng') && n.chainStores > 0)
    out.push({
      id: 'connect-chain',
      halfDays: 2,
      book: [{ team: 'eng', days: DAYS }],
      takes: 'end',
      effects: [{ k: 'cases', cause: 'chain', n: n.chainCases || 0 }, { k: 'metric', key: 'stores', n: n.chainStores }],
    });
  if (sit.meeting)
    out.push({
      id: 'prepare-review',
      // with nobody in finance, the founder puts the review together alone: twice the time
      halfDays: team('fin-lead') ? 1 : 2,
      book: team('fin-lead') ? [{ team: 'fin-lead', withFounder: true }] : [],
      latest: sit.meeting.slot - 1,
      effects: [{ k: 'prepare' }],
    });
  if (team('onboard'))
    out.push({
      id: 'reassign-support',
      halfDays: 1,
      book: [{ team: 'onboard', days: 5 }],
      takes: 5,
      effects: [{ k: 'close', n: n.reassignCloses || 0, days: 5 }, { k: 'metric', key: 'onboarding', n: -(n.reassignOnboard || 0) }],
    });
  // a narrower fix, offered only once the founder has heard about the closing time from the merchants who have it
  if (team('eng') && f.known.includes('cutoff'))
    out.push({
      id: 'cutoff-setting',
      halfDays: 1,
      needs: 'cutoff',
      book: [{ team: 'eng', days: 5 }],
      takes: 5,
      effects: [{ k: 'prevent', cause: 'cutoff', n: n.cutoffStops || 0 }, { k: 'evidence', id: 'pilot' }],
    });
  return out;
}

const SIZES = {
  rebuildStops: 40, cutoffStops: 25, reassignCloses: 40, reassignOnboard: 20,
  cashbackCases: 40, cashbackTrials: 160, cashbackCost: 300000, chainCases: 30, chainStores: 80,
};
const TEAMS = [
  { id: 'eng', n: 'Engineering team', lead: 'Kabir' },
  { id: 'ops-lead', n: 'Operations lead', lead: 'Ananya' },
  { id: 'fin-lead', n: 'Finance lead', lead: 'Meera' },
  { id: 'onboard', n: 'Onboarding staff' },
];
const NAMES = { ops: 'Ananya', cto: 'Kabir', fund: 'the fund', chain: 'the retail chain', rival: 'A rival', city: 'Hyderabad' };

/** The situations from the design brief, for the tests and for trying the scenario on any company. */
export function fixture(kind: 'strained' | 'healthy' | 'short' = 'strained'): Situation {
  const strained: Situation = {
    founderHalfDays: 4,
    cash: 2400000,
    burn: 600000,
    cases: { open: 120, arrive: { ordinary: 40, cutoff: 40 }, close: 100 },
    teams: TEAMS.map((t) => ({ ...t })),
    truths: ['cutoff'],
    known: [],
    meeting: { slot: 14, who: NAMES.fund, promised: 'report' },
    rival: { n: NAMES.rival, budget: 500000, weekCost: 300000, pull: 30 },
    n: { ...SIZES },
    w: { ...NAMES },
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
export type Facts = {
  payments: number;
  cash: number;
  burn: number;
  /** monthly costs: what a campaign is sized against, for this company and for its rival */
  costs?: number;
  /** operations health, 0 to 100 */
  health: number;
  support: number;
  engineers: number;
  sales: number;
  city: string;
  ops?: string;
  cto?: string;
  fin?: string;
  rival?: { n: string; strength: number };
  /** an investor already due within the fortnight: the slot of the meeting and who it is with */
  meeting?: { slot: number; who: string; promised?: boolean };
  /** a partner account large enough to ask for its own integration */
  chain?: { n: string; share: number };
  /** what earlier fortnights left: open complaints, and whether the report or the closing time was built */
  before?: { open?: number; report?: boolean; pilot?: boolean; known?: string[] };
};
/** Untuned. One merchant is taken as this many payments a month, and so on down. */
export const READ = {
  paymentsPerMerchant: 40,
  paymentsPerPayer: 4,
  arrivePerMerchant: 0.32,
  cutoffShare: 0.5,
  closePerSupport: 30,
  closeFloor: 40,
  merchantsLostPerOpenCase: 0.1,
  trialsKept: 0.35,
  trialsKeptWhenBehind: 0.15,
  behindAt: 0.5,
};
const round = Math.round;
export function read(x: Facts): Situation | null {
  if (x.payments < 400 || x.engineers < 1) return null;
  const merchants = Math.max(10, round(x.payments / READ.paymentsPerMerchant));
  const strain = Math.max(0, Math.min(1, (100 - x.health) / 100));
  const arrive = round(merchants * READ.arrivePerMerchant * (1 + strain));
  const defect = !x.before?.report;
  const cutoff = defect ? round(arrive * READ.cutoffShare * (x.before?.pilot ? 0.4 : 1)) : 0;
  const close = Math.max(READ.closeFloor, x.support * READ.closePerSupport);
  const open = x.before?.open ?? round(arrive * (0.5 + strain * 2));
  const teams = [{ id: 'eng', n: 'Engineering team', lead: x.cto }];
  if (x.ops) teams.push({ id: 'ops-lead', n: 'Operations lead', lead: x.ops });
  if (x.fin) teams.push({ id: 'fin-lead', n: 'Finance lead', lead: x.fin });
  if (x.sales >= 2) teams.push({ id: 'onboard', n: 'Onboarding staff', lead: undefined });
  const costs = x.costs ?? x.burn;
  // a chain that gets its integration grows by a share of what it already is, not by its whole size again
  const stores = x.chain ? Math.max(2, round(merchants * Math.min(0.6, x.chain.share) * 0.15)) : 0;
  return {
    founderHalfDays: 4,
    cash: x.cash,
    burn: x.burn,
    cases: { open, arrive: cutoff ? { ordinary: arrive - cutoff, cutoff } : { ordinary: arrive }, close },
    teams,
    truths: cutoff ? ['cutoff'] : [],
    known: x.before?.known || [],
    meeting: x.meeting && { slot: x.meeting.slot, who: x.meeting.who, ...(defect ? (x.meeting.promised ? { promised: 'report' } : { wants: 'report' }) : {}) },
    rival: x.rival && { n: x.rival.n, budget: round(costs * (0.5 + x.rival.strength)), weekCost: round(costs / 2), pull: Math.max(1, round(merchants * 0.1)) },
    n: {
      rebuildStops: cutoff,
      cutoffStops: round(cutoff * 0.625),
      reassignCloses: round(close * 0.4),
      // a week without two onboarding staff costs a small share of new merchants: it was a fifth of the whole company
      reassignOnboard: Math.max(1, round(merchants * 0.01)),
      cashbackCases: round(arrive * 0.5),
      cashbackTrials: round(merchants * 0.8),
      cashbackCost: Math.max(50000, round(costs / 2 / 10000) * 10000),
      chainCases: stores ? round(stores * 0.375) : 0,
      chainStores: stores,
    },
    w: { ops: x.ops || '', cto: x.cto || '', fund: x.meeting?.who || '', chain: x.chain?.n || '', rival: x.rival?.n || '', city: x.city },
  };
}

/* ---------- what a finished fortnight means for the company ---------- */
/** In the game's own units: payments a month gained and lost now, payers still on trial, and what the fund makes of it. */
export function outcome(f: Fortnight) {
  const m = f.metrics;
  const stores = m.stores || 0, notOnboarded = -(m.onboarding || 0), toRival = m.toRival || 0;
  const leaving = Math.floor(f.open * READ.merchantsLostPerOpenCase);
  const behind = f.open > f.sit.cases.open * READ.behindAt;
  const kept = Math.floor((m.trial || 0) * (behind ? READ.trialsKeptWhenBehind : READ.trialsKept));
  return {
    payments: (stores - notOnboarded - leaving) * READ.paymentsPerMerchant - toRival * READ.paymentsPerPayer,
    parts: { stores, notOnboarded, leaving, toRival },
    /** payers who came for the cashback: these count only if they pay again next month */
    trial: { n: m.trial || 0, kept, behind },
    /** how the fund's view of the company moves: a kept promise and a prepared review help, a missing one costs */
    fund: f.meet ? (f.meet.kept === false ? -8 : f.meet.kept ? 6 : 0) + (f.meet.prepared ? 3 : -2) : 0,
    open: f.open,
  };
}

/* ---------- words ---------- */
type Words = { n: string; s: string; t: string; pro: string[]; con: string[] };
/** For and Against say what is at stake, never how much (docs/hard-choices.md). */
export const WORDS: Record<string, (w: Record<string, string>) => Words> = {
  'call-merchants': () => ({ n: 'Call five merchants with open tickets', s: 'Calls', t: 'You hear the problem in their words.', pro: ['knowing what is wrong'], con: ['a half-day with nothing built'] }),
  'rebuild-reports': () => ({ n: 'Rebuild settlement reports', s: 'Reports', t: 'The whole report, for every merchant.', pro: ['complaints', 'the report you promised'], con: ['engineering, for both weeks'] }),
  'cashback-pilot': () => ({ n: 'Run a cashback pilot', s: 'Cashback', t: 'First-time payers get money back.', pro: ['new payers'], con: ['cash', 'support'] }),
  'connect-chain': (w) => ({ n: `Connect ${w.chain || 'the retail chain'}`, s: 'Chain', t: 'Their stores go live on Friday of week two.', pro: ['stores'], con: ['support', 'engineering, for both weeks'] }),
  'prepare-review': (w) => ({ n: 'Prepare the investor review', s: 'Review', t: `Put what you have in order for ${w.fund || 'the fund'}.`, pro: ['the meeting'], con: ['it adds nothing you have not built'] }),
  'reassign-support': () => ({ n: 'Reassign two onboarding staff to support', s: 'Support', t: 'For one week they answer tickets.', pro: ['support'], con: ['new merchants'] }),
  'cutoff-setting': () => ({ n: 'Set a custom closing time for the pilot stores', s: 'Closing time', t: 'Shops that close after midnight choose where their day ends.', pro: ['the pilot stores'], con: ['the full report stays unbuilt'] }),
};
export const TEAM_WORDS: Record<string, string> = { eng: 'Engineering team', 'ops-lead': 'Operations lead', 'fin-lead': 'Finance lead', onboard: 'Two onboarding staff' };
export const FOUND: Record<string, { from: string; text: string }> = {
  cutoff: { from: 'A merchant you called', text: 'Our night shift closes after midnight. Your report puts those receipts under the next day. Can I choose the closing time?' },
};
export const REFUSED: Record<string, string> = {
  over: 'The fortnight is over.', stale: 'The plan changed. Look again.', unknown: 'That is not on offer now.',
  duplicate: 'Already on the calendar.', past: 'That half-day has gone.', late: 'There are not enough days left for it.',
  locked: 'You do not know enough to ask for this yet.', time: 'You have no half-days left.', busy: 'You are already somewhere else that half-day.',
  short: 'The team would not finish inside the fortnight.', booked: 'That team is already booked then.',
  cash: 'There is not enough money in the bank for it.', started: 'It has already started.', hold: 'Read what you found first.',
};
const WHAT: Record<string, string> = { report: 'settlement report', pilot: 'pilot results' };

/** The opening: who is saying what on Monday morning. Built from the situation's own figures and names. */
export function opening(sit: Situation) {
  const lines: { from: string; text: string }[] = [];
  if (sit.cases.arrive.cutoff)
    lines.push({ from: !sit.w.ops ? 'Support' : /^Your /.test(sit.w.ops) ? sit.w.ops : sit.w.ops + ', operations lead', text: 'The payment went through. It is the next morning’s settlement report that shop owners cannot reconcile.' });
  const eng = sit.teams.find((t) => t.id === 'eng');
  if (eng)
    lines.push({ from: (sit.w.cto || 'Engineering') + (sit.w.cto ? ', CTO' : ''), text: 'I have one engineering team free for the next fortnight.' + (sit.n.chainStores ? ` ${sit.w.chain || 'The chain'} wants its integration by Friday of week two.` : '') });
  const notes: string[] = [];
  if (sit.rival) notes.push(`${sit.rival.n} has launched cashback for first-time payers.`);
  if (sit.meeting) notes.push(`${cap(sit.meeting.who)} will meet you next ${dayName(dayOf(sit.meeting.slot))}.` + (sit.meeting.promised ? ` Your last update promised a ${WHAT[sit.meeting.promised]} by then.` : ''));
  return { lines, notes };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One or two lines for a finished fortnight. Every number in it comes from `receipt`. */
export function receiptLine(f: Fortnight) {
  const r = receipt(f), parts: string[] = [];
  const stores = r.metrics.stores?.n;
  if (stores) parts.push(`${stores} stores went live.`);
  parts.push(`We closed ${r.closed.n} complaints and received ${r.received.n}, leaving ${r.open.n} open.`);
  const m = f.sit.meeting;
  if (m && f.meet) {
    const day = dayName(dayOf(m.slot));
    if (f.meet.kept === false) parts.push(`At ${day}’s meeting ${m.who} asked for the missing ${WHAT[m.promised!].replace('settlement ', '')}.`);
    else if (f.meet.kept) parts.push(`${cap(m.who)} saw the ${WHAT[m.promised!]} at ${day}’s meeting.`);
    else if (f.meet.asked) parts.push(`At ${day}’s meeting ${m.who} asked to see a ${WHAT[f.meet.asked]} at the next review.`);
    else parts.push(`${cap(m.who)} met you on ${day}${f.meet.prepared ? ', and you came prepared' : ''}.`);
  }
  return parts.join(' ');
}

/** What carries forward, in words. */
export function carryLines(f: Fortnight) {
  const defs = actions(f), out: string[] = [], m = f.metrics;
  const did = (a: string) => f.plan.some((i) => i.a === a && i.st === 'done');
  if (did('rebuild-reports')) out.push('Delivered the report.');
  if (did('cutoff-setting')) out.push('Pilot stores can reconcile.');
  if (m.stores) out.push(`Added ${m.stores} stores.`);
  if (m.trial) out.push(`${m.trial} payers are on trial: they count if they pay again.`);
  if (f.spent) out.push(`Spent ₹${(f.spent / 100000).toFixed(f.spent % 100000 ? 1 : 0)} lakh.`);
  if (m.onboarding) out.push(`Ordinary onboarding fell by ${-m.onboarding}.`);
  if (f.sit.n.chainStores && !did('connect-chain')) out.push('The chain deadline passed.');
  for (const c of carry(f, defs)) {
    if (c.id === 'promise-open' && !did('cutoff-setting')) out.push(`${cap(c.who!)} still lacks the promised ${WHAT[c.what!].replace('settlement ', '')}.`);
    if (c.id === 'promise-late') out.push(`The ${WHAT[c.what!].replace('settlement ', '')} came after the meeting.`);
    if (c.id === 'not-started') out.push(`${WORDS[c.what!](f.sit.w).n} did not start: the money was not there.`);
  }
  if (f.meet?.asked) out.push(`${cap(f.sit.meeting!.who)} now expects the ${WHAT[f.meet.asked].replace('settlement ', '')} at the next review.`);
  const eng = f.plan.filter((i) => i.st !== 'void').flatMap((i) => (defs.find((d) => d.id === i.a)?.book || []).filter((b) => b.team === 'eng' && 'days' in b).map((b: any) => b.days));
  const used = eng.reduce((a: number, b: number) => a + b, 0);
  if (f.sit.teams.some((t) => t.id === 'eng') && used === 5) out.push('One engineering week remains.');
  if (m.toRival) out.push(`${m.toRival} first-time payers went to ${f.sit.rival?.n.replace(/^A /, 'a ') || 'a rival'}.`);
  if (f.sit.meeting?.promised && !did('rebuild-reports') && did('cutoff-setting')) out.push('The full report is overdue.');
  return out;
}

/* ---------- the scenario, as the game sees it ---------- */
/** The game's own facts, in this scenario's terms. Sales reps onboard merchants; the first engineer speaks for the team. */
function facts(x: Company): Facts {
  return {
    payments: x.units, cash: x.cash, burn: x.burn, costs: x.costs, health: x.health,
    support: x.staff.sup || 0, engineers: x.staff.eng || 0, sales: x.staff.rep || 0,
    city: x.city, ops: x.people.ops, cto: x.people.tech, fin: x.people.fin,
    rival: x.rival,
    meeting: x.investor && { slot: 14, who: x.investor.n, promised: x.before?.owed?.what === 'report' },
    chain: x.account && { n: x.account.n, share: x.account.share },
    before: x.before && { open: x.before.open, report: x.before.built?.includes('report'), pilot: x.before.built?.includes('pilot'), known: x.before.known },
  };
}
export const SCENARIO: Scenario = {
  id: ID,
  fits: (sector) => sector === 'upi',
  read: (x) => read(facts(x)),
  actions,
  outcome(f): Outcome {
    const o = outcome(f), asked = f.sit.n.chainStores > 0;
    return { units: o.payments, trial: { n: o.trial.n, kept: o.trial.kept * READ.paymentsPerPayer }, fund: o.fund, account: asked ? f.plan.some((i) => i.a === 'connect-chain' && i.st === 'done') : null, open: o.open };
  },
  built: (f) => f.evid.map((e) => e.id),
  words: { action: WORDS, team: TEAM_WORDS, found: FOUND, evidence: WHAT, cases: 'complaints', opening, receipt: receiptLine, carry: carryLines },
};
