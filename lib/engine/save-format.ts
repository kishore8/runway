/*
 * The format of a saved game, and how an older save is brought up to it.
 *
 * A save carries the number of the format it was written in (`fmt`). When the rules need a save to hold something
 * differently, the format goes up by one and a migration is added here that changes an older save into the new shape.
 * `upgrade` runs, in order, every migration the save has not had, and stamps it with the format it is now in.
 *
 * Why: until now a save was repaired by a pile of unnumbered fixes that all ran on every load (`migrate()` in
 * core.ts), and by defaults spread through the rules. Nothing said which shape a save was in, so nothing could say
 * which fixes it still needed, and no fix could ever be retired. That pile still runs. From here on a change to the
 * shape of a save is a numbered migration with a test, and the old fixes move here one at a time.
 *
 * Rules for a migration:
 *   - It changes the save it is given and nothing else. It reads no clock and rolls no dice.
 *   - It is safe to run on a save that does not have the fault. (Saves with no number are format 0, and every
 *     migration runs on them once.)
 *   - It is never edited after it ships, because saves it has already upgraded will not see the edit. Fix it with a
 *     new migration.
 *   - It comes with a save that needs it in tests/fixtures/saves, or a case in tests/save-format.test.ts.
 *
 * A save written by a newer version than this code (after a deploy is rolled back) is left exactly as it is.
 */
export type Migration = { to: number; what: string; up: (s: any) => void };

export const MIGRATIONS: Migration[] = [
  {
    to: 1,
    what: 'Every number is a real number: revenue-based financing has an instalment of 0 (it was stored as NaN, which a save keeps as nothing), and the stray field a revenue effect used to make is removed.',
    up(s) {
      for (const l of Array.isArray(s.loans) ? s.loans : [])
        if (l && !(typeof l.emi === 'number' && Number.isFinite(l.emi))) l.emi = 0;
      if ('mrrPct' in s) delete s.mrrPct;
    },
  },
  {
    to: 2,
    what: 'A company that had already hired (or was waiting for) the CFO of the older rules keeps what it was hired for, +20% on its valuation, for as long as that person stays. Since then the job is called finance head and the +20% belongs to whoever sits in the CFO seat.',
    up(s) {
      if (s.staff?.cfo > 0 || (Array.isArray(s.pend) && s.pend.some((p: any) => p?.r === 'cfo'))) s.cfoWas = 1;
    },
  },
];

/** The format this code writes. */
export const FORMAT = MIGRATIONS.length;

/** The format a save is in. A save with no number was written before formats were numbered: format 0. */
export const formatOf = (s: any): number => (s && Number.isInteger(s.fmt) && s.fmt >= 0 ? s.fmt : 0);

/** Bring a save up to the current format, in place. Returns what was done, in words (empty when nothing was). */
export function upgrade(s: any): string[] {
  if (!s || typeof s !== 'object') return [];
  const from = formatOf(s);
  if (from >= FORMAT) return [];
  const done: string[] = [];
  for (const m of MIGRATIONS)
    if (m.to > from) {
      m.up(s);
      done.push(`${m.to}: ${m.what}`);
    }
  s.fmt = FORMAT;
  return done;
}
