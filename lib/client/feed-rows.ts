// The company feed, tidied for reading. The log is one line per thing that happened, newest first. Shown raw it
// repeats itself: the same line several times in a row, and a pricing plan the player nudged four times shows as
// four near-identical lines that push the month's result off the screen. feedRows folds both:
//   the same line in a row      -> one row with a count (n)
//   a run of plan changes       -> the newest plan only, with how many changes it stands for (changes)
// Plain data in and out (tests/feed-rows.test.ts); feed() in game-ui.ts turns the rows into the list.

export type FeedLine = { m: string; k?: string };
export type FeedRow = { m: string; k: string; n: number; changes: number };

/** Lines that replace the one before them: only the newest of a run says anything the player still needs. */
const REPLACING = ['New plan:'];
const kindOf = (m: string) => REPLACING.find((p) => m.startsWith(p)) || '';

export function feedRows(log: readonly FeedLine[]): FeedRow[] {
  const rows: FeedRow[] = [];
  for (const l of log || []) {
    const m = String(l?.m ?? ''),
      k = String(l?.k ?? ''),
      p = rows[rows.length - 1],
      kind = kindOf(m);
    if (p && kind && kindOf(p.m) === kind) p.changes++;
    else if (p && p.m === m && p.k === k) p.n++;
    else rows.push({ m, k, n: 1, changes: 1 });
  }
  return rows;
}
