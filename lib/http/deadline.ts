/*
 * Time limits for calls to other services.
 *
 * A call to the database or to sign-in normally answers in well under a second. When the other side stalls (a restart,
 * a network fault, a paused project), a call with no limit waits for as long as the platform lets the function live,
 * which is minutes: the player's tap hangs, and every stuck request holds a server instance open. With a limit the
 * call fails after a few seconds, the route answers with a clear error, and the browser recovers by reloading the save.
 */

/** How long one database or sign-in call may take. Ordinary calls take a small fraction of this. */
export const DB_DEADLINE_MS = 10_000;

/** A `fetch` that gives up after `ms`. A caller's own abort signal still works alongside the limit. */
export function withDeadline(ms: number, base?: typeof fetch): typeof fetch {
  return (input, init) => {
    const limit = AbortSignal.timeout(ms);
    const signal = init?.signal ? AbortSignal.any([init.signal, limit]) : limit;
    return (base ?? globalThis.fetch)(input, { ...init, signal });
  };
}
