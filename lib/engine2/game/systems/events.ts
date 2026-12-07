// The month's event: the brain picks what kind of thing happens, the founder decides, the game learns.
import type { System, Ctx } from '../../kernel/registry.ts';
import type { GameState, Choice, Fx } from '../state.ts';
import { EVENTS, type EventDef } from '../data/events.ts';
import * as B from '../../brain/index.ts';
import { runway, growth, supportCover, load, sectorOf } from '../econ.ts';

/** What the brain sees, from the game's own state. */
export function rawOf(s: GameState): Partial<B.Raw> {
  const habits: Record<string, number> = {};
  for (const k of B.HABIT_KEYS) if ((s.brain.hbN[k] || 0) >= 2 && s.brain.hb[k] != null) habits[k] = s.brain.hb[k];
  const L = load(s), u = s.market.users;
  return {
    hq: s.launched, mi: s.mi, runway: runway(s), growth: growth(s), supCov: supportCover(s), full: L, nearCap: L > 0.8, users: u,
    noSec: s.team.n.sec === 0, engShort: L > 1, due: 0, regMiss: 0, lawGap: false,
    rival: s.market.rival, ops: 100, morale: s.team.morale, hype: s.market.hype, habits: habits as any,
  };
}

/** Nudge a habit towards v (0..1); a slow average, so one choice never defines you. */
export function nudge(s: GameState, k: string, v: number, w = 0.25) {
  const h = s.brain.hb, n = s.brain.hbN;
  h[k] = Math.round(((h[k] ?? 0.5) * (1 - w) + v * w) * 1000) / 1000;
  n[k] = (n[k] || 0) + 1;
}

export function applyFx(ctx: Ctx, fx: Fx) {
  const s = ctx.state as GameState, m = s.market;
  if (fx.cash) s.cash += fx.cash;
  if (fx.cashPct) s.cash += s.cash * fx.cashPct;
  if (fx.users) m.users = Math.max(0, m.users + fx.users);
  if (fx.quality) s.product.quality = Math.max(0, Math.min(100, s.product.quality + fx.quality));
  if (fx.morale) s.team.morale = Math.max(0, Math.min(100, s.team.morale + fx.morale));
  if (fx.hype) m.hype = Math.max(0, Math.min(100, m.hype + fx.hype));
  if (fx.rival) m.rival = Math.max(0.05, Math.min(0.9, m.rival + fx.rival));
  if (fx.churn) m.churnMo = Math.max(-0.03, m.churnMo + fx.churn);
  if (fx.cacPct) m.cacX = Math.max(0.3, m.cacX * (1 + fx.cacPct));
  if (fx.priceMul) m.priceX = Math.max(0.5, Math.round(m.priceX * fx.priceMul * 100) / 100);
  if (fx.marketingTo != null) m.marketing = fx.marketingTo;
  if (fx.drop) s.team.n[fx.drop[0]] = Math.max(0, s.team.n[fx.drop[0]] - fx.drop[1]);
}

const txt = (s: GameState, v: string | ((s: GameState) => string)) => (typeof v === 'function' ? v(s) : v);

/** Pick the month's event, weighted by the brain. Returns null when nothing fits. */
export function pickEvent(ctx: Ctx): EventDef | null {
  const s = ctx.state as GameState, f = B.featuresOf(rawOf(s));
  const pool = EVENTS.filter((e) => !e.when || e.when(s));
  if (!pool.length) return null;
  const read = B.read(f), top = read.pressures[0], best = read.strengths[0];
  const beat = top && top.score > 0.3 ? 'threat' : best && best.score > 0.3 ? 'opportunity' : undefined;
  return ctx.rng('events').pick(pool, (e) => B.weigh(e.kind, f, beat, top?.ev, best?.ev).total / (1 + (s.seen[e.id] || 0) * 0.8));
}

/** The "Why now" line: the strongest pressure behind this kind of event, or the habit that invited it. */
function whyNow(s: GameState, kind: string) {
  const r = B.readCompany(rawOf(s)), hit = r.pressures.find((p) => p.ev === kind);
  if (hit) return `Why now: ${hit.why}.`;
  const h = B.habitCause(kind, B.featuresOf(rawOf(s)));
  return h ? `Why now: your habits (${h[0]} ${h[1] === 'lo' ? 'low' : 'high'}).` : undefined;
}

export const events: System = {
  id: 'events',
  actions: {
    decide(ctx, a) {
      const s = ctx.state as GameState, p = s.pending, i = Number(a.i);
      if (!p) return 'nothing to decide';
      const c: Choice | undefined = p.choices[i];
      if (!c) return 'no such choice';
      let ok = true;
      if (c.odds != null) ok = ctx.rng('events').chance(c.odds);
      applyFx(ctx, ok ? c.fx : { ...c.fx, ...(c.fail || {}) });
      for (const [k, v] of Object.entries(c.hb || {})) if (v != null) nudge(s, k, v);
      ctx.log(`${p.title}: ${c.label}${c.odds != null ? (ok ? ' (it worked)' : ' (it went wrong)') : ''}.`, ok ? '' : 'bad');
      ctx.emit({ t: 'event.decided', id: p.id, kind: p.kind, i, ok });
      s.pending = null;
    },
  },
  month(ctx) {
    const s = ctx.state as GameState;
    if (s.pending || s.phase === 'over' || s.mi < s.nextEventAt) return;
    const e = pickEvent(ctx);
    if (!e) return;
    s.seen[e.id] = (s.seen[e.id] || 0) + 1;
    s.pending = { id: e.id, kind: e.kind, title: txt(s, e.title), text: txt(s, e.text), choices: e.choices(s), why: whyNow(s, e.kind), mi: s.mi };
    s.nextEventAt = s.mi + 1 + ctx.rng('events').int(2);
    const L = s.brain.samples; L.push(B.sampleOf(rawOf(s), e.kind)); if (L.length > 60) L.shift();
    ctx.emit({ t: 'event.opened', id: e.id, kind: e.kind });
  },
  info: {
    read: (ctx) => B.readCompany(rawOf(ctx.state as GameState)),
  },
};
