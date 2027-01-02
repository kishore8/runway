// Bot playthroughs: plays many full games through the real engine and reports where runs end,
// how long milestones take, and any run that stops making progress (a soft-lock).
// Run: node --experimental-strip-types tests/sim.ts [games]
import { chainFor, truth } from '../lib/engine/chain.ts';
import * as E from '../lib/engine/core.ts';
import { PLOTS, type Plot } from '../lib/engine/mind/plot.ts';
import { MOVES, PLAYS, type Move, type Play } from '../lib/engine/turf.ts';
import { trimForClient } from '../lib/game/history.ts';

type Style = 'diligent' | 'lazy' | 'risky';
const N = Number(process.argv[2] || 60);
const SECT = E.SECTORS.map((s: any) => s.id);
const CITIES6 = E.CITIES.slice(0, 6);

/** How well a play answers the move on the screen, for a founder who has learned the table: the cards no longer say it. */
const answers = (id: string, now: { n: string }) => { const mv = (Object.keys(MOVES) as Move[]).find((k) => MOVES[k].n === now.n)!, d = PLAYS[id as Play]; return id === 'hold' ? -1 : d.beats.includes(mv) ? 2 : d.weak.includes(mv) ? 0 : 1; };
function rnd(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* Options for the session checker: play through the browser's path (instant guesses for quick
   actions), save and reload the state like the database does, leave and come back, and report
   anything wrong instead of carrying on silently. */
export type Visitor = {
  name: string; company: string;
  decide: (labels: string[], facts: {cash: number; morale: number; users: number; month: number; phase: string}) => number;
  record: (action: any, result: any) => void;
};
export type PlayOpts = { /** every call that changes the game, in order, so the game can be replayed (lib/engine/replay.ts) */ tape?: (step: any) => void; visitor?: Visitor; /** plays the founder's fortnight whenever one is on the calendar (tests/fortnight-ways.ts) */ fortnight?: FortnightBot; /** a held company: the campus month ends when the bot ends it (SIM_HOLD=1 does the same for a whole sim run) */ hold?: boolean; /** run hiring and upgrades on standing orders (months of cash to keep) instead of by hand; new buildings are still placed by the bot */ orders?: number; /** play the first workplace (0-2) and first order before the co-founder decision, as every new player does */ site?: number; /** which of the three parts of the city (0-2); one by the seed without it */ area?: number; /** hire the first employee (candidate 0 or 1) as soon as the interview opens */ hire?: number; client?: boolean; gaps?: boolean; report?: (kind: string, msg: string) => void; origin?: string; onStep?: (s: any) => void; maxMi?: number; botSeed?: number; /** answers every card and message instead of the built-in careful founder (tests/players.ts); return -1 to leave it to them */ from?: any; pick?: Picker };
export type Picker = (choices: any[], allowed: number[], state: any, message?: any) => number;
/** How a bot plays the founder's fortnight: it is shown what the screen shows (E.fortnightInfo()) and taps like a player. Without one, bots leave it alone. */
export type FortnightBot = (info: any, tap: (a: { do: string; a?: string; s?: number; by?: 1 }) => string | undefined, state: any) => void;
const QOK = new Set(['collect', 'collectAll', 'build', 'upgrade', 'hire', 'fire', 'levers', 'dismiss', 'file', 'land', 'builder', 'speed']);
const sigOf = (st: any) => JSON.stringify([st.cash, (st.b || []).map((b: any) => [b.t, b.i, b.lvl, !!b.up]), (st.pend || []).map((p: any) => p.r), st.lev, st.staff, st.regs, st.loc]);

/* a smart founder reads the chances the game shows: takes a risk only when it is likely to work, otherwise the safe choice */
let CASH = 0;
let PICK: Picker | undefined, NOW: any = null;
/**
 * Whether the company is in good shape where this gamble is decided, from figures a founder can see on the company's
 * own pages: morale for a gamble on people, runway for one on money, product quality, name and support cover for the
 * market, nothing overdue for a legal one. It never asks the engine how the gamble would go.
 */
function FUNDAMENTALS(c: any): boolean {
  const X = E as any, s = NOW || {};
  let d = 'general';
  try { d = X._test.choiceDomain(c); } catch { /* an option with no subject */ }
  const safe = <T,>(f: () => T, or: T): T => { try { return f(); } catch { return or; } };
  const runway = safe(() => E.runwayM(), 0), quality = safe(() => X.mQual(), 1), support = safe(() => X.supCov(), 1), due = safe(() => E.dueList().length, 0);
  if (d === 'people') return (s.morale ?? 50) >= 60;
  if (d === 'money') return runway >= 9;
  if (d === 'product') return quality >= 1;
  if (d === 'market') return (s.hype ?? 0) >= 50 && support >= 0.6;
  if (d === 'legal') return due === 0;
  return (s.morale ?? 50) >= 55 && runway >= 6;
}
function smartPick(cs: any[], allowed: number[]): number {
  if (PICK) { const al = allowed.filter((j) => cs[j] && !cs[j].shut && !cs[j].sell && !cs[j].pe); if (al.length) { const i = PICK(cs, al, NOW); if (i >= 0) return i; } }
  const X = E as any; let best = -1, bs = -9;
  /* two people asking for the year (big-thing.ts): a careful founder gives it to the one whose work rests on what the company is better at, when there is money for it. BIG=0 never does. */
  if (cs.some((c) => c?.x?.startsWith?.('big:go:'))) { const no = cs.findIndex((c) => c?.x?.startsWith?.('big:none')); if (process.env.BIG === '0') return no; let rw = 0; try { rw = E.runwayM(); } catch { /* no costs yet */ } return rw >= 9 ? X._big.better(cs) : no; }
  for (const j of allowed) { const c = cs[j]; if (!c || c.shut || c.sell || c.pe || c.loan) continue; /* the card shows no chance and no label for one (docs/hard-choices.md), so the bot does what a founder must: it reads the part of the company the gamble rests on, and calls it likely or a long shot from that */ const o = c.odds ? { p: FUNDAMENTALS(c) ? .7 : .32 } : null; let sc = o ? (o.p >= 0.6 ? 1 + o.p : o.p - 0.5) : 1.5; /* a careful founder also reads the price: a sure thing that costs more than 8% of the bank balance loses to a free safe choice */ if (process.env.BOT_COST !== '0' && !o && c.fx && c.fx.cash < 0 && -c.fx.cash > Math.max(0, CASH) * 0.08) sc = 1.2; if (sc > bs) { bs = sc; best = j; } }
  return best;
}
export function play(seed: number, style: Style, sector: string, city: string, year: number, country = 'in', sink?: (v: any) => void, opts: PlayOpts = {}) {
  const J = rnd((opts.botSeed ?? seed * 7 + 1) ^ 0x5bd1e995); // timing jitter, kept apart from the bot's choices
  const R = rnd(opts.botSeed ?? seed * 7 + 1); // the bot's own random picks (its choices), separate from the game's luck when botSeed is given
  let now = 1_800_000_000_000;
  const visitor = opts.visitor;
  const decide = (labels: string[], st: any) => {
    const i = visitor!.decide(labels, {cash: Math.round(st.cash), morale: Math.round(st.morale), users: Math.round(st.users), month: st.mi || 0, phase: st.phase});
    if (!Number.isInteger(i) || i < 0 || i >= labels.length) throw Error('Invalid visitor choice');
    return i;
  };
  PICK = visitor ? (cs, allowed, st) => allowed.length ? allowed[decide(allowed.map(i => String(cs[i].l ?? cs[i].t ?? '')), st)] : -1 : opts.pick;
  const HOLD = opts.hold ?? process.env.SIM_HOLD === '1';
  const born = { name: opts.visitor?.name ?? 'Bot', co: opts.visitor?.company ?? 'BotCo', city, sector, year, seed, now, country, origin: opts.origin, hold: HOLD };
  opts.tape?.({ k: 'new', args: born });
  let { state } = E.newGame(born as any);
  if (opts.from) { state = structuredClone(opts.from); now = (state.ts || now) + 500; E.bindView(state); }
  if (opts.site != null) {
    // the opening a new player sees: pick a workplace, open the doors, serve the first buyer
    for (const a of [{ type: 'dismiss' }, { type: 'area', i: opts.area ?? seed % 3 }, { type: 'workplace', i: opts.site }, { type: 'doors' }]) { const r = E.act(state, a, now); visitor?.record(a, r); if (!r.error) state = r.state; }
    E.bindView(state);
    const order: any = (E as any).firstOrderInfo();
    if (order) { const a = { type: 'firstOrder', i: visitor ? 0 : seed % 2, t: String(order.price) }; const r = E.act(state, a, now); visitor?.record(a, r); if (!r.error) state = r.state; }
  }
  const log: string[] = [];
  let long = false;
  let errors = 0, steps = 0, lastSig = '', same = 0, stuckAt = '', readyLooks = 0;
  const ms: Record<string, number> = {};
  const report = opts.report || (() => {});
  const reviewed: Record<string, number> = {};
  const act = (a: any) => {
    if (visitor && ['levers', 'collectAll', 'hire', 'upgrade', 'build', 'cityMenu'].includes(a.type)) {
      if (reviewed[a.type] === state.mi) return;
      reviewed[a.type] = state.mi;
    }
    if (state.phase === 'over') return; // a player cannot tap anything after the ending (several bot actions can follow one that ended the game)
    now += 1500;
    if (a.type === 'dismiss' && !a.t && state.pending) a = { ...a, t: String(state.pending.k).slice(0, 10) };
    if (opts.client && QOK.has(a.type)) {
      // what the browser does: guess first, and only send if the guess changed something
      let p: any = null;
      try { p = (E as any).predictAct(trimForClient((E as any).publicState(state)), a, now); /* what the browser holds: histories cut to their tail */ } catch (e: any) { report('guess crashed', `${a.type}: ${e.message}`); }
      const srv = E.act(state, a, now);
      // compare against the game with its clock caught up: a message that closes itself on time is gone either way
      const caught = E.advance(state, now, 'live').state;
      const serverChanged = sigOf(srv.state) !== sigOf(caught) || (a.type === 'dismiss' && (srv.state.pending?.k !== caught.pending?.k));
      if (p && !p.error && !p.changed && serverChanged && a.type !== 'collectAll' && a.type !== 'collect') report('click dropped', `${a.type} on ${state.phase} ${state.pending ? 'with ' + state.pending.k : ''}: the browser would not send it, but the server would change the game`);
      if (p && !p.error && p.changed) {
        const g = p.state, v = srv.state;
        // the action's own result must match: buildings, hires waiting, prices and budget, the team
        // (cash and story events can differ because the server also runs random events; its answer replaces the guess)
        const shape = (x: any) => JSON.stringify([(x.b || []).map((b: any) => [b.t, b.i, b.lvl, !!b.up]).sort(), (x.pend || []).map((p: any) => p.r).sort(), x.lev, x.staff, x.regs && Object.keys(x.regs).sort()]);
        // people leaving (inbox, months closing) is server-only randomness: the server's answer replaces the guess
        const peopleMoved = JSON.stringify((g.ppl || []).map((p: any) => p.id)) !== JSON.stringify((v.ppl || []).map((p: any) => p.id));
        const inboxMoved = JSON.stringify((g.inbox || []).map((m: any) => [m.id, !!m.res])) !== JSON.stringify((v.inbox || []).map((m: any) => [m.id, !!m.res]));
        if (shape(g) !== shape(v) && !(v.phase !== state.phase) && !peopleMoved && !inboxMoved) report('guess differs', `${a.type}: the guess and the server disagree on ${['buildings', 'hires', 'pricing', 'team', 'filings'].filter((_, k) => JSON.parse(shape(g))[k] + '' !== JSON.parse(shape(v))[k] + '').join(', ')}`);
        if (a.type === 'dismiss' && g.pending && JSON.stringify(g.pending) === JSON.stringify(state.pending) && JSON.stringify(v.pending) !== JSON.stringify(state.pending)) report('guess differs', `closing ${state.pending.k} left it open in the guess, but the server closed it`);
      }
    }
    if (a.type === 'expand') ms.expansionAttempts = (ms.expansionAttempts || 0) + 1;
    if (a.type === 'hire') ms.hireAttempts = (ms.hireAttempts || 0) + 1;
    opts.tape?.({ k: 'act', a: structuredClone(a), now, pick: !!PICK });
    const r = (E as any).act(state, a, now, !!PICK);
    if (r.error && !['cash', 'keep', 'not now', 'locked'].includes(r.error)) { errors++; if (log.length < 8) log.push(`${a.type}: ${r.error}`); }
    visitor?.record(a, r);
    state = r.state; steps++;
    if (opts.client) state = JSON.parse(JSON.stringify(state)); // saved to and loaded from the database
    if (sink) { sink(state.pending); sink(r.events); sink(state.log && state.log.slice(-6)); }
    return r;
  };
  const fileDue = (all: boolean) => {
    E.bindView(state);
    const list = all ? E.REGS.filter((r: any) => E.rel(r) && !E.done(r.id) && !E.pend(r.id) && (r.req || []).every((x: string) => E.done(x))) : E.dueList().filter((r: any) => !E.pend(r.id) && (r.req || []).every((x: string) => E.done(x)));
    for (const r of list.slice(0, 2)) { if (state.cash > E.regCost(r) + 50000) { act({ type: 'file', id: r.id, ...(r.id === 'incorp' ? { v: 'pvt' } : {}) }); if (state.pending?.k === 'quiz') act({ type: 'ans', i: Math.floor(R() * 3) }); if (state.pending) act({ type: 'dismiss' }); } }
  };
  for (let guard = 0; guard < 6000 && state.phase !== 'over'; guard++) {
    if (opts.gaps && guard > 0 && guard % 180 === 0) {
      // the player closes the tab and comes back hours later
      now += 6 * 3600_000;
      state = E.advance(state, now).state;
      if ((E as any).grantDaily) state = (E as any).grantDaily(state, 1 + (guard / 180) % 7, now).state;
      if (opts.client) state = JSON.parse(JSON.stringify(state));
    }
    if ((state.mi || 0) > (opts.maxMi ?? 150)) { long = true; break; } // twelve years in: enough for any check, and keeps test runs bounded
    E.bindView(state);
    if (opts.onStep) opts.onStep(state);
    NOW = state;
    const p = state.pending;
    if (state.phase === 'garage' && !ms.garage) ms.garage = state.month;
    if (state.phase === 'hq' && !ms.campus) ms.campus = state.month;
    if (opts.orders && state.phase === 'hq' && !(state.orders && state.orders.hire)) { act({ type: 'orders', id: 'hire', p: opts.orders }); act({ type: 'orders', id: 'build', p: opts.orders }); }
    if (state.listed && !ms.ipo) ms.ipo = state.mi;
    const sig = `${state.phase}|${state.month}|${state.mi}|${p?.k}|${state.card}|${Math.round(state.clock || 0)}|${state.goal}`;
    if (sig === lastSig) { if (++same > 25) { stuckAt = sig + ' pending=' + JSON.stringify(p || null).slice(0, 160); break; } } else { same = 0; lastSig = sig; }
    if (p) {
      if (visitor && p.k === 'pitch') {
        act({type: 'pa', i: decide(p.qs[p.step].a.map((x: any) => String(x[0])), state)});
        continue;
      }
      if (visitor && p.k === 'event' && p.e.c.length) {
        act({type: 'ev', i: decide(p.e.c.map((x: any) => String(x.l || '')), state)});
        continue;
      }
      if (p.k === 'scene') { if (p.choices) { const ok = p.choices.map((c: any, i: number) => (c.shut ? -1 : i)).filter((i: number) => i >= 0); const own = PICK ? PICK(p.choices, ok, state) : -1; act({ type: 'scene', i: own >= 0 ? own : ok[Math.floor(R() * ok.length)] }); } else act({ type: 'dismiss' }); continue; }
      if (p.k === 'quiz') { act({ type: 'ans', i: Math.floor(R() * 3) }); continue; }
      if (p.k === 'event' && p.e.c.some((x: any) => x.fight)) { /* the investors' deadline: buy them out if you can; otherwise a careful founder takes the sale, a risky one fights the board */ const cs = p.e.c, bo = cs.findIndex((x: any) => x.buyout), se = cs.findIndex((x: any) => x.sell), fi = cs.findIndex((x: any) => x.fight); const li = cs.findIndex((x: any) => x.sme); /* a careful founder who qualifies lists and keeps the company; a risky one still fights */ act({ type: 'ev', i: bo >= 0 ? bo : style === 'risky' ? fi : style === 'diligent' ? (li >= 0 ? li : se) : Math.floor(J() * cs.length) }); continue; }
      if (p.k === 'event' && p.e.c.some((x: any) => x.sme)) { /* the bankers' call, or the year's warning: a careful founder lists once growth has stalled, a risky one holds out for the main board, a lazy one shrugs */ const cs = p.e.c, li = cs.findIndex((x: any) => x.sme), other = cs.findIndex((x: any) => !x.sme), ms = state.fin?.months || [], stalled = ms.length > 3 && ms[ms.length - 1].rev < ms[ms.length - 4].rev * 1.06; act({ type: 'ev', i: style === 'diligent' ? (stalled ? li : other) : style === 'risky' ? other : Math.floor(R() * cs.length) }); continue; }
      if (p.k === 'event' && p.e.c.some((x: any) => x.leader)) { /* leading the market: a careful founder takes the sure win, a risky one chases a listing, a lazy one shrugs */ const li = p.e.c.findIndex((x: any) => x.leader); act({ type: 'ev', i: style === 'diligent' ? li : style === 'risky' ? p.e.c.length - 1 : Math.floor(R() * p.e.c.length) }); continue; }
      if (p.k === 'event') { const c = p.e.c; const sell = c.findIndex((x: any) => x.sell || x.pe); /* nobody picks 'close the company' at random: only a lazy founder gives up that way, and only sometimes */const open = c.map((x: any, j: number) => (x.shut && !(style === 'lazy' && R() < 0.3) ? -1 : j)).filter((j: number) => j >= 0); /* a careful founder whose company has stopped growing takes a fair strategic offer (one that pays them) */const fair = c.findIndex((x: any) => x.sell && !x.pe); const smart = style === 'diligent' && process.env.SMART !== '0' ? smartPick(c, open) : -1; const i = smart >= 0 && sell < 0 ? smart : sell >= 0 ? (style === 'risky' && R() < 0.3 ? sell : style === 'diligent' && fair >= 0 && (state.mi || 0) >= 60 && (() => { const ms = state.fin?.months || []; return ms.length > 3 && ms[ms.length - 1].rev < ms[ms.length - 4].rev * 1.06; })() ? fair : c.length - 1) : open.length ? open[Math.floor(R() * open.length)] : Math.floor(R() * c.length); act({ type: 'ev', i }); continue; }
      if (p.k === 'pitch') { /* a careful founder answers straight, or promises once the meeting is safe; a risky one makes the bold claim; a lazy one taps the first answer */ const as = p.qs[p.step].a, at = (k: string) => as.findIndex((x: any) => x[2] === k), i = style === 'diligent' ? (p.conf >= 45 && state.morale >= 60 && at('promise') >= 0 ? at('promise') : at('plan')) : style === 'risky' ? at('bold') : 0; act({ type: 'pa', i: i >= 0 ? i : 0 }); continue; }
      if (p.k === 'deck') { act({ type: 'deck', i: 0 }); continue; }
      if (p.k === 'term' && style === 'diligent' && process.env.SMART !== '0' && p.g?.ipo && (E as any).ipoBook && (E as any).ipoBook(p.conf).cov < 1.15) { act({ type: 'walk' }); continue; }
      if (p.k === 'term') { act({ type: 'term', p: p.g.ipo ? 10 : style === 'risky' ? 30 : 20 }); continue; }
      if (p.k === 'turf') { /* the fight for the city: a careful founder has learned what stops what, a risky one stakes everything, a lazy one taps the first */ const v = (E as any).turfView().battle; if (v.over) { act({ type: 'turf', id: 'done' }); continue; } if (!v.st) { act({ type: 'turf', id: style === 'risky' && v.stances.some((x: any) => x.id === 'all') ? 'all' : 'line' }); continue; } const open = v.hand.filter((x: any) => x.ok), h = style === 'diligent' ? open.sort((a: any, b: any) => answers(b.id, v.now) - answers(a.id, v.now) || a.cost - b.cost)[0] : open[0]; act({ type: 'turf', id: h.id, i: v.no }); continue; }
      if (p.k === 'become') { act({ type: 'become', id: style === 'risky' ? 'wide' : style === 'lazy' ? 'rails' : 'deep' }); continue; }
      if (p.k === 'turfvote') { const v = (E as any).turfView().vote; act({ type: 'turf', id: style === 'risky' ? 'face' : v.ok && style === 'diligent' ? 'plan' : 'share' }); continue; }
      if (p.k === 'qtr') { act({ type: 'guide', i: style === 'risky' ? 2 : style === 'lazy' ? 1 : /* a careful founder promises what last quarter's growth can bear */ p.g > 0.16 ? 2 : p.g > 0.08 ? 1 : 0 }); continue; }
      act({ type: 'dismiss' });
      if (state.pending && state.pending.k === p.k) { stuckAt = 'cannot dismiss ' + p.k; break; }
      continue;
    }
    if (state.phase === 'garage') {
      if (state.out) {
        if (opts.hire != null && !state.firstHireId && (E as any).firstHireInfo()) { act({ type: 'firstHire', i: opts.hire, on: seed % 2 === 0, t: String(state.mi) }); if (state.firstHireId) ms.hired = state.mi; }
        if (visitor) { act({ type: 'next' }); continue; }
        const race = (E as any).raceView?.(); let id: string | undefined;
        if (race) { const ok = race.hand.filter((h: any) => h.ok), paid = ok.filter((h: any) => h.id !== 'hold'); id = style === 'lazy' ? ok[Math.floor(R() * ok.length)].id : style === 'diligent' && state.morale < 45 ? 'hold' : (paid.sort((a: any, b: any) => answers(b.id, race.now) - answers(a.id, race.now) || a.cost - b.cost)[0] || ok[0]).id; }
        act({ type: 'next', ...(id ? { id } : {}) }); continue;
      }
      if (state.card === 'ai_wait') { opts.tape?.({ k: 'ai', now }); state = E.applyAiCard(state, null, 'card', now).state; continue; }
      fileDue(style === 'diligent');
      const card = E.cardById(state.card);
      if (!card) { stuckAt = 'no card ' + state.card; break; }
      const open = card.c.map((c: any, i: number) => ({ c, i })).filter(({ c }: any) => !c.need || E.done(c.need));
      if (!open.length) { stuckAt = 'all choices locked on ' + card.id; break; }
      CASH = state.cash;
      const sp = visitor ? decide(open.map((x: any) => String(x.c.l || '')), state) : style === 'diligent' && process.env.SMART !== '0' ? smartPick(open.map((o: any) => o.c), open.map((_: any, j: number) => j)) : -1;
      const pick = sp >= 0 ? open[sp] : style === 'risky' ? open.find(({ c }: any) => c.odds) || open[0] : open[Math.floor(R() * open.length)];
      act({ type: 'choose', i: pick.i });
      continue;
    }
    if (state.phase === 'hq') {
      // a held month waits at its end: the bot gets one more look at the company with the month waiting, then closes it,
      // as a player would (some of its moves below try again every pass and would otherwise keep it from ever closing)
      if (state.hold) { const h: any = (E as any).holdInfo(); if (h && h.ready) { if (readyLooks++ >= 1) { readyLooks = 0; act({ type: 'endMonth' }); steps++; continue; } } else readyLooks = 0; }
      fileDue(true);
      act({ type: 'collectAll' });
      if (opts.fortnight) {
        // the fortnight page, as the player has it: what is on offer, and taps that carry the plan the bot was looking at
        const info: any = (E as any).fortnightInfo();
        if (info && (info.cur || info.follow)) opts.fortnight(info, (a) => { const sig = () => JSON.stringify([state.fn?.cur?.rev, state.fn?.cur?.st, !!state.fn?.follow]), before = sig(); act({ type: 'fortnight', ...a, ...(state.fn?.cur ? { rev: state.fn.cur.rev } : {}) }); E.bindView(state); return sig() === before ? 'refused' : undefined; }, state);
      }
      // ---- how each style runs the company ----
      const X = E as any, m = E.mrr(), L = state.lev || { price: 1, disc: 0, budget: 0, mix: [40, 30, 30] };
      const rw = E.runwayM(), cost = E.payroll() + X._test.opsCost();
      // the nearest free plot to the HQ (the whole home campus, not only the first rows)
      const plot = () => { const X2 = E as any; let best: number | undefined, bd = 1e9; for (let k = 0; k < E.PLOT; k++) if (E.plotOpen(k) && !state.b.some((b: any) => b.i === k)) { const d = X2.ringOf(k); if (d < bd) { bd = d; best = k; } } return best; };
      // a full plot: buy the cheapest ring of land next door (when the money is there)
      if (style !== 'lazy' && plot() == null) { const X2 = E as any, ps = (X2.parcels(state.city) as string[]).filter((p) => !X2.landOwned(state.city).includes(p)).sort((a, b) => X2.landCost(state.city, a) - X2.landCost(state.city, b)); if (ps[0] && state.cash > X2.landCost(state.city, ps[0]) * 3) { act({ type: 'land', k: 0, id: ps[0] }); E.bindView(state); } }
      const tryBuild = (t: string, mult: number) => { if (E.count(t, state.city) < E.maxN(t, state.city) && state.cash > E.cost(t, 1) * mult && E.busy() < state.builders) { const i = plot(); if (i != null) { act({ type: 'build', t, i }); E.bindView(state); } } };
      // a careful founder whose IPO waits only on a record of profit stops expanding, hiring and upgrading until the books turn
      const gNow = E.GOALS[state.goal] as any, opNet = (x: any) => (x.net || 0) - (x.oneoff || 0), last12 = (state.fin?.months || []).slice(-12);
      const rev12 = last12.reduce((a: number, x: any) => a + (x.rev || 0), 0), net12 = last12.reduce((a: number, x: any) => a + opNet(x), 0);
      const profitable = last12.length >= 12 && last12.filter((x: any) => opNet(x) > 0).length >= 9 && last12.slice(-3).every((x: any) => opNet(x) > 0) && net12 >= rev12 * 0.12;
      const holdIPO = style === 'diligent' && !!gNow?.ipo && !state.listed && m >= (X.goalAt ? X.goalAt(gNow) : gNow.at) && !profitable;
      if (style === 'diligent') {
        // price for the business: price-sensitive markets slightly under normal, trusted brands over it when the product is good
        const el = ({ marketplace: 1.8, food: 1.5, fintech: 1.4, hardware: 1.3 } as any)[X.ARCH()] || 1;
        const q = X.mQual(), want = el >= 1.3 ? 0.95 : q >= 1.05 ? 1.15 : 1.0;
        // marketing only while a customer is worth at least 3x what it costs to win them, and cash allows
        const ec = X.econ(), roi = ec.ltvcac || 0;
        const budget = rw < 6 || roi < 1.5 ? Math.round(L.budget * 0.5 / 1000) * 1000 : roi > 3 && rw > 10 ? Math.round(Math.min(m * 0.15, Math.max(L.budget * 1.25, m * 0.05, 100000)) / 1000) * 1000 : L.budget;
        if (Math.abs(L.price - want) > 0.01 || L.disc || budget !== L.budget) { act({ type: 'levers', price: want, disc: 0, budget, mix: L.mix }); E.bindView(state); }
        // capacity only when it's needed, product quality and support first
        // a careful founder watches the team too: a break room, then wellness, when morale sags
        if (state.morale < 50) { tryBuild('cafe', 2); tryBuild('gym', 2); }
        if (state.users > E.cap() * 0.8) { tryBuild('farm', 2); tryBuild('wh', 2); }
        if (X.mQual() < 1) tryBuild('lab', 3);
        if (!holdIPO) { tryBuild('sales', 3); tryBuild('shield', 4); }
        const hq = state.b.find((b: any) => b.t === 'hq' && b.i < E.PLOT);
        if (!holdIPO && hq && !hq.up && E.busy() < state.builders && E.heads() + 2 >= E.seats() && state.cash > E.cost('hq', hq.lvl + 1) * 3 && hq.lvl < 6) act({ type: 'upgrade', i: hq.i });
        // a careful founder also reads the next round's checklist: when the only thing missing is a bigger HQ, build it
        else if (gNow?.hq && E.hqL() < gNow.hq && (m >= (X.goalAt ? X.goalAt(gNow) : gNow.at) || state.users >= E.cap() * 0.95) && hq && !hq.up && E.busy() < state.builders && state.cash > E.cost('hq', hq.lvl + 1) * 1.5) act({ type: 'upgrade', i: hq.i }); // full and the next round needs a bigger HQ: build it
        E.bindView(state);
        const full = state.users > E.cap() * 0.85;
        const up = state.b.filter((b: any) => !b.up && b.lvl && b.t !== 'hq' && (b.t !== 'farm' || full) && b.lvl < E.maxL(b.t, E.cityOf(b.i))).sort((a: any, b: any) => (full ? (a.t === 'farm' ? -10 : 0) - (b.t === 'farm' ? -10 : 0) : 0) + a.lvl - b.lvl)[0];
        if (!opts.orders && (!holdIPO || (full && up && up.t === 'farm')) && up && E.busy() < state.builders && rw > 12 && state.cash > E.cost(up.t, up.lvl + 1) * 4 && up.lvl < E.maxL(up.t, E.cityOf(up.i))) act({ type: 'upgrade', i: up.i });
        E.bindView(state);
        // a careful founder reads the inbox: answers operations problems with the first (real) fix and other messages sensibly
        for (const msg of (state.inbox || []).filter((x: any) => x.c && !x.res).slice(0, 3)) {
          /* a careful founder reads the signs and protects what they point to (SIM_READ=0: guesses instead) */
          if (PICK) { const i = PICK(msg.c, msg.c.map((_: any, j: number) => j), state, msg); if (i >= 0) { act({ type: 'msg', id: msg.id, i }); E.bindView(state); continue; } }
          if (msg.plot) { const fit = (k: string) => (PLOTS[k as Plot]?.signs || []).filter((x) => msg.text.includes(x.replace('{r}', state.rival?.n || ''))).length, g = msg.c.map((c: any) => fit(c.mind.k)), i = process.env.SIM_READ === '0' ? Math.floor(R() * (msg.c.length - 1)) : g.indexOf(Math.max(...g)); act({ type: 'msg', id: msg.id, i }); E.bindView(state); continue; } act({ type: 'msg', id: msg.id, i: Math.max(0, msg.c.findIndex((x: any) => x.cure && -x.fx.cash < state.cash * 0.05), msg.c.findIndex((x: any) => x.rule)) }); E.bindView(state); }
        // and hires what the company says it needs, starting with an ops lead once operations wobble
        const nd = (X.needs() || []).find((x: any) => x.k === 'r');
        const opsWeak = X.opsInfo && X.opsInfo() && X.opsInfo().health < 65 && !E.st?.('ops') && !(state.staff || {}).ops;
        const need = state.morale < 35 && !(state.staff || {}).hr ? 'hr' : opsWeak ? 'ops' : nd ? nd.t : X.mQual() < 1 ? 'eng' : X.supCov() < 0.7 ? 'sup' : ['rep', 'mkt', 'eng'][Math.floor(R() * 3)];
        /* on standing orders the company's named needs are filled for the founder; growth hires are still the founder's call */
        if (!(opts.orders && (nd || opsWeak)) && !holdIPO && E.heads() + state.pend.length < E.seats() && rw > 8 && state.cash > cost * 5) act({ type: 'hire', r: need });
        E.bindView(state);
      } else if (style === 'risky') {
        // growth at any cost: deep discounts, big marketing, build and hire everything
        if (L.disc < 20 || L.budget < m * 0.3) { act({ type: 'levers', price: 0.9, disc: 20, budget: Math.round(Math.max(m * 0.3, 200000) / 1000) * 1000, mix: L.mix }); E.bindView(state); }
        for (const t of ['farm', 'sales', 'mkt', 'farm', 'lab', 'cafe', 'shield']) tryBuild(t, 1.3);
        const up = state.b.filter((b: any) => !b.up && b.lvl).sort((a: any, b: any) => a.lvl - b.lvl)[0];
        if (up && E.busy() < state.builders && state.cash > E.cost(up.t, up.lvl + 1) * 1.5 && up.lvl < E.maxL(up.t, E.cityOf(up.i))) act({ type: 'upgrade', i: up.i });
        E.bindView(state);
        if (E.heads() + state.pend.length < E.seats() && state.cash > cost * 2) act({ type: 'hire', r: ['eng', 'rep', 'mkt', 'sup', 'law', 'cfo'][Math.floor(R() * 6)] });
        E.bindView(state);
      } else {
        // lazy: never looks at price or marketing; builds and hires whenever there's cash
        for (const t of ['shield', 'sales', 'mkt', 'farm', 'lab', 'cafe']) tryBuild(t, 2);
        const hq = state.b.find((b: any) => b.t === 'hq' && b.i < E.PLOT);
        if (hq && !hq.up && state.cash > E.cost('hq', hq.lvl + 1) * 1.5 && hq.lvl < 6) act({ type: 'upgrade', i: hq.i });
        E.bindView(state);
        const up = state.b.filter((b: any) => !b.up && b.lvl && b.t !== 'hq').sort((a: any, b: any) => a.lvl - b.lvl)[0];
        if (up && E.busy() < state.builders && state.cash > E.cost(up.t, up.lvl + 1) * 3 && up.lvl < E.maxL(up.t, E.cityOf(up.i))) act({ type: 'upgrade', i: up.i });
        E.bindView(state);
        if (E.heads() + state.pend.length < E.seats() && state.cash > E.payroll() * 6 + 500000) act({ type: 'hire', r: ['eng', 'rep', 'mkt', 'sup', 'law', 'cfo'][Math.floor(R() * 6)] });
        E.bindView(state);
      }
      // with FOLLOW_ADVICE=1, careful founders also take the team's top suggestion once a month
      if (style === 'diligent' && process.env.FOLLOW_ADVICE === '1' && (E as any).adviceInfo && (state.mi || 0) !== (state._advMi ?? -1)) { const ad = (E as any).adviceInfo(); state._advMi = state.mi || 0; const a = ad && ad[0]; if (a && a.act && !(holdIPO && ['build', 'hire', 'launch'].includes(a.act.type))) { act(a.act); E.bindView(state); } }
      // the business chain: careful founders ask around and sign the best all-round partner (with a backup if it is shaky);
      // risky ones sign whoever promises the most growth; lazy ones leave it on ad hoc deals
      if (style !== 'lazy' && process.env.CH_POLICY !== 'none' && (E as any).chainInfo && (state.mi || 0) !== (ms.chMi ?? -1)) {
        ms.chMi = state.mi || 0;
        const ci: any = (E as any).chainInfo(state), L = ci && chainFor(state.sector, ((E as any).SECTORS.find((x: any) => x.id === state.sector) || {}).base);
        const st = ci && L && ci.stages.find((x: any) => x.signed == null);
        if (st) {
          const def = L.find((x: any) => x.id === st.id), T = [0, 1, 2].map((i) => truth(def, i, (E as any).supplierKey(state)));
          const pol = process.env.CH_POLICY || '';
          const score = (t: any) => (pol === 'r' ? t.r : pol === 'g' ? t.g : pol === 'm' ? t.m : style === 'diligent' ? t.m * 4 + t.g * 1.5 + (t.r - .8) * 1.5 - t.setup * .05 : t.g);
          const i = [0, 1, 2].sort((x, y) => score(T[y]) - score(T[x]))[0];
          if (state.cash > st.o[i].cost * 4 + 200000) {
            if (style === 'diligent') for (const k of [0, 1, 2]) act({ type: 'chainAsk', id: st.id, i: k, k: 1 });
            act({ type: 'chainSign', id: st.id, i, k: 0 });
            if (style === 'diligent' && T[i].r < .75 && state.chain?.[st.id]?.o === i) act({ type: 'chainBackup', id: st.id });
          }
        }
      }
      // product launches: careful founders build the likeliest win they can afford; risky ones build anything
      if (style !== 'lazy' && (E as any).launchInfo) { const li = (E as any).launchInfo(); if (li && !li.cur && li.list.length) { const best = visitor ? [...li.list].sort((a: any,b: any) => Number(!!b.asker)-Number(!!a.asker) || a.cost-b.cost)[0] : [...li.list].sort((a: any, b: any) => (b.asker ? 20 : 0) + b.odds - ((a.asker ? 20 : 0) + a.odds))[0]; if (style === 'diligent' ? !holdIPO && (visitor ? !!best.asker : best.odds >= 45) && state.cash > best.cost * 4 && rw > 9 : state.cash > best.cost * 1.5) { act({ type: 'launch', id: best.id }); E.bindView(state); } } }
      if (state.fr) { for (let k = 0; k < (state.fr?.inv.length || 0); k++) { if (state.fr?.inv[k].st === 'new') act({ type: 'reach', k, on: state.fr.intros > 0 }); } if (state.fr && state.fr.sheets.length && !state.fr.dd) { const best = state.fr.sheets.map((x: any, k: number) => ({ x, k })).sort((a: any, b: any) => (b.x.pre || 0) - (a.x.pre || 0))[0]; if (style === 'risky' && !best.x.countered && !best.x.govt) act({ type: 'counter', k: best.k, v: 0 }); if (state.fr?.sheets.length) act({ type: 'sign', k: visitor ? best.k : 0 }); } }
      const g = E.GOALS[state.goal];
      if ((!visitor || (reviewed.pitch !== state.mi && !state.pending)) && g && !state.fr && E.mrr() >= ((E as any).goalAt ? (E as any).goalAt(g) : g.at) && (!g.hq || E.hqL() >= g.hq) && state.clock >= (state.pcd || 0)) { reviewed.pitch = state.mi; act({ type: 'pitch' }); if (state.pending?.k === 'deck') act({ type: 'deck', i: visitor ? (state.morale >= 75 ? 2 : 0) : Math.floor(R() * 3) }); continue; }
      // compared players (tests/players.ts) run the same sensible company: a new city when home is nearly full, at most one every
      // eight months. The older rule opens one whenever 5 crore is in the bank, which ruins whoever saves money on the cards.
      const cityOK = !PICK || (state.users > E.cap() * 0.75 && (state.mi || 0) - (ms.cityMi ?? -99) >= 8 && rw > 9);
      if (!holdIPO && cityOK && state.clock >= state.cd && state.cash > 5e7 && R() < 0.3) { ms.cityMi = state.mi || 0; act({ type: 'cityMenu' }); if (state.pending?.k === 'city' && state.pending.rv.length) act({ type: 'expand', k: 0 }); continue; }
      if (state.listed && style === 'lazy' && (state.qn || 0) >= 6) { act({ type: 'retire' }); continue; }
      /* the Company page says when retiring would count as a win: a careful founder takes it, the others play on */
      /* a careful founder steps down from a listed company on what its own pages show: a year of results, the share at or above its target, and a record of profit. The engine is not asked whether that would count as a win */ if (!visitor && state.listed && style === 'diligent' && (state.qn || 0) >= 4 && (state.px || 0) >= (state.smeTarget ?? state.ipoPx ?? 0) && profitable) { act({ type: 'retire' }); continue; }
      if (state.listed && (state.qn || 0) >= 12) { act({ type: 'retire' }); continue; }
      // A person does not look at the screen on an exact beat. With a fixed 10-second step the bot always acted at the same
      // moments of every month, and its results swung wildly on a nudge of a few seconds (careful founders: 12 of 30 wins
      // aligned, 4 to 6 of 30 after a one-off shift of 3 to 7 seconds). SIM_BEAT=1 brings the old fixed step back.
      now += process.env.SIM_BEAT === '1' ? 10000 : 7000 + Math.floor(J() * 6000); opts.tape?.({ k: 'advance', now, mode: 'live', pick: !!PICK }); state = (E as any).advance(state, now, "live", !!PICK).state; steps++;
      continue;
    }
  }
  const end = state.phase === 'over' ? state.end : stuckAt ? 'STUCK' : long ? 'long' : 'timeout';
  if (end === "timeout") console.log("TIMEOUT", seed, state.phase, "goal", state.goal, "fr", JSON.stringify(state.fr ? { inv: state.fr.inv.map((x: any) => x.st), sh: state.fr.sheets.length, dd: !!state.fr.dd } : null), "cash", Math.round(state.cash), "mrr", E.mrr(), "pend", state.pending?.k, "listed", state.listed, "qn", state.qn, "clock", Math.round(state.clock), "pcd", state.pcd);
  return { state, seed, style, sector, city, year, end, months: state.month, gameMonths: state.mi, goal: state.goal, ch: state.ch, listed: !!state.listed, qn: state.qn || 0, ms, errors, log, stuckAt, steps };
}

if (process.argv[1] && process.argv[1].endsWith('sim.ts')) {
const styles: Style[] = ['diligent', 'lazy', 'risky'];
const out: any[] = [];
const start = Number(process.env.SIM_SEED ?? 1000);
const matched = process.env.SIM_MATCHED === '1';
if (!Number.isSafeInteger(N) || N < 1) throw new Error('Invalid number of games');
if (!Number.isSafeInteger(start) || start < 0 || start + N > 2 ** 32) throw new Error('Invalid SIM_SEED');
if (matched && N % 3) throw new Error('Matched runs require groups of three');
for (let n = 0; n < N; n++) {
  if (process.env.SIM_STYLE && styles[n % 3] !== process.env.SIM_STYLE) continue; // one kind of founder only, for quick balance checks
  // In matched mode the same company is played three ways. Default runs preserve historical seeds.
  const i = matched ? Math.floor(n / 3) : n;
  const r = play(start + i, styles[n % 3], SECT[i % SECT.length], CITIES6[i % 6], i % 4 === 0 ? 2019 : 2026);
  if (process.env.SIM_ROWS === '1') {
    const {seed, style, sector, city, year, end, gameMonths, listed, qn, errors, ms, state} = r;
    console.log('ROW', JSON.stringify({seed, style, sector, city, year, end, gameMonths, listed, qn, errors, ms,
      win: E.endWin(state), sme: !!state.sme, kind: state.exitKind, staff: Object.values(state.staff || {}).reduce<number>((sum, v) => sum + Number(v), 0),
      cities: state.cities?.length, acceptedHires: state.stats?.hire || 0, successfulExpansions: state.stats?.city || 0, offerRolls: state.hireN || 0, serviceMisses: state.service?.misses || 0,
      record: E.listingRecord(state.fin?.months || []), priceRatio: state.ipoPx ? state.px / state.ipoPx : null }));
  }
  out.push(r);
}
const by = (k: string) => out.reduce((a: any, r: any) => ((a[r[k]] = (a[r[k]] || 0) + 1), a), {});
console.log('games', out.length);
console.log('endings', by('end'));
for (const s of styles) console.log(s, out.filter((r) => r.style === s).reduce((a: any, r: any) => ((a[r.end] = (a[r.end] || 0) + 1), a), {}));
console.log('reached campus', out.filter((r) => r.ms.campus).length, 'avg month', Math.round(out.filter((r) => r.ms.campus).reduce((a, r) => a + r.ms.campus, 0) / Math.max(1, out.filter((r) => r.ms.campus).length)));
// Exactly the verdict used by the end screen. A founder who was ousted after listing lost.
const win = (r: any) => E.endWin(r.state);
console.log('real success (all winning endings)', out.filter(win).length, 'of', out.length, '=', Math.round((out.filter(win).length * 100) / Math.max(1, out.length)) + '%', '| private equity buyouts', out.filter((r) => r.state.exitKind === 'pe').length, '| paid founder 0', out.filter((r) => r.end === 'acq' && !(r.state.payout > 0)).length);
for (const st of styles) { const g = out.filter((r) => r.style === st); console.log(`real success ${st}`, g.filter(win).length, 'of', g.length); }
console.log('listed', out.filter((r) => r.listed).length, 'avg quarters as public co', (out.filter((r) => r.listed).reduce((a, r) => a + r.qn, 0) / Math.max(1, out.filter((r) => r.listed).length)).toFixed(1));
console.log('by sector', SECT.map((s: string) => `${s}:${out.filter((r) => r.sector === s && win(r)).length}/${out.filter((r) => r.sector === s).length}`).join(' '));
const bad = out.filter((r) => r.end === 'STUCK' || r.end === 'timeout' || r.errors);
console.log('problems', bad.length, '| still playing at month cap', out.filter((r) => r.end === 'long').length);
bad.slice(0, 12).forEach((r) => console.log(' ', r.seed, r.style, r.sector, r.city, r.end, r.stuckAt, r.log.join(' | ')));
console.log('broke runs (month, chapter, style):', out.filter((r) => r.end === 'broke').map((r) => `${r.gameMonths}/${r.ch}/${r.style}/${r.sector}`).join(' '));
}
