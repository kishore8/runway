/*
 * Every promise made to an investor is kept until it is judged.
 *
 * Closing a round promises that investor a doubling of monthly revenue within a year (`S.promise`), and the board
 * judges it on the month it falls due. There was room for one. A second round closed before the first promise fell
 * due replaced it, and the first investor's promise was never judged: not kept, not broken, just gone. In sixty
 * simulated games that happened at 18 of 81 rounds, each time with one to three months left to run.
 *
 * `S.promise` stays the latest promise, as everything that reads it expects. The earlier ones wait in `S.promiseQ`
 * and are judged, each on its own month, by the same rule and in the same words (`boardStep` in
 * systems/investor-memory.ts). Nothing here reads the game or rolls anything.
 */
export type InvestorPromise = { inv: string; n: string; from: number; need: number; at: number; board?: number };

/** A new promise is about to take the place of `current`: keep `current` waiting, whatever month it falls due. */
export function carry(
  waiting: InvestorPromise[] | undefined,
  current: InvestorPromise | null | undefined,
): InvestorPromise[] {
  const list = Array.isArray(waiting) ? [...waiting] : [];
  if (current && typeof current.at === 'number') list.push(current);
  return list;
}

/** What is waiting, split into what falls due by month `mi` (oldest first) and what still waits. */
export function due(
  waiting: InvestorPromise[] | undefined,
  mi: number,
): { now: InvestorPromise[]; later: InvestorPromise[] } {
  const all = Array.isArray(waiting) ? waiting : [];
  return { now: all.filter((p) => mi >= p.at).sort((a, b) => a.at - b.at), later: all.filter((p) => mi < p.at) };
}
