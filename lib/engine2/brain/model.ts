// The brain: reads a company's features and decides what kind of month comes next.
// Pure functions over a features map and a weights set, so it can be tested, explained and retrained.
import * as W1 from './weights.v1.ts';
import type { Features } from './features.ts';
import type { Test } from './weights.v1.ts';

export type Weights = typeof W1;
let W: Weights = W1;
/** Swap in another weights set (a trained one, or a test fixture). Returns the previous set. */
export function useWeights(w: Weights): Weights { const p = W; W = w; return p; }
export const weightsVersion = () => W.VERSION;

const pass = (x: number, test: Test, t: number) => (test === 'lt' ? x < t : test === 'gt' ? x > t : x >= t);

export type Hit = { k: string; id: string; score: number; ev: string };
/** Pressures (what hurts) and strengths (what is going well), strongest first. */
export function read(f: Features): { pressures: Hit[]; strengths: Hit[] } {
  const P: Hit[] = [], G: Hit[] = [];
  for (const s of W.SIGNALS) {
    if (s.hq && !f.hq) continue;
    if (s.when && !pass(f[s.when[0]] ?? 0, s.when[1], s.when[2])) continue;
    const x = f[s.f] ?? 0;
    if (!pass(x, s.test, s.t)) continue;
    const v = s.raw ? x : Math.abs(x - s.t), score = Math.min(1, (s.d ? v / s.d : v * s.a) + s.b);
    if (score > 0) (s.side === 'press' ? P : G).push({ k: s.k, id: s.id, score, ev: s.ev });
  }
  P.sort((a, b) => b.score - a.score); G.sort((a, b) => b.score - a.score);
  return { pressures: P, strengths: G };
}

/** How likely an event kind is from the company's state alone. */
export function baseWeight(kind: string | null | undefined, f: Features): number {
  const B = kind ? W.BASE[kind] : null;
  if (!B) return 1;
  let w = B.b0;
  for (const t of B.terms) {
    const x = f[t.f] ?? 0;
    if (t.div != null) w += x / t.div;
    else if (t.slope != null) w += x * t.slope;
    else if (pass(x, t.test!, t.t!)) w += t.add!;
  }
  return w;
}

/** The story beat's pull towards one kind of event. */
export function beatWeight(kind: string | null | undefined, beat: string | undefined, topEv?: string, bestEv?: string): number {
  if (beat === 'threat' && topEv) return kind === topEv ? W.BEAT.threat.match : kind && W.BEAT.threat.damp.includes(kind) ? W.BEAT.threat.dampX : 1;
  if (beat === 'opportunity' && bestEv) return kind === bestEv ? W.BEAT.opportunity.match : kind && W.BEAT.opportunity.damp.includes(kind) ? W.BEAT.opportunity.dampX : 1;
  return 1;
}

export const habitSide = (f: Features, h: string, side: 'lo' | 'hi') => { const v = f['h_' + h] ?? 0.5; return side === 'lo' ? v < W.HABIT_LO : v > W.HABIT_HI; };

/** How the founder's habits change the odds of an event kind. */
export function habitWeight(kind: string | null | undefined, f: Features): number {
  if (!kind) return 1;
  let w = 1;
  for (const [h, side, ev, x] of W.HABITS) if (ev === kind && habitSide(f, h, side)) w *= x;
  return w;
}
/** The habit that made this kind likelier, if any (for the "Why now" line). */
export function habitCause(kind: string | null | undefined, f: Features): [string, 'lo' | 'hi'] | null {
  if (!kind) return null;
  const m = W.HABITS.find(([h, side, ev, x]) => ev === kind && x > 1 && habitSide(f, h, side));
  return m ? [m[0], m[1]] : null;
}

/** Trained tilt for an event kind: exp(sum w_i * f_i). 1 when nothing has been learned. */
export function learnedWeight(kind: string | null | undefined, f: Features): number {
  const L = kind ? W.LEARNED[kind] : null;
  if (!L) return 1;
  let z = L._center ?? 0;
  for (const k in L) if (k !== '_center') z += L[k] * (f[k] ?? 0);
  if (!Number.isFinite(z)) return 1;
  return Math.max(0.9, Math.min(1.1, Math.exp(z)));
}

/** Everything that decides an event kind's weight, as named factors (for explaining and logging). */
export function weigh(kind: string | null | undefined, f: Features, beat?: string, topEv?: string, bestEv?: string) {
  const base = baseWeight(kind, f), story = beatWeight(kind, beat, topEv, bestEv), habit = habitWeight(kind, f), learned = learnedWeight(kind, f);
  return { base, story, habit, learned, total: base * story * habit * learned };
}

/** The habit rules in force (for showing the founder what their habits do). */
export const habitRules = () => W.HABITS;

/** The director's multiplier for a kind of story, given the tension and the last kind shown. */
export function directorWeight(kind: string | null | undefined, f: Features, lastKind?: string): number {
  const D = (W as any).DIRECTOR; if (!D || !kind) return 1;
  const trouble = D.troubleKinds.includes(kind);
  let w = 1;
  if (f.tension >= D.high) w *= trouble ? D.easeX : D.reliefX;
  else if (f.tension <= D.low) w *= trouble ? D.biteX : 1;
  if (lastKind && kind === lastKind) w *= D.repeatX;
  const P = (W as any).PACE; if (P && trouble && (f.stress || 0) >= P.high) w *= P.troubleX;
  return w;
}

/** Should the founder fill empty work desks now? 'hire' when it is affordable, 'wait' when hiring would leave too
 *  little cash, null when there is nothing to fill, or when the story is too tense to suggest spending. */
export function hireAdvice(f: Features): { go: 'hire' | 'wait'; comfy: boolean } | null {
  const H = (W as any).HIRE; if (!H || !f.hq || f.roleGap <= 0) return null;
  if (f.hireRw >= H.after) return f.tension > H.quiet ? null : { go: 'hire', comfy: f.hireRw >= H.comfy };
  return { go: 'wait', comfy: false };
}
export const hireRules = (): { after: number; comfy: number; quiet: number; again: number } => (W as any).HIRE;

/** Is something this business cannot run without missing, and is now a good moment to say so? */
export function needAdvice(f: Features): { again: number } | null {
  const N = (W as any).NEED; if (!N || !f.hq || f.kitMiss <= 0 || f.tension > N.quiet) return null;
  return { again: N.again };
}

/** A little more practice in the founder's weakest area: `kinds` are the event kinds that train it. */
export function practiceWeight(kind: string | null | undefined, kinds: string[], f: Features): number {
  const P = (W as any).PRACTICE; if (!P || !kind || !kinds.includes(kind) || f.tension >= P.quiet) return 1;
  return P.x;
}

/** How much a founder engages with one kind of story, against their average: `eng` maps kind to {v: read share, n}. */
export function storyWeight(kind: string, eng: Record<string, { v: number; n: number }>): number {
  const P = (W as any).STORY, g = eng[kind]; if (!P || !g || g.n < P.min) return 1;
  const xs = Object.values(eng).filter((x) => x.n >= P.min); if (xs.length < 2) return 1;
  const mean = xs.reduce((a, x) => a + x.v, 0) / xs.length;
  return Math.max(P.lo, Math.min(P.hi, 1 + (g.v - mean) * P.gain));
}

export const paceRules = (): { high: number; low: number; troubleX: number } => (W as any).PACE || { high: 101, low: -1, troubleX: 1 };

/* ---- chances: what the player has built decides how a risky choice goes ---- */
export type OddsWhy = { t: string; s: number };
const sig = (x: number) => 1 / (1 + Math.exp(-x));
const logit = (p: number) => Math.log(p / (1 - p));
/** The log-odds move for a domain, from the company's features and the founder's track record there (-1..1), with reasons. */
export function oddsShift(domain: string, f: Features, rec = 0): { shift: number; why: OddsWhy[] } {
  const O = (W as any).ODDS, terms = O.domains[domain] || O.domains.general;
  /* runway for a burning company; for a profitable one, how many months of costs the cash covers (runway alone reads 99) */
  const g: Features = { ...f, runwayC: Math.min(24, f.runway ?? 99, (f as any).cushion ?? 99) };
  const why: OddsWhy[] = [];
  let shift = 0;
  for (const t of terms) {
    const v = Math.max(t.lo ?? -1, Math.min(t.hi ?? 1, ((g[t.f] ?? t.c) - t.c) / t.s)), s = t.w * v;
    if (Math.abs(s) < 0.04) continue;
    shift += s; const txt = s > 0 ? t.up : t.down; if (txt) why.push({ t: txt, s });
  }
  if (Math.abs(rec) > 0.1) { const s = O.rec * rec; shift += s; why.push({ t: s > 0 ? 'you prepared for this kind of thing before' : 'you have gambled on this kind of thing before', s }); }
  shift = Math.max(-O.cap, Math.min(O.cap, shift));
  why.sort((a, b) => Math.abs(b.s) - Math.abs(a.s));
  return { shift, why };
}
/** The chance a risky choice works for this company: the story's base chance moved by oddsShift. */
export function oddsFor(base: number, domain: string, f: Features, rec = 0): { p: number; base: number; why: OddsWhy[] } {
  const O = (W as any).ODDS, b = Math.max(0.02, Math.min(0.98, base)), { shift, why } = oddsShift(domain, f, rec);
  return { p: Math.max(O.min, Math.min(O.max, sig(logit(b) + shift))), base: b, why };
}
/** How big a safe choice's effect turns out: 1 is as written; the company moves it by up to ±size, plus a little noise. */
export function sizeFor(domain: string, f: Features, rec: number, u: number): { m: number; why: OddsWhy[] } {
  const O = (W as any).ODDS, { shift, why } = oddsShift(domain, f, rec);
  return { m: 1 + O.size * Math.tanh(shift) + O.noise * (2 * u - 1), why };
}
