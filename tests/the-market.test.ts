import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
import * as Mk from '../lib/engine/the-market.ts';
import * as E from '../lib/engine/core.ts';
import { CODE_LASTS, deskDoor } from '../lib/game/desk-door.ts';
import { play } from './sim.ts';

const desk: any = await import('../lib/game/market-desk.ts');
const lib: any = await import('../lib/game/the-market.ts');
const T = E.SECTORS.map((s: any) => s.id);

/* ---- who may open the desk ---- */
const now0 = 1_800_000_000_000, ok = { emails: 'desk@example.com', now: now0, plays: false, aal: 'aal2', codeAt: now0 - 1000, user: { id: 'u', email: 'Desk@Example.com', confirmed: true, factors: ['f1'] } };
test('the desk opens only when everything holds', () => {
  assert.equal(deskDoor(ok).step, 'open');
  assert.equal(deskDoor({ ...ok, emails: '' }).step, 'closed');
  assert.equal(deskDoor({ ...ok, emails: undefined }).step, 'closed');
  assert.equal(deskDoor({ ...ok, user: null }).step, 'signin');
  assert.equal(deskDoor({ ...ok, user: { ...ok.user, email: 'player@example.com' } }).step, 'refused');
  assert.equal(deskDoor({ ...ok, user: { ...ok.user, confirmed: false } }).step, 'refused');
  assert.equal(deskDoor({ ...ok, plays: true }).step, 'refused', 'an account that plays is refused');
  assert.equal(deskDoor({ ...ok, plays: undefined }).step, 'refused', 'not knowing whether it plays keeps the door shut');
  assert.equal(deskDoor({ ...ok, user: { ...ok.user, factors: [] } }).step, 'setup');
  assert.equal(deskDoor({ ...ok, aal: 'aal1' }).step, 'code');
  assert.equal(deskDoor({ ...ok, codeAt: 0 }).step, 'code');
  assert.equal(deskDoor({ ...ok, codeAt: now0 - CODE_LASTS - 1 }).step, 'code', 'an old code is asked for again');
});

/* ---- what may be sent ---- */
const idea = (t: string) => Mk.IDEAS.find((i) => i.title === t)!;
const draft = idea('The money stops'), by = { id: 'u', email: 'desk@example.com' };
const counts = (n: number) => { db.rpcs.market_reach = () => [{ sector: 'qcom', companies: n, at_risk: 2 }, { sector: draft.up[0], companies: 7, at_risk: 3 }, { sector: 'nope', companies: 4, at_risk: 4 }]; };
beforeEach(() => { db.reset(); lib.forgetMarket(); });
test('every idea can be sent as it is, and a one-sided or oversized one cannot', () => {
  for (const i of Mk.IDEAS) assert.deepEqual(Mk.marketProblems(i, T), [], i.title);
  assert.ok(Mk.marketProblems({ ...draft, up: [] }, T).length);
  assert.ok(Mk.marketProblems({ ...draft, up: draft.down }, T).length);
  assert.ok(Mk.marketProblems({ ...draft, pct: 60 }, T).length);
  assert.ok(Mk.marketProblems({ ...Mk.IDEAS[0], turf: 'attack' }, T).length);
});
test('the preview counts the losing side, its risk, and nobody by name', async () => {
  counts(40);
  const r = await desk.check(draft);
  assert.deepEqual(r, { wrong: [], reach: { all: 51, up: 7, down: 40, other: 4, risk: 2, ahead: 0, owing: 0 } });
});
test('an event that would be about a handful of companies is refused', async () => {
  counts(1);
  const r = await desk.send(draft, by);
  assert.match(r.wrong[0], /never about one player/); assert.equal(db.rows('market_events').length, 0);
});
test('sending writes the log first, waits ten minutes, and one runs at a time', async () => {
  counts(40);
  const t = Date.now(), r = await desk.send(draft, by, t);
  assert.ok(r.id); const [e] = db.rows('market_events');
  assert.equal(Date.parse(e.starts_at) - t, desk.HOLD_MS);
  assert.equal(db.rows('market_log')[0].what, 'sent'); assert.equal(db.rows('market_log')[0].who, by.email);
  assert.match((await desk.send(idea('The price war to end price wars'), by, t)).wrong.join(' '), /still running/);
});
test('nothing is sent when the log cannot be written', async () => {
  counts(40); db.fail = (q) => (q.table === 'market_log' ? 'no' : null);
  await assert.rejects(() => desk.send(draft, by)); assert.equal(db.rows('market_events').length, 0);
});

/* ---- inside a company ---- */
/* a company that earns more than it spends: only those can be far ahead */
let grown: any = null;
play(9001, 'diligent', 'upi', 'Bengaluru', 2026, 'in', undefined, { maxMi: 72, onStep: (s: any) => { if (!grown && s.phase === 'hq' && s.mi >= 32 && !s.pending && s.fin.months.slice(-3).every((m: any) => m.net > 0)) grown = structuredClone(s); } });
const co = () => { const s = structuredClone(grown); s.hold = 1; delete s.turf; delete s.fronts; s.pendingEv = null; s.endQ = []; return s; };
const ev = (o: any = {}) => ({ id: 'e1', ...draft, turf: null, ...o });
const news = (s: any, live: any[], gone: string[] = []) => (E as any).marketNews(s, { live, gone }, s.ts + 5).state;
const month = (s: any, log?: any[]) => {
  for (let k = 0; k < 14 && s.pending; k++) { const p = s.pending, r = (E as any).act(s, p.k === 'event' ? { type: 'ev', i: 0 } : p.k === 'qtr' ? { type: 'guide', i: 0 } : p.k === 'scene' && p.choices ? { type: 'scene', i: 0 } : { type: 'dismiss' }, s.ts + 500); s = r.state; if (r.error) { s = structuredClone(s); s.pending = null; } }
  const r = (E as any).act(s, { type: 'endMonth' }, s.ts + 1000); log?.push(...r.events); return r.state;
};
const answer = (s: any, i: number) => { const r = (E as any).act(s, { type: 'ev', i }, s.ts + 500); assert.ok(!r.error, r.error); return r.state; };

test('it warns first, the answer is remembered, it lands a month or two later, and it ends', () => {
  const s0 = co(), s = news(s0, [ev()]);
  assert.equal(s.pending?.k, 'event'); assert.equal(s.pending.e.c.length, 3);
  assert.equal(s.users, s0.users); assert.equal(s.mktEv.at, s0.mi + draft.warn);
  let a = answer(s, 0); assert.equal(a.mktEv.prep, 'half'); assert.ok(a.cash < s.cash);
  const seen: any[] = [];
  for (let i = 0; i < 14 && a.mktEv; i++) a = month(a, seen);
  const mk = seen.filter((e) => e.t === 'mkt');
  assert.deepEqual(mk.map((e) => e.on), ['hit', 'done']); assert.equal(mk[0].side, 'down'); assert.ok(mk[0].v0 > 0);
  assert.equal(a.mktDone.length, 1);
  assert.equal(news(a, [ev()]).mktEv, null, 'the same one never comes twice');
});
test('getting ready is worth something, and costs something', () => {
  for (const side of ['down'] as const) { const l = (prep: any) => Mk.landing({ side, pct: 20, months: 4, prep }); assert.ok(l('half').costs < l('turn').costs && l('turn').costs < l('ride').costs); assert.ok(Math.abs(l('turn').users) < Math.abs(l('half').users)); }
  for (const s of ['up', 'down'] as const) for (const c of Mk.warning(ev(), s, { co: 'A', users: 'users', costs: 1e6, rival: 'R', money: String })!.c) assert.ok(c.con?.length || JSON.stringify(c.fx || {}).includes('-'), c.l);
});
test('no event takes more than the cap, whatever was typed', () => {
  const l = Mk.landing({ side: 'down', pct: 500, months: 4, prep: 'ride' });
  assert.ok(l.costs <= Mk.CAP.costs && -l.users <= Mk.CAP.users && -l.px <= Mk.CAP.px);
});
test('taken back before it lands, it does not happen; taken back after, it runs on', () => {
  const s = answer(news(co(), [ev()]), 1), off = news(s, [], ['e1']);
  assert.equal(off.mktEv, null); assert.equal(off.users, s.users); assert.match(off.inbox.map((m: any) => m.title).join(), /did not happen/);
  let a = s; for (let i = 0; i < 6 && !a.mktEv?.on; i++) a = month(a);
  assert.ok(a.mktEv.on); assert.ok(news(a, [], ['e1']).mktEv);
});
test('a trade it does not touch only hears about it, and a young company hears nothing', () => {
  const s = co(), other = news(s, [ev({ up: ['coffee'], down: ['shoes'] })]);
  assert.ok(!other.mktEv); assert.ok(!other.pending); assert.equal(other.users, s.users);
  const y = co(); y.mi = 5; assert.ok(!news(y, [ev()]).mktEv);
});
test('a boss event can bring every rival at once', () => {
  const s = co(); Object.assign(s.b.find((b: any) => b.t === 'hq'), { lvl: 7, up: 0 });
  let a = month(s); assert.ok(a.turf); a.pending = null; a.pendingEv = null; a.endQ = []; a.turf.at = a.mi + 9; a.turf.peace = a.mi + 9;
  a = answer(news(a, [ev({ turf: 'attack', warn: 1 })]), 0); a = month(a);
  assert.ok(a.mktEv.on); assert.ok(a.turf.at <= a.mi + 1); assert.equal(a.turf.peace, undefined);
});

/* ---- from the news ---- */
const { fitIdeas } = await import('../lib/engine/news-ideas.ts');
const story = { headline: 'RBI raises the repo rate', source_url: 'https://example.com/rbi', kind: 'twist', title: 'Loans get dearer', body: 'The repo rate goes up by a quarter point from Friday.', up: ['insure', 'coffee'], down: ['prop', 'ev'], pct: 7, months: 3, loans: 1, why: 'Homes and scooters are bought on loans.' };
test('the news comes back as events that can be sent as they are', () => {
  const [i] = fitIdeas({ ideas: [story] }, T); const { headline, why, ...d } = i;
  assert.deepEqual(Mk.marketProblems(d, T), []); assert.equal(i.loans, 1); assert.equal(i.source, story.source_url);
});
test('a strange answer makes a tame draft or none', () => {
  assert.deepEqual(fitIdeas(null, T), []); assert.deepEqual(fitIdeas({ ideas: 'x' }, T), []); assert.deepEqual(fitIdeas({ ideas: [null, 4, {}] }, T), []);
  assert.equal(fitIdeas({ ideas: [{ ...story, source_url: 'javascript:alert(1)' }] }, T).length, 0, 'no story to check, no event');
  assert.equal(fitIdeas({ ideas: [{ ...story, down: ['everyone'] }] }, T).length, 0);
  const [w] = fitIdeas({ ideas: [{ ...story, pct: 900, months: 99, loans: 40, up: ['prop', 'coffee'], title: '<b>' + 'Dear '.repeat(40) }] }, T);
  assert.equal(w.pct, 10); assert.equal(w.months, 3); assert.equal(w.loans, Mk.LOANS); assert.deepEqual(w.up, ['coffee']); assert.ok(w.title.length <= 70 && !w.title.includes('<'));
});
test('when rates move, a company with a loan pays more, and one without does not notice', () => {
  const s = co(); s.loans = [{ k: 'debt', emi: 100000, share: 0, left: 5000000 }];
  let a = news(s, [ev({ up: ['coffee'], down: ['shoes'], loans: 2, warn: 1 })]); assert.ok(a.mktEv); assert.match(a.inbox[0].text + a.inbox.at(-1).text, /loan payments/);
  a = month(a); assert.equal(a.loans[0].emi, Math.round(100000 * (1 + 2 * Mk.POINT)));
  const free = co(); free.loans = []; assert.ok(!news(free, [ev({ up: ['coffee'], down: ['shoes'], loans: 2 })]).mktEv);
});

/* ---- too far ahead ---- */
const Ahead = await import('../lib/engine/ahead.ts');
test('one rule says who is far ahead', () => {
  const b = { net: 10, costs: 100, cash: 1800, held: 0, crowns: 0 };
  assert.equal(Ahead.levelOf(b), 1); assert.equal(Ahead.levelOf({ ...b, cash: 1799 }), 0); assert.equal(Ahead.levelOf({ ...b, net: -1 }), 0);
  assert.equal(Ahead.levelOf({ ...b, held: 6 }), 2); assert.equal(Ahead.levelOf({ ...b, crowns: 1 }), 3);
});
test('an event for the strongest leaves everybody else in the trade alone', () => {
  const e = { up: ['coffee'], down: ['upi'], aim: 'top' as const };
  assert.equal(Mk.sideOf(e, 'upi', 1), 'down'); assert.equal(Mk.sideOf(e, 'upi', 0), 'none'); assert.equal(Mk.sideOf({ ...e, aim: 'all' }, 'upi', 0), 'down');
});
test('every hard card has a price on every answer, gets harder further ahead, and never takes more than its cap', () => {
  for (const id of Ahead.DECK) {
    const at = (level: number) => Ahead.hardCard(id, { co: 'A', rival: 'R', person: 'P', users: 'users', money: String, bill: 1e9, cash: 1e8, level, fight: true });
    const cost = (c: any) => JSON.stringify([c.fx, c.shock?.pct > 0 ? -1 : 0, c.turf, c.lose?.fx]).includes('-');
    assert.equal(at(1).c.length, 3);
    for (const c of at(3).c) { assert.ok(cost(c), `${id}: ${c.l}`); for (const o of [c, c.win, c.lose]) if (o?.fx?.cash) assert.ok(-o.fx.cash <= 1e8 * Ahead.CAP + 1e4, `${id}: ${c.l}`); }
    assert.notEqual(JSON.stringify(Ahead.hardCard(id, { co: 'A', rival: 'R', person: 'P', users: 'users', money: String, bill: 1e6, cash: 1e9, level: 1, fight: true })), JSON.stringify(Ahead.hardCard(id, { co: 'A', rival: 'R', person: 'P', users: 'users', money: String, bill: 1e6, cash: 1e9, level: 3, fight: true })));
  }
  const seen: any[] = []; for (let k = 0; k < 40; k++) { const n = Ahead.nextCard(seen, false, (k * 0.37) % 1); assert.notEqual(n, 'alliance'); assert.notEqual(n, seen.at(-1)); seen.push(n); }
});
test('it takes half a year of being ahead, one comes, and then it waits; a company that is not ahead meets none', () => {
  const turn = (n: number, cash: number) => { const s = co(); s.cash = cash; s.fin.months.at(-1).net = 1; s.ahead = { n, at: 0, seen: [] }; const r = month(s); return { r, hard: [r.pending?.e, ...(r.endQ || [])].filter((e: any) => e?.ahead) }; };
  /* the first month end settles the cash that was put in. After it the balance is left alone, because the books count any
     change they did not see as a loss. A month with a real one-off bill can still end in a loss, so it may take a few */
  let r = turn(Ahead.AFTER, 5e10).r, hard: any[] = []; const size = r.users;
  for (let k = 0; k < 8 && !hard.length; k++) {
    const s = quietly(r); s.ahead = { n: Ahead.AFTER, at: 0, seen: [] }; for (const x in s.staff) s.staff[x] = 0; if (s.lev) s.lev.budget = 0; s.users = size; /* in profit, whatever the bot did with it, and not shrinking while another card has the month */ if (s.turf) { s.turf.at = s.mi + 9; delete s.turf.due; }
    r = month(s); hard = [r.pending?.e, ...(r.endQ || [])].filter((e: any) => e?.ahead);
  }
  assert.equal(hard.length, 1, JSON.stringify(r.ahead)); assert.equal(r.ahead.at, r.mi);
  const again = month(quietly(r)); assert.equal([again.pending?.e, ...(again.endQ || [])].filter((e: any) => e?.ahead).length, 0);
  assert.equal(turn(Ahead.AFTER, 1e6).hard.length, 0); assert.equal(turn(0, 5e10).hard.length, 0);
});
function quietly(s: any) { s = structuredClone(s); s.pending = null; s.pendingEv = null; s.endQ = []; return s; }
/* the server counts the founders in the city on every refresh, before it brings the event (lib/game/store.ts). Both were once kept in S.mkt, so no event ever arrived */
test('an event reaches a company through a real refresh, and the next refresh does not wipe it', () => {
  const crowd = (s: any) => (E as any).setContext(s, { mkt: { same: 3, city: 40 }, pl: { runs: 1, best: null, streak: 2 }, fr: null }, s.ts).state;
  let s = crowd(co()); assert.equal(s.mkt.same, 3); s = news(s, [ev()]); assert.equal(s.mktEv?.title, ev().title); assert.equal(s.pending?.e?.market, 1, 'the warning is on screen');
  s = answer(s, 0); for (let i = 0; i < 6 && !s.mktEv?.on; i++) s = month(crowd(s));
  assert.ok(s.mktEv?.on, 'it landed'); E.bindView(s); assert.equal((E as any).marketView().title, ev().title, 'and the strip shows it'); assert.equal(crowd(s).mktEv.until, s.mktEv.until); assert.equal(crowd(s).mkt.city, 40);
});

/* ---- trying an event on the owner's own accounts ---- */
test('a test reaches the accounts in MARKET_TESTERS and nobody else, at once, and never blocks a real event', async () => {
  const t = Date.now(), old = process.env.MARKET_TESTERS, campus = { phase: 'hq', clim: {}, mi: 3, mktSeen: [] } as any; let asked: any = null;
  db.rpcs.market_testers = (a: any) => { asked = a.p_emails; return [{ id: 'mine', email: 'me@example.com' }]; }; counts(40);
  try {
    process.env.MARKET_TESTERS = ''; assert.match((await desk.sendTest(draft, by, t)).wrong[0], /MARKET_TESTERS/); assert.equal(db.rows('market_events').length, 0);
    process.env.MARKET_TESTERS = 'Me@Example.com, nonsense'; const r = await desk.sendTest(draft, by, t); assert.deepEqual(asked, ['me@example.com']); assert.equal(r.to, 1);
    const [e] = db.rows('market_events'); assert.deepEqual(e.testers, ['mine']); assert.equal(Date.parse(e.starts_at), t); assert.equal(db.rows('market_log')[0].detail.test, 1);
    assert.equal((await lib.marketFor('mine', campus, t + 5)).live[0].test, 1); assert.equal(await lib.marketFor('somebody', campus, t + 5), null, 'a player never sees it'); assert.equal(await lib.marketNow('somebody', t + 5), null);
    assert.deepEqual((await desk.check(draft, t + 5)).wrong, [], 'a real event can still go out');
    await desk.sendTest(draft, by, t + 10); assert.equal(db.rows('market_events').filter((x: any) => !x.cancelled_at).length, 1, 'a new test takes the old one back');
  } finally { process.env.MARKET_TESTERS = old; }
});
test('a test may come in the first year, a real event may not', () => {
  const y = co(); y.mi = 5; assert.ok(!news(y, [ev()]).mktEv); assert.ok(news(y, [ev({ test: 1 })]).mktEv);
});
test('an error that is not about the missing column never turns a test into an event for everybody', async () => {
  const asked: string[] = [], r = await lib.rowsOf(async (f: string) => { asked.push(f); return { data: null, error: { message: 'timeout' } }; }); assert.equal(asked.length, 1); assert.deepEqual(r.data, []);
  const q = await lib.rowsOf(async (f: string) => (/testers/.test(f) ? { data: null, error: { message: 'column market_events.testers does not exist' } } : { data: [{ id: 'a' }], error: null })); assert.equal(q.data.length, 1);
});
