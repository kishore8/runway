/*
 * Which decisions are still too obvious, from what players actually pick (choice_stats, counted by lib/game/choices.ts).
 * A card where one option takes most of the picks is not a decision yet: rework it (docs/hard-choices.md).
 * Pure, so the script and the tests share it.
 */
export type Row = { ev: string; c: string; n: number };
export type Obvious = { ev: string; total: number; top: string; share: number };

/** Cards with at least minN picks where one option takes at least `over` of them, most lopsided first. */
export function obvious(rows: Row[], minN = 30, over = 0.7): Obvious[] {
  const by = new Map<string, Row[]>();
  for (const r of rows) by.set(r.ev, [...(by.get(r.ev) || []), r]);
  const out: Obvious[] = [];
  for (const [ev, rs] of by) {
    const total = rs.reduce((a, r) => a + (r.n || 0), 0);
    if (total < minN || rs.length < 2) continue;
    const top = rs.reduce((a, r) => (r.n > a.n ? r : a));
    const share = top.n / total;
    if (share >= over) out.push({ ev, total, top: top.c, share: Math.round(share * 100) / 100 });
  }
  return out.sort((a, b) => b.share - a.share || b.total - a.total);
}
