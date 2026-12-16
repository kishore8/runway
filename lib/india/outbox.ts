/*
 * Sends a player's moves to the server one at a time, in the order they were made. Every save checks the version it
 * started from, so two quick taps sent side by side would carry the same version and the second would be refused.
 * `last` says whether anything else is still waiting: only then does the server's answer replace what is on screen.
 */
export function createOutbox() {
  let tail: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  return {
    push<R>(job: () => Promise<R>): Promise<{ res: R; last: boolean }> {
      waiting++;
      const p = tail.then(job).finally(() => { waiting--; }).then((res) => ({ res, last: waiting === 0 }));
      tail = p.catch(() => undefined);
      return p;
    },
  };
}
