/*
 * "Where players stop" (app/admin/stops): of the companies started in the last 7 or 30 days, how many finished each
 * month, passed each stage and met each ending, and where the most of them were lost.
 *
 * Totals only. It reads a handful of fields the game already saves with every company and never a player's id, name,
 * email, device or address. Nothing new is recorded and nothing is sent anywhere.
 *
 * What each field means (lib/engine/core.ts, lib/game/store.ts):
 *   state.mi     months finished, counted the same way in the garage and on the campus. It stays where the company ended.
 *   state.phase  'garage', then 'hq' (the campus), then 'over'.
 *   state.miU    the month the campus opened. This is how an ended company still says it reached the campus.
 *   state.goal   funding stages passed: 1 seed, 2 Series A, 3 B, 4 C, 5 the main-board listing. A stage counts whether
 *                the money was raised or the company paid its own way; the save does not say which, stage by stage.
 *   listed       a column the save keeps in step with state.listed (true while the shares trade, smaller board included).
 *   ending       how it ended: an engine ending, 'abandoned' (the player started a new company over it) or 'season'.
 *   updated_at   the last save, which is the last time the company was played (lib/game/save-policy.ts).
 */

export type StopRow = {
  created_at: string;
  updated_at?: string | null;
  status?: string | null;
  ending?: string | null;
  listed?: boolean | null;
  phase?: unknown;
  mi?: unknown;
  goal?: unknown;
  miU?: unknown;
};

/** The columns one company costs to read. Never the whole state: a year-ten company's is about 190 KB. */
export const STOP_FIELDS = 'created_at,updated_at,status,ending,listed,state->phase,state->mi,state->goal,state->miU';
/** The most companies read for one page view, newest first. */
export const STOP_CAP = 3000;
const PAGE = 1000; // Supabase answers with at most 1,000 rows at a time unless the project's setting was raised
/** A running company nobody has opened for this many days counts as stopped. */
export const QUIET_DAYS = 3;
const DAY = 864e5;

export type Step = {
  label: string;
  /** companies that got at least this far */
  reached: number;
  /** of those, the ones that got no further and are no longer played (ended, or not opened for QUIET_DAYS) */
  stopped: number;
  /** of those, the ones that got no further yet but were played in the last QUIET_DAYS */
  playing: number;
};
export type Drop = { from: string; to: string; stopped: number; reached: number; pct: number };
export type StopTable = {
  days: number;
  companies: number;
  /** still running and played in the last QUIET_DAYS */
  playing: number;
  /** still running but not opened for QUIET_DAYS or more */
  quiet: number;
  ended: number;
  months: Step[];
  monthDrop: Drop | null;
  stages: Step[];
  stageDrop: Drop | null;
  /** any listing, the smaller board included; not a rung of the stage ladder, because a company can list before Series C */
  listed: number;
  endings: { key: string; label: string; n: number }[];
  /** rows whose saved month could not be read; they are counted as month 0 */
  unreadable: number;
};

/** Months finished that the table shows a row for. */
export const MONTH_STEPS = [0, 1, 2, 3, 6, 12, 24, 36, 60, 120];
const monthLabel = (m: number) => (m === 0 ? 'Started a company' : m < 12 ? `Finished month ${m}` : `Finished year ${m / 12}`);
const STAGE_LABELS = ['Started in the garage', 'Moved to the campus', 'Passed the seed stage', 'Passed Series A', 'Passed Series B', 'Passed Series C'];
/* Close to the hall of fame's names. An ending's name does not say whether it was a win: a sale wins only when it pays
   the founder enough, and stepping down only when the company was built to last (winKind in core.ts needs the whole save). */
const ENDINGS: Record<string, string> = {
  ipo: 'Stepped down from a listed company',
  retire: 'Handed the company over',
  leader: 'Became the category leader',
  acq: 'Sold the company',
  broke: 'Ran out of cash',
  burnout: 'Burned out',
  ousted: 'Removed by the board',
  abandoned: 'Started a new company over it',
  season: 'The season ran out',
};

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const time = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? new Date(v).getTime() : NaN);

/** How far up the stage ladder a company got: 0 garage, 1 campus, 2 seed … 5 Series C. */
function stageOf(r: StopRow): number {
  const goal = Math.max(0, Math.floor(num(r.goal) ?? 0));
  if (goal > 0) return Math.min(STAGE_LABELS.length - 1, goal + 1); // rounds are only raised from the campus
  return r.phase === 'hq' || num(r.miU) != null ? 1 : 0;
}

function ladder(labels: string[], at: number[], rank: (i: number) => number, live: boolean[]): { steps: Step[]; drop: Drop | null } {
  const steps: Step[] = labels.map((label) => ({ label, reached: 0, stopped: 0, playing: 0 }));
  for (let i = 0; i < live.length; i++) {
    // the highest rung this company reached
    let top = 0;
    while (top + 1 < at.length && rank(i) >= at[top + 1]) top++;
    for (let k = 0; k <= top; k++) steps[k].reached++;
    if (live[i]) steps[top].playing++;
    else steps[top].stopped++;
  }
  let drop: Drop | null = null;
  // the last rung has nowhere further to go, so stopping there is not a drop
  for (let k = 0; k + 1 < steps.length; k++) {
    const s = steps[k];
    if (s.stopped > 0 && (!drop || s.stopped > drop.stopped)) drop = { from: s.label, to: steps[k + 1].label, stopped: s.stopped, reached: s.reached, pct: Math.round((s.stopped * 100) / s.reached) };
  }
  return { steps, drop };
}

/** Rows in, table out. Only companies started in the last `days` days are counted; `now` is the time of the page view. */
export function stopTable(rows: StopRow[], days: number, now: number): StopTable {
  const since = now - days * DAY;
  const mine = rows.filter((r) => {
    const t = time(r.created_at);
    return Number.isFinite(t) && t >= since && t <= now + DAY; // a clock a little ahead is fine; a row with no date is not counted
  });
  let unreadable = 0;
  const mi = mine.map((r) => {
    const v = num(r.mi);
    if (v == null || v < 0) unreadable++;
    return v == null || v < 0 ? 0 : Math.floor(v);
  });
  const ended = mine.map((r) => r.status === 'ended' || !!r.ending);
  // a running company played in the last few days has not stopped anywhere yet
  const live = mine.map((r, i) => !ended[i] && now - time(r.updated_at ?? r.created_at) < QUIET_DAYS * DAY);
  const stage = mine.map(stageOf);
  const months = ladder(MONTH_STEPS.map(monthLabel), MONTH_STEPS, (i) => mi[i], live);
  const stages = ladder(STAGE_LABELS, STAGE_LABELS.map((_, k) => k), (i) => stage[i], live);
  const byEnd = new Map<string, number>();
  mine.forEach((r, i) => {
    if (ended[i]) byEnd.set(r.ending || 'unknown', (byEnd.get(r.ending || 'unknown') || 0) + 1);
  });
  const endings = [...byEnd].map(([key, n]) => ({ key, label: ENDINGS[key] || `Other (${key.slice(0, 24)})`, n })).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
  const nEnded = ended.filter(Boolean).length, nLive = live.filter(Boolean).length;
  return {
    days,
    companies: mine.length,
    playing: nLive,
    quiet: mine.length - nEnded - nLive,
    ended: nEnded,
    months: months.steps,
    monthDrop: months.drop,
    stages: stages.steps,
    stageDrop: stages.drop,
    listed: mine.filter((r) => r.listed === true || r.ending === 'ipo' || (num(r.goal) ?? 0) >= 5).length,
    endings,
    unreadable,
  };
}

export type StopRows = {
  rows: StopRow[];
  /** companies started in the window according to the database, or null when it did not say */
  total: number | null;
  /** true when there were more companies than the cap allows to be read */
  capped: boolean;
  /** true when the database handed back clearly fewer companies than it counted (its own row limit is below a page) */
  short: boolean;
  /** when the oldest company that was read started: with a cap, the tables are complete back to here */
  oldest: string | null;
  error: string | null;
};

/**
 * Reads the companies started in the last `days` days, the newest `cap` at most.
 * `db` is the server's admin client (the caller passes it in, so this file stays free of server-only code and can be tested).
 * A failed read comes back as `error` with whatever was read; it never throws.
 *
 * Why three steps instead of one sorted, limited query: Postgres works out `state->field` for every row that passes the
 * date filter before it sorts and cuts to the limit, so one query unpacks the saved state of every company of the
 * month, however few are kept (measured: 6.9 s for 20,000 companies). So the saved state is only ever asked for inside
 * a date range already known to hold a page of rows at most:
 *   1. count the companies in the window (no saved state touched);
 *   2. if there is more than one page, ask when the 1,000th, 2,000th … newest started (no saved state touched);
 *   3. read the fields page by page between those times, all pages at once.
 */
export async function loadStopRows(db: { from(table: string): any }, now: number, days = 30, cap = STOP_CAP): Promise<StopRows> {
  const since = new Date(now - days * DAY).toISOString();
  const rows: StopRow[] = [];
  let total: number | null = null, error: string | null = null, capped = false;
  // a count is asked with a request that has no body to carry a reason, so an error can arrive with an empty message
  const bad = (e: any) => String((typeof e === 'string' ? e : e?.message || e?.details || e?.code) || 'the database gave no reason').slice(0, 200);
  try {
    const head = await db.from('games').select('created_at', { count: 'exact', head: true }).gte('created_at', since);
    if (head.error) throw head.error;
    if (typeof head.count === 'number') total = head.count;
    // the row numbers a page ends on: 1,000, 2,000 … up to the cap, and no further than there are companies
    const marks: number[] = [];
    for (let m = PAGE; m < cap; m += PAGE) marks.push(m);
    marks.push(cap);
    const known = marks.filter((m) => total == null || m <= total);
    const edges = await Promise.all(known.map((m) => db.from('games').select('created_at').gte('created_at', since).order('created_at', { ascending: false }).range(m - 1, m - 1)));
    const at: (string | null)[] = [];
    for (const e of edges) {
      // past the end of the table is an empty answer, or on some versions a "range not satisfiable" error: both mean no such row
      if (e.error && e.error.code !== 'PGRST103') throw e.error;
      at.push(e.error ? null : ((e.data || [])[0]?.created_at ?? null));
    }
    const pages: any[] = [];
    for (let k = 0; k < marks.length; k++) {
      const upper = k ? at[k - 1] : undefined; // the page above ended here
      if (k && !upper) break; // there was no page above to end, so there is nothing below it either
      let q = db.from('games').select(STOP_FIELDS).gte('created_at', at[k] ?? since);
      if (upper) q = q.lt('created_at', upper);
      pages.push(q.limit(PAGE));
    }
    for (const r of await Promise.all(pages)) {
      if (r.error) error ??= bad(r.error);
      else rows.push(...((r.data || []) as StopRow[]));
    }
    capped = total != null ? total > cap : at[marks.length - 1] != null;
  } catch (e: any) {
    error = bad(e);
  }
  let oldest: string | null = null;
  for (const r of rows) if (Number.isFinite(time(r.created_at)) && (oldest == null || time(r.created_at) < time(oldest))) oldest = r.created_at;
  const short = !error && total != null && rows.length < Math.min(total, cap) * 0.98;
  return { rows, total, capped: !error && capped, short, oldest, error };
}
