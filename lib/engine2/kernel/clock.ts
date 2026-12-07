/*
 * The months allowance: a new game month every few hours, saved up to a cap, with the first months
 * free. Pure functions of the allowance record and the real time, so the same rules run on the
 * server, in the browser and in tests. (The first version of Runway used the same rules.)
 */
export const ALLOWANCE = { freeMonths: 5, everyMs: 3 * 3600e3, max: 10 } as const;
/** Waiting between months. Off while the game is being play-tested: every month can be played at once. */
export const PACING = { on: false };
export interface Allowance { b: number; t?: number | null; d?: number }

export const istDay = (now: number) => Math.floor(((now || 0) + 19800000) / 864e5);

/** Months the allowance has at `now`, and when it last ticked, without changing the record. */
export function allowanceAt(a: Allowance, now: number) {
  let left = a.b, t = a.t == null ? now : a.t;
  if (left < ALLOWANCE.max) { const n = Math.max(0, Math.floor((now - t) / ALLOWANCE.everyMs)); left = Math.min(ALLOWANCE.max, left + n); t += n * ALLOWANCE.everyMs; }
  return { left, t, inMs: left >= ALLOWANCE.max ? 0 : Math.max(0, t + ALLOWANCE.everyMs - now) };
}

/** Apply the refill to the record (what the engine does on every step). */
export function refill(a: Allowance, now: number): Allowance {
  if (a.t == null) return { ...a, t: now, d: istDay(now) };
  if (a.b >= ALLOWANCE.max) return { ...a, t: now, d: istDay(now) };
  const n = Math.floor((now - a.t) / ALLOWANCE.everyMs);
  if (n <= 0) return { ...a, d: istDay(now) };
  const b = Math.min(ALLOWANCE.max, a.b + n);
  return { b, t: b >= ALLOWANCE.max ? now : a.t + n * ALLOWANCE.everyMs, d: istDay(now) };
}

/** Bring the next month closer by `ms` (work done while waiting). Never past the cap. */
export function sooner(a: Allowance, ms: number, now: number): Allowance {
  const r = refill(a, now);
  if (r.b >= ALLOWANCE.max) return r;
  return refill({ ...r, t: (r.t ?? now) - ms }, now);
}

export function canPlay(a: Allowance | undefined, gameMonth: number, now: number) {
  if (!a || !PACING.on) return true;
  return gameMonth < ALLOWANCE.freeMonths || allowanceAt(a, now).left >= 1;
}
