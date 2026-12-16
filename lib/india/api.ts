/*
 * Runway (India): the only functions the app and the server call.
 *   newGame(setup)        a fresh company
 *   play(state, action)   one player action, or { t: 'endWeek' }; returns a new state, never changes the one passed in
 *   view(state)           everything the screens show, computed from the state
 */
import { SECTORS, SECTOR_IDS, type SectorId } from './data/sectors.ts';
import { ORIGINS, ORIGIN_IDS, CITIES, type OriginId } from './data/origins.ts';
import { BUILDINGS } from './data/buildings.ts';
import { ROLES, ROLE_IDS } from './data/roles.ts';
import { FILINGS, FILING_IDS, MONTHLY } from './data/filings.ts';
import { type GameState, type GameEvent, STATE_VERSION, WEEK_HOURS, dateOf, dateLabel, monthLabel, emptyMonth, active } from './state.ts';
import { act, type Action, HOURS } from './systems/actions.ts';
import { endWeek } from './systems/week.ts';
import * as eco from './systems/economy.ts';
import { moneyView } from './systems/money.ts';
import { LAND, landStep, plots } from './data/land.ts';
import { brainTick, brainView, openChest } from './systems/director.ts';
import { deliverOne } from './systems/week.ts';
import { settle, startTask, collect, builders, vaultCap } from './systems/clock.ts';

/** Where the founder works from on day one: it is the first building in the town. */
export const BASES = ['home', 'cafe', 'cowork', 'house'] as const;
export type Base = (typeof BASES)[number];
export type Setup = { name: string; company: string; sector: SectorId; city: string; origin: OriginId; seed: number; now?: number; base?: Base };
export type Result = { state: GameState; events: GameEvent[]; error?: string };

export function newGame(o: Setup): GameState {
  const sector = SECTOR_IDS.includes(o.sector) ? o.sector : 'saas';
  const origin = ORIGIN_IDS.includes(o.origin) ? o.origin : 'quit';
  const d = new Date(o.now ?? Date.now());
  const s: GameState = {
    v: STATE_VERSION, seed: o.seed >>> 0, rng: o.seed >>> 0,
    founder: { name: (o.name || 'Founder').slice(0, 24), origin, energy: ORIGINS[origin].energy, longWeeks: 0 },
    company: { name: (o.company || 'My company').slice(0, 28), sector, city: (CITIES as readonly string[]).includes(o.city) ? o.city : 'Bengaluru' },
    start: { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() },
    week: 0, hours: WEEK_HOURS, cash: ORIGINS[origin].cash, own: 100,
    customers: 0, product: 8, brand: 2, launched: false, price: 1, marketing: 0,
    team: [], campus: [{ id: 'b0', type: 'home', level: 1, readyWeek: 0 }], chain: {}, filings: {},
    monthlyDone: false, lateMonths: 0, inbox: [], sent: {}, due: {}, lost: 0, trust: {}, decisions: [], mods: [], later: [], tags: {},
    month: emptyMonth(''), books: [], unpaid: 0, ids: 1, log: [], raised: [], grants: {},
  };
  s.month.label = monthLabel(dateOf(s, 0));
  // the first building: where you work from. Its deposit is paid now; its rent each month like any building.
  const base: Base = o.base && (BASES as readonly string[]).includes(o.base) ? o.base : 'home';
  s.campus = [{ id: 'b0', type: base, level: 1, readyWeek: 0 }];
  const first = BUILDINGS[base].levels[0].cost;
  if (first) { s.cash -= first; s.month.items.push({ label: `${BUILDINGS[base].name}: deposit`, amount: -first }); }
  s.inbox.push({
    id: 'm0', key: 'welcome', from: 'You', title: 'Day one', week: 0, expiresWeek: 3,
    text: `${ORIGINS[origin].story} You have ${money(s.cash)} and an idea: ${SECTORS[sector].pitch.toLowerCase()}. First, decide how you register the company.`,
    choices: [
      { label: 'Ask a CA to register it', hours: 1, cash: FILINGS.inc.fee + FILINGS.inc.caFee, effect: {}, result: 'A CA files the incorporation. About two weeks.' },
      { label: 'Do the forms yourself', hours: FILINGS.inc.hours, cash: FILINGS.inc.fee, effect: {}, result: 'A long day on the MCA portal. Filed; about two weeks.' },
    ],
  });
  return s;
}

const money = (v: number) => (v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} crore` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} lakh` : `₹${Math.round(v).toLocaleString('en-IN')}`);

export type Play = Action | { t: 'endWeek' } | { t: 'tick' } | { t: 'collect' } | { t: 'chest' };
let INSTANT = false;
/** For tests and bots: timed work finishes at once and takings are collected automatically. */
export function setInstant(on: boolean) { INSTANT = on; }

export function play(state: GameState, a: Play, now: number = Date.now()): Result {
  const s: GameState = structuredClone(state);
  s.raised ??= []; s.grants ??= {}; // saves from before funding existed
  const events: GameEvent[] = [];
  if (s.ended) return { state, events, error: 'This company has ended. Start a new one.' };
  if (!a || typeof a !== 'object') return { state, events, error: 'Unknown action.' };
  const done = (did: string | null): Result => { if (!INSTANT) brainTick(s, events, now, did, deliverOne); return { state: s, events }; };
  settle(s, events, now);
  if (a.t === 'tick') return done(null);
  if (a.t === 'collect') { const e = collect(s, events); return e ? { state, events, error: e } : done('collect'); }
  if (a.t === 'chest') { const e = openChest(s, events, now); return e ? { state, events, error: e } : done('chest'); }
  if (a.t === 'endWeek') { endWeek(s, events); if (INSTANT) collect(s, []); return done('endWeek'); }
  // the day-one message files the incorporation
  if (a.t === 'reply' && a.id === 'm0') {
    const err = act(s, { t: 'file', id: 'inc', via: a.choice === 0 ? 'ca' : 'self' }, events);
    if (err) return { state, events, error: err };
    const m = s.inbox.find((x) => x.id === 'm0'); if (m) m.answered = { choice: a.choice, result: m.choices[a.choice]?.result || '', late: false };
    return done('reply');
  }
  const err = INSTANT ? act(s, a as Action, events) : startTask(s, a as Action, events, now);
  if (err) return { state, events, error: err };
  return done(a.t);
}

/** Everything the screens show. Computed, never stored. */
export function view(s: GameState, now: number = Date.now()) {
  const sec = eco.sectorOf(s);
  const date = dateOf(s);
  const last = s.books[s.books.length - 1];
  const d = eco.demand(s);
  return {
    date: dateLabel(date), month: s.month.label, week: s.week,
    hours: s.hours, weekHours: eco.weekHours(s), energy: Math.round(s.founder.energy),
    tasks: (s.tasks ?? []).map((t) => ({ id: t.id, kind: t.kind, label: t.label, start: t.start, until: t.until })),
    brain: brainView(structuredClone(s), now),
    land: s.land ?? 8, plots: plots(s.land ?? 8), nextLand: LAND[landStep(s.land ?? 8) + 1] ?? null,
    builders: builders(s), vault: Math.round(s.vault ?? 0), vaultCap: Math.round(vaultCap(s)),
    cash: Math.round(s.cash), own: s.own,
    customers: Math.round(s.customers), unit: sec.unit,
    product: Math.floor(s.product), brand: Math.floor(s.brand),
    launched: s.launched, blockers: eco.launchBlockers(s),
    capacity: eco.capacity(s), support: eco.supportCap(s),
    margin: eco.margin(s), cac: d.cac, newPerWeek: d.total, churnWeek: eco.churnWeek(s),
    revenueMonth: Math.round(s.customers * sec.arpu * s.price),
    fixedMonthly: eco.fixedMonthly(s), runway: eco.runway(s),
    price: s.price, listPrice: sec.arpu, marketing: s.marketing,
    desks: eco.desks(s), headcount: eco.headcount(s), payroll: eco.payroll(s), rent: eco.rent(s),
    team: s.team.map((p) => ({ ...p, roleName: ROLES[p.role].name, joined: p.joinsWeek <= s.week, joinsIn: Math.max(0, p.joinsWeek - s.week) })),
    roles: ROLE_IDS.map((r) => ROLES[r]),
    campus: s.campus.map((b) => ({ ...b, name: BUILDINGS[b.type].name, building: b.readyWeek > s.week, readyIn: Math.max(0, b.readyWeek - s.week), built: eco.builtLevel(s, b) })),
    buildable: Object.values(BUILDINGS).filter((b) => b.id !== 'home' && b.id !== 'cafe' && (!b.sectors || b.sectors.includes(s.company.sector))).map((b) => {
      const cur = b.many ? undefined : s.campus.find((x) => x.type === b.id);
      const next = cur ? cur.level + 1 : 1;
      return { id: b.id, name: b.name, what: b.what, next, max: next > b.levels.length, busy: !!cur && cur.readyWeek > s.week, level: b.levels[Math.min(next, b.levels.length) - 1] };
    }),
    chain: eco.links(s).map((x) => ({
      id: x.stage.id, name: x.stage.name, what: x.stage.what, live: x.live, readyIn: x.link ? Math.max(0, x.link.readyWeek - s.week) : null,
      chosen: x.opt?.id ?? null, deal: x.link?.deal ?? 0, extra: x.link?.extra ?? 0,
      canNegotiate: !!x.link && !x.opt?.building && (x.opt?.cut || 0) > 0 && s.week - (x.link?.triedWeek ?? -99) >= 8 && (x.link?.deal ?? 0) < 0.3,
      options: x.stage.options.map((o) => ({ ...o, capacityNow: eco.stageCapacity(s, o) })),
    })),
    filings: FILING_IDS.map((id) => {
      const f = FILINGS[id], st = s.filings[id];
      const due = eco.filingsDue(s).find((x) => x.id === id);
      return { ...f, status: st ? (st.status === 'done' && st.doneWeek <= s.week ? 'done' : 'filed') : due ? 'due' : 'optional', readyIn: st ? Math.max(0, st.doneWeek - s.week) : null, why: due?.why ?? null };
    }).filter((f) => f.status !== 'optional' || ['dpiit', 'trademark'].includes(f.id) || SECTORS[s.company.sector].needs.includes(f.id)),
    returns: { apply: eco.returnsApply(s), done: s.monthlyDone, covered: eco.returnsCovered(s), hours: eco.monthlyHours(s), caFee: MONTHLY.caRetainer, lateMonths: s.lateMonths },
    inbox: s.inbox,
    books: s.books, monthSoFar: s.month,
    log: s.log.slice(-40),
    hoursFor: HOURS,
    ended: s.ended ?? null,
    team_active: active(s).length,
    money: moneyView({ ...s, raised: s.raised ?? [], grants: s.grants ?? {} }),
  };
}

export { SECTORS, SECTOR_IDS, ORIGINS, ORIGIN_IDS, CITIES, ROLES, BUILDINGS, FILINGS };
export type { GameState, GameEvent, Action };
