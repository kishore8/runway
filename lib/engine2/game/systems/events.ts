// The month's story: the brain picks what kind of thing happens, the founder decides, the game learns.
import type { System, Ctx } from '../../kernel/registry.ts';
import type { GameState, Fx } from '../state.ts';
import { STORIES, matches, fill, resolveFx, type Story } from '../content/index.ts';
import * as B from '../../brain/index.ts';
import { runway, growth, supportCover, load, costs, revenue, trendRunway } from '../econ.ts';
import { fundingOf } from './funding.ts';

/** What the brain sees, from the game's own state. */
export function rawOf(s: GameState): Partial<B.Raw> {
  const habits: Record<string, number> = {};
  for (const k of B.HABIT_KEYS) if ((s.brain.hbN[k] || 0) >= 2 && s.brain.hb[k] != null) habits[k] = s.brain.hb[k];
  const L = load(s);
  return {
    hq: s.launched, mi: s.mi, runway: runway(s), trend: trendRunway(s), tension: s.brain.tension ?? 30, growth: growth(s), supCov: supportCover(s), full: L, nearCap: L > 0.8, users: s.market.users,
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

export function applyFx(s: GameState, fx: Fx) {
  const m = s.market;
  if (fx.cash) s.cash += fx.cash;
  if (fx.cashPct) s.cash += Math.max(0, s.cash) * fx.cashPct;
  if (fx.users) m.users = Math.max(0, m.users + fx.users);
  if (fx.usersPct) m.users = Math.max(0, Math.round(m.users * (1 + fx.usersPct)));
  if (fx.quality) s.product.quality = Math.max(0, Math.min(100, s.product.quality + fx.quality));
  if (fx.morale) s.team.morale = Math.max(0, Math.min(100, s.team.morale + fx.morale));
  if (fx.hype) m.hype = Math.max(0, Math.min(100, m.hype + fx.hype));
  if (fx.rival) m.rival = Math.max(0.05, Math.min(0.9, m.rival + fx.rival));
  if (fx.churn) m.churnMo = Math.max(-0.03, m.churnMo + fx.churn);
  if (fx.cacPct) m.cacX = Math.max(0.3, m.cacX * (1 + fx.cacPct));
  if (fx.priceMul) m.priceX = Math.max(0.5, Math.min(2, Math.round(m.priceX * fx.priceMul * 100) / 100));
  if (fx.marketingTo != null) m.marketing = fx.marketingTo;
  if (fx.drop) s.team.n[fx.drop[0]] = Math.max(0, s.team.n[fx.drop[0]] - fx.drop[1]);
  if (fx.eng) s.team.n.eng = Math.max(0, s.team.n.eng + fx.eng);
  if (fx.layoff) for (const r of Object.keys(s.team.n) as (keyof typeof s.team.n)[]) s.team.n[r] = Math.round(s.team.n[r] * (1 - fx.layoff));
  if (fx.own) { const f = fundingOf(s); f.stake = Math.max(0.01, Math.min(1, f.stake * (1 + fx.own))); }
}

const sized = (s: GameState, fx?: Fx) => resolveFx(s, fx, costs(s), revenue(s));

function eligible(s: GameState): Story[] {
  return STORIES.filter((st) => (st.repeat || !s.seen[st.id]) && matches(s, st.when));
}

/** Pick the month's story. Arc steps that are due come first about half the time; otherwise the brain weighs every kind. */
export function pickStory(ctx: Ctx): Story | null {
  const s = ctx.state as GameState, r = ctx.rng('events');
  const pool = eligible(s);
  if (!pool.length) return null;
  const arcs = pool.filter((p) => p.arc);
  if (arcs.length && r.chance(0.5)) return arcs.sort((a, b) => a.arc![1] - b.arc![1])[0];
  const f = B.featuresOf(rawOf(s)), read = B.read(f), top = read.pressures[0], best = read.strengths[0];
  const beat = top && top.score > 0.3 ? 'threat' : best && best.score > 0.3 ? 'opportunity' : undefined;
  return r.pick(pool, (e) => B.weigh(e.kind, f, beat, top?.ev, best?.ev).total * B.directorWeight(e.kind, f, s.brain.lastKind) / (1 + (s.seen[e.id] || 0) * 1.5));
}

/** The "Why now" line: the strongest pressure behind this kind of story, or the habit that invited it. */
function whyNow(s: GameState, kind: string) {
  const r = B.readCompany(rawOf(s)), hit = r.pressures.find((p) => p.ev === kind);
  if (hit) return `Why now: ${hit.why}.`;
  const h = B.habitCause(kind, B.featuresOf(rawOf(s)));
  return h ? `Why now: ${B.HABIT_KEYS.includes(h[0] as any) ? HABIT_WORDS[h[0]][h[1] === 'lo' ? 0 : 1] : h[0]}.` : undefined;
}
export const HABIT_WORDS: Record<string, [string, string]> = {
  buffer: ['you run close to the edge on cash', 'you keep a thick cash cushion'], gamble: ['you pick the safe option', 'you often take the gamble'],
  promise: ['you have broken promises', 'you keep your word'], market: ['you cut marketing when things get tight', 'you keep spending to grow'],
  automate: ['you grow by hiring people', 'you reach for automation'], reply: ['customers wait for your replies', 'you answer customers fast'],
  care: ['your team feels used', 'you look after your team'], capex: ['you rent rather than buy', 'you spend big on assets'],
  curious: ['you stick to what you know', 'you keep experimenting'], craft: ['you ship fast and rough', 'you sweat the details'],
};

export const events: System = {
  id: 'events',
  actions: {
    decide(ctx, a) {
      const s = ctx.state as GameState, p = s.pending, i = Number(a.i);
      if (!p) return 'nothing to decide';
      const c = p.choices[i];
      if (!c) return 'no such choice';
      const ok = c.odds == null || ctx.rng('events').chance(c.odds);
      applyFx(s, sized(s, ok ? c.fx : c.fail ?? c.fx));
      for (const [k, v] of Object.entries(c.hb || {})) if (v != null) nudge(s, k, v);
      for (const [k, v] of Object.entries(c.flag || {})) s.flags[k] = { v, mi: s.mi };
      const text = fill(s, (ok ? c.after : c.failAfter ?? c.after) || '');
      s.last = { title: p.title, choice: c.label, text, ok, learn: p.learn, mi: s.mi };
      ctx.log(`${p.title}: ${c.label}.${text ? ' ' + text : ''}`, ok ? '' : 'bad');
      s.brain.tension = Math.max(0, Math.min(100, (s.brain.tension ?? 30) + (ok ? -4 : 14)));
      ctx.emit({ t: 'event.decided', id: p.id, kind: p.kind, i, ok });
      s.pending = null;
    },
    seen(ctx) { (ctx.state as GameState).last = null; },
  },
  month(ctx) {
    const s = ctx.state as GameState;
    s.last = null;
    // tension: money trouble and stalls raise it, good months let it out; it always drifts back to calm
    { const rw = runway(s), g = growth(s); let t = (s.brain.tension ?? 30) * 0.88 + 30 * 0.12; if (rw < 6) t += 8; if (rw < 3) t += 6; if (g > 0.05) t -= 5; if (g < -0.05) t += 5; s.brain.tension = Math.round(Math.max(0, Math.min(100, t))); }
    if (s.pending || s.phase === 'over' || s.mi < s.nextEventAt) return;
    const st = pickStory(ctx);
    if (!st) return;
    s.seen[st.id] = (s.seen[st.id] || 0) + 1;
    s.brain.lastKind = st.kind;
    s.pending = {
      id: st.id, kind: st.kind, title: fill(s, st.title), text: fill(s, st.text), mi: s.mi, learn: st.learn, arc: st.arc,
      lines: st.lines?.map(([w, t]) => [w, fill(s, t)] as [string, string]),
      choices: st.choices.map((c) => ({ ...c, label: fill(s, c.label) })), why: whyNow(s, st.kind),
    };
    s.nextEventAt = s.mi + 1 + ctx.rng('events').int(2);
    const L = s.brain.samples; L.push(B.sampleOf(rawOf(s), st.kind)); if (L.length > 60) L.shift();
    ctx.emit({ t: 'event.opened', id: st.id, kind: st.kind });
  },
  info: {
    read: (ctx) => B.readCompany(rawOf(ctx.state as GameState)),
  },
};
