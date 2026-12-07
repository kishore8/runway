// The brain looks ahead: it plays your company forward many times, with no new decisions, to see where
// things are heading if nothing changes. Each future differs (customers, rivals, the funding climate),
// so the answer is honest odds, not a promise.
import type { GameState } from './state.ts';
import { revenue, worth } from './econ.ts';
import { ROUNDS } from './data/rounds.ts';
import { fundingOf } from './systems/funding.ts';
import { hash32 } from '../kernel/rng.ts';

export type Forecast = {
  futures: number; months: number;
  alive: number;              // share of futures where the company still has cash at the end
  brokeMonth: number | null;  // median game month when cash runs out, among futures where it does
  cash: [number, number, number];     // 10th, 50th, 90th percentile cash at the end
  revenue: [number, number, number];  // the same for monthly revenue
  worth: number;              // median company worth at the end
  roundReady: number | null;  // median months until revenue reaches the next round's bar
};

const q = (xs: number[], p: number) => { const a = xs.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0; };

/** `step` plays one month on a copy (the game API's month, injected to avoid a cycle). */
export function forecast(s: GameState, step: (s: GameState) => GameState, futures = 24, months = 12): Forecast | null {
  if (s.phase === 'over') return null;
  const f = fundingOf(s), bar = ROUNDS[f.round]?.arr || 0;
  const ends: GameState[] = [], broke: number[] = [], ready: number[] = [];
  for (let k = 0; k < futures; k++) {
    let c: GameState = structuredClone(s);
    c.seed = (hash32(`${s.seed}:${s.mi}:${k}`) & 0x7fffffff) || 1;
    c.meta = { rng: {} };
    c.pending = null; c.nextEventAt = 1e9; (c as any).sim = true; // no stories in a forecast: only what is already in motion
    let hit: number | null = null;
    for (let m = 0; m < months && c.phase !== 'over'; m++) {
      c = step(c);
      c.pending = null; c.last = null;
      if (hit == null && bar && revenue(c) * 12 >= bar) { hit = m + 1; }
    }
    if (c.phase === 'over' && c.end?.kind === 'broke') broke.push(c.mi);
    if (hit != null) ready.push(hit);
    ends.push(c);
  }
  const alive = ends.filter((c) => c.phase !== 'over').length / futures;
  return {
    futures, months, alive,
    brokeMonth: broke.length ? q(broke, 0.5) : null,
    cash: [q(ends.map((c) => c.cash), 0.1), q(ends.map((c) => c.cash), 0.5), q(ends.map((c) => c.cash), 0.9)],
    revenue: [q(ends.map(revenue), 0.1), q(ends.map(revenue), 0.5), q(ends.map(revenue), 0.9)],
    worth: q(ends.map(worth), 0.5),
    roundReady: ready.length >= futures / 2 ? q(ready, 0.5) : null,
  };
}
