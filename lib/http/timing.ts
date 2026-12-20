/*
 * Where a request's time went, sent back in the standard Server-Timing header. Any browser shows it in the network
 * panel (Timing tab), so "the game feels slow" can be answered with numbers: sign-in check, loading the save, the
 * game rules, the AI, saving. It measures only; it never changes what a route does.
 */
export function stopwatch(authMs?: string | null) {
  const marks = new Map<string, number>();
  const add = (name: string, ms: number) => { if (Number.isFinite(ms) && ms >= 0) marks.set(name, (marks.get(name) || 0) + ms); };
  // the sign-in check runs in the middleware, before the route; it passes its own time along
  if (authMs != null && authMs !== '') add('auth', Math.min(60_000, +authMs));
  return {
    add,
    /** Times a piece of work, whether it succeeds or throws. */
    async span<T>(name: string, work: Promise<T> | (() => Promise<T> | T)): Promise<T> {
      const t0 = performance.now();
      try { return await (typeof work === 'function' ? work() : work); } finally { add(name, performance.now() - t0); }
    },
    /** Everything measured so far, in milliseconds. */
    total(): number {
      let t = 0;
      for (const v of marks.values()) t += v;
      return t;
    },
    /** `auth;dur=41.0, load;dur=38.2, rules;dur=1.6, save;dur=44.9` */
    header(): string {
      return [...marks].map(([k, v]) => `${k};dur=${v.toFixed(1)}`).join(', ');
    },
  };
}
