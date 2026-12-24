// "Where players stop" (app/admin/stops): the counting is a plain function of a few saved fields, so it is tested with
// made-up companies. The reader is tested against a pretend database: one query shape, a row cap, and no thrown errors.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { stopTable, loadStopRows, STOP_FIELDS, QUIET_DAYS, type StopRow } from '../lib/game/player-stops.ts';

const NOW = Date.UTC(2026, 11, 24, 6, 0, 0);
const DAY = 864e5;
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();
/** A company started `start` days ago and last played `seen` days ago. */
const co = (start: number, seen: number, o: Partial<StopRow> = {}): StopRow => ({ created_at: ago(start), updated_at: ago(seen), status: 'active', ending: null, listed: false, phase: 'garage', mi: 0, goal: 0, ...o });
const reached = (t: { label: string; reached: number }[]) => Object.fromEntries(t.map((s) => [s.label, s.reached]));

test('no companies at all: every count is zero and there is no biggest drop', () => {
  const t = stopTable([], 7, NOW);
  assert.deepEqual([t.companies, t.playing, t.quiet, t.ended, t.listed, t.unreadable], [0, 0, 0, 0, 0, 0]);
  assert.ok(t.months.length >= 8 && t.months.every((s) => s.reached === 0 && s.stopped === 0 && s.playing === 0));
  assert.ok(t.stages.every((s) => s.reached === 0));
  assert.deepEqual([t.monthDrop, t.stageDrop, t.endings], [null, null, []]);
});

test('months: each company counts for every month it finished, and the biggest drop is where most were lost', () => {
  const rows = [
    co(5, 5), co(5, 5), co(5, 4), // three never finished a month and have not been opened since
    co(6, 5, { mi: 2 }), // gave up in month 3
    co(6, 6, { mi: 7, status: 'ended', ending: 'broke', phase: 'over' }), // ran out of money in month 8
    co(4, 0, { mi: 14, phase: 'hq', miU: 5 }), // into year two and played today
  ];
  const t = stopTable(rows, 7, NOW);
  assert.equal(t.companies, 6);
  assert.deepEqual(reached(t.months), { 'Started a company': 6, 'Finished month 1': 3, 'Finished month 2': 3, 'Finished month 3': 2, 'Finished month 6': 2, 'Finished year 1': 1, 'Finished year 2': 0, 'Finished year 3': 0, 'Finished year 5': 0, 'Finished year 10': 0 });
  assert.deepEqual(t.monthDrop, { from: 'Started a company', to: 'Finished month 1', stopped: 3, reached: 6, pct: 50 });
  assert.deepEqual([t.playing, t.quiet, t.ended], [1, 4, 1]);
});

test('a company still being played has not stopped: it is shown apart and never makes a drop', () => {
  const t = stopTable([co(1, 0), co(1, 0.5), co(2, 1, { mi: 1 })], 7, NOW);
  assert.deepEqual([t.companies, t.playing, t.quiet, t.ended], [3, 3, 0, 0]);
  assert.equal(t.months[0].playing, 2);
  assert.equal(t.months[0].stopped, 0);
  assert.equal(t.monthDrop, null);
  // the same companies, a few days on with nobody opening them: now they have stopped
  const later = stopTable([co(1, 0), co(1, 0.5), co(2, 1, { mi: 1 })], 7, NOW + (QUIET_DAYS + 1) * DAY);
  assert.deepEqual([later.playing, later.quiet, later.monthDrop?.stopped], [0, 3, 2]);
});

test('stages: garage, campus and each funding stage; an ended company still counts for the campus it reached', () => {
  const rows = [
    co(20, 19), // garage only
    co(20, 18, { mi: 6, phase: 'hq', miU: 5 }), // campus, no round
    co(20, 15, { mi: 9, phase: 'over', miU: 4, status: 'ended', ending: 'burnout' }), // ended on the campus: phase says 'over', miU remembers
    co(20, 12, { mi: 5, phase: 'over', status: 'ended', ending: 'broke' }), // ended in the garage
    co(20, 0, { mi: 30, phase: 'hq', miU: 5, goal: 2 }), // Series A, playing
    co(20, 9, { mi: 70, phase: 'hq', miU: 5, goal: 4 }), // Series C
  ];
  const t = stopTable(rows, 30, NOW);
  assert.deepEqual(reached(t.stages), { 'Started in the garage': 6, 'Moved to the campus': 4, 'Passed the seed stage': 2, 'Passed Series A': 2, 'Passed Series B': 1, 'Passed Series C': 1 });
  assert.deepEqual(t.stageDrop, { from: 'Started in the garage', to: 'Moved to the campus', stopped: 2, reached: 6, pct: 33 });
  assert.equal(t.stages[3].playing, 1, 'the Series A company is still going');
});

test('a listed company: counted as listed whether it trades today, was handed over listed, or passed the main-board stage', () => {
  const rows = [
    co(25, 1, { mi: 80, phase: 'hq', miU: 5, goal: 3, listed: true }), // on the smaller board before Series C
    co(25, 9, { mi: 110, phase: 'over', miU: 5, goal: 5, listed: true, status: 'ended', ending: 'ipo' }),
    co(25, 9, { mi: 100, phase: 'hq', miU: 5, goal: 5, listed: false }), // listed, then taken private again
    co(25, 9, { mi: 40, phase: 'hq', miU: 5, goal: 2 }),
  ];
  const t = stopTable(rows, 30, NOW);
  assert.equal(t.listed, 3);
  assert.equal(t.stages[t.stages.length - 1].reached, 2, 'Series C is the top of the ladder; a main-board listing is past it');
  assert.deepEqual(t.endings, [{ key: 'ipo', label: 'Stepped down from a listed company', n: 1 }]);
});

test('endings: each kind is counted, the commonest first, and an ending the page has no name for is still shown', () => {
  const end = (ending: string) => co(10, 8, { status: 'ended', ending, phase: 'over', mi: 4 });
  const t = stopTable([end('broke'), end('broke'), end('acq'), end('abandoned'), end('abandoned'), end('abandoned'), end('season'), end('meteor'), co(10, 9)], 30, NOW);
  assert.deepEqual(t.endings.map((e) => [e.key, e.n]), [['abandoned', 3], ['broke', 2], ['acq', 1], ['meteor', 1], ['season', 1]]);
  assert.ok(t.endings.every((e) => !/win|won/i.test(e.label)), 'an ending is not called a win: the few fields read cannot tell');
  assert.equal(t.endings.find((e) => e.key === 'meteor')!.label, 'Other (meteor)');
  assert.equal(t.ended, 8);
  assert.equal(t.endings.reduce((a, e) => a + e.n, 0), t.ended);
});

test('very old companies are outside the window: the same rows give a 7-day and a 30-day table', () => {
  const rows = [co(2, 2), co(6.9, 6), co(7.1, 7, { mi: 3 }), co(29, 20, { mi: 12 }), co(31, 30, { mi: 50 }), co(400, 380, { mi: 120, status: 'ended', ending: 'ipo', listed: true })];
  const week = stopTable(rows, 7, NOW), month = stopTable(rows, 30, NOW);
  assert.deepEqual([week.companies, month.companies], [2, 4]);
  assert.deepEqual([week.listed, month.listed, month.endings.length], [0, 0, 0]);
  assert.equal(month.months.find((s) => s.label === 'Finished year 1')!.reached, 1);
  assert.equal(month.months.find((s) => s.label === 'Finished year 2')!.reached, 0);
});

test('odd rows do not break the page: a missing month counts as month 0 and is reported, a row with no date is left out', () => {
  const rows = [co(3, 3, { mi: undefined }), co(3, 3, { mi: 'x' }), co(3, 3, { mi: -4 }), co(3, 3, { mi: '6', goal: '1' }), co(3, 3, { mi: 2.9 }), { ...co(3, 3), created_at: 'not a date' }, { created_at: ago(1) }];
  const t = stopTable(rows, 7, NOW);
  assert.equal(t.companies, 6);
  assert.equal(t.unreadable, 4, 'three bad months and one row with no state at all');
  assert.equal(t.months.find((s) => s.label === 'Finished month 6')!.reached, 1, 'a number sent as text still counts');
  assert.equal(t.months.find((s) => s.label === 'Finished month 2')!.reached, 2);
  assert.equal(t.stages[2].reached, 1);
  for (const s of [...t.months, ...t.stages]) assert.ok(s.stopped + s.playing <= s.reached);
  assert.equal(t.months.reduce((a, s) => a + s.stopped + s.playing, 0), t.companies, 'every company is in exactly one row as its furthest point');
});

/* ---------- the reader ---------- */

/** A pretend Supabase client: remembers every query and answers it from `all` (date range, newest-first order, range, limit, count). */
type Call = { cols: string; opts: any; gte?: string; lt?: string; limit?: number; order?: any; range?: [number, number] };
function fakeDb(all: StopRow[], o: { maxRows?: number; count?: boolean; fail?: (q: Call) => string | { message: string; code: string } | null; boom?: boolean } = {}) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      assert.equal(table, 'games');
      const q: Call = { cols: '', opts: undefined };
      calls.push(q);
      const b: any = {
        select(cols: string, opts: any) { q.cols = cols; q.opts = opts; return b; },
        gte(_c: string, v: string) { q.gte = v; return b; },
        lt(_c: string, v: string) { q.lt = v; return b; },
        order(c: string, how: any) { q.order = [c, how]; return b; },
        range(a: number, z: number) { q.range = [a, z]; return b; },
        limit(n: number) { q.limit = n; return b; },
        then(ok: any, no: any) {
          return Promise.resolve().then(() => {
            if (o.boom) throw new Error('The operation was aborted due to timeout');
            const msg = o.fail?.(q);
            if (msg) return { data: null, error: typeof msg === 'string' ? { message: msg } : msg };
            let hit = all.filter((r) => r.created_at >= q.gte! && (!q.lt || r.created_at < q.lt));
            const count = o.count === false || !q.opts?.count ? null : hit.length;
            if (q.opts?.head) return { data: null, error: null, count };
            if (q.order) hit = [...hit].sort((a, z) => (a.created_at < z.created_at ? 1 : -1));
            if (q.range) hit = hit.slice(q.range[0], q.range[1] + 1);
            return { data: hit.slice(0, Math.min(q.limit ?? 1e9, o.maxRows ?? 1000)), error: null, count };
          }).then(ok, no);
        },
      };
      return b;
    },
  };
  return { db, calls };
}
const many = (n: number, withinDays = 29) => Array.from({ length: n }, (_, i) => co((withinDays * (i + 0.5)) / n, 0, { mi: i % 5 }));
const wantsState = (c: Call) => c.cols.includes('state');

test('the reader asks for a few fields of the last 30 days, never the whole saved company and never who owns it', async () => {
  const { db, calls } = fakeDb([...many(40), co(45, 44)]);
  const got = await loadStopRows(db, NOW);
  assert.deepEqual([got.rows.length, got.total, got.capped, got.short, got.error], [40, 40, false, false, null]);
  assert.equal(calls.length, 2, 'a count, then one read');
  assert.deepEqual([calls[0].cols, calls[0].opts, calls[0].gte], ['created_at', { count: 'exact', head: true }, ago(30)]);
  assert.deepEqual([calls[1].cols, calls[1].gte, calls[1].lt, calls[1].limit], [STOP_FIELDS, ago(30), undefined, 1000]);
  const cols = STOP_FIELDS.split(',');
  assert.ok(!cols.includes('state') && !cols.includes('*'), 'the whole state is never selected');
  assert.ok(cols.every((c) => !/user|email|name|company|\bid\b|ip|device/i.test(c)), 'nothing that says whose company it is');
  assert.equal(got.oldest, [...got.rows].sort((a, z) => (a.created_at < z.created_at ? -1 : 1))[0].created_at);
});

test('the saved state is only read inside a date range known to hold one page: never sorted, never for the whole month', async () => {
  const all = many(2600);
  const { db, calls } = fakeDb(all);
  const a = await loadStopRows(db, NOW);
  assert.deepEqual([a.rows.length, a.total, a.capped, a.short], [2600, 2600, false, false]);
  assert.equal(new Set(a.rows.map((r) => r.created_at)).size, 2600, 'every company once');
  const edges = calls.filter((c) => c.range), reads = calls.filter(wantsState);
  assert.deepEqual(edges.map((c) => [c.cols, c.range, !!c.order]), [['created_at', [999, 999], true], ['created_at', [1999, 1999], true]], 'the page ends are found without touching the state');
  assert.equal(reads.length, 3);
  for (const c of reads) {
    assert.equal(c.order, undefined, 'a sorted read would unpack every state in the window before cutting to the limit');
    assert.ok(all.filter((r) => r.created_at >= c.gte! && (!c.lt || r.created_at < c.lt)).length <= 1000, 'one page of states at most per read');
  }
  assert.equal(calls.length, 6);
});

test('more companies than the cap: the newest are read, and the page is told how far back they reach', async () => {
  const all = many(2600);
  const { db, calls } = fakeDb(all);
  const b = await loadStopRows(db, NOW, 30, 1500);
  assert.deepEqual([b.rows.length, b.total, b.capped, b.short], [1500, 2600, true, false]);
  const newest = [...all].sort((a, z) => (a.created_at < z.created_at ? 1 : -1)).slice(0, 1500);
  assert.deepEqual(new Set(b.rows.map((r) => r.created_at)), new Set(newest.map((r) => r.created_at)), 'exactly the newest 1,500');
  assert.equal(b.oldest, newest[1499].created_at);
  assert.equal(calls.filter(wantsState).length, 2);
  // the default cap
  const big = await loadStopRows(fakeDb(many(7000)).db, NOW);
  assert.deepEqual([big.rows.length, big.total, big.capped], [3000, 7000, true]);
});

test('a database that will not count, or that hands back fewer rows than a page, is noticed', async () => {
  // no count: the page ends are asked for anyway, and past the end of the table is simply empty
  const blind = fakeDb(many(1200), { count: false });
  const d = await loadStopRows(blind.db, NOW);
  assert.deepEqual([d.rows.length, d.total, d.capped, d.short], [1200, null, false, false]);
  const e = await loadStopRows(fakeDb(many(4000), { count: false }).db, NOW);
  assert.deepEqual([e.rows.length, e.total, e.capped], [3000, null, true]);
  // some versions answer "range not satisfiable" instead of an empty list
  const past = (q: Call) => !!q.range && q.range[0] > 1199;
  const strict = await loadStopRows(fakeDb(many(1200), { count: false, fail: (q) => (past(q) ? { message: 'Requested range not satisfiable', code: 'PGRST103' } : null) }).db, NOW);
  assert.deepEqual([strict.rows.length, strict.error, strict.capped], [1200, null, false]);
  const broken = await loadStopRows(fakeDb(many(1200), { count: false, fail: (q) => (past(q) ? 'permission denied for table games' : null) }).db, NOW);
  assert.equal(broken.error, 'permission denied for table games', 'any other error is still an error');
  // the project's row limit is below a page: the tables would be a sample, so the page must say so
  const small = await loadStopRows(fakeDb(many(700), { maxRows: 300 }).db, NOW);
  assert.deepEqual([small.rows.length, small.total, small.short, small.capped], [300, 700, true, false]);
});

test('a failed read never throws: the page gets the reason, and whatever was read', async () => {
  const first = await loadStopRows(fakeDb(many(10), { fail: () => 'column games.listed does not exist' }).db, NOW);
  assert.deepEqual([first.rows.length, first.error, first.capped, first.short, first.oldest], [0, 'column games.listed does not exist', false, false, null]);
  // the count works, one of the page reads fails
  let n = 0;
  const second = await loadStopRows(fakeDb(many(2500), { fail: (q) => (wantsState(q) && ++n === 2 ? 'canceling statement due to statement timeout' : null) }).db, NOW);
  assert.deepEqual([second.rows.length, second.error, second.total, second.capped, second.short], [1500, 'canceling statement due to statement timeout', 2500, false, false]);
  const thrown = await loadStopRows(fakeDb(many(10), { boom: true }).db, NOW);
  assert.deepEqual([thrown.rows.length, thrown.error], [0, 'The operation was aborted due to timeout']);
  // an error with no words (a failed count has no body to carry them) is still an error, never "no companies"
  const mute = await loadStopRows(fakeDb(many(10), { fail: (q) => (q.opts?.head ? { message: '', code: '' } : null) }).db, NOW);
  assert.deepEqual([mute.rows.length, mute.error], [0, 'the database gave no reason']);
  // and the table for nothing is still a table
  assert.equal(stopTable(first.rows, 30, NOW).companies, 0);
});

test('no rows: an empty answer is not an error', async () => {
  const got = await loadStopRows(fakeDb([]).db, NOW);
  assert.deepEqual(got, { rows: [], total: 0, capped: false, short: false, oldest: null, error: null });
});

/* ---------- the page ---------- */

test('the page is for the owner only: the check comes before anything is read, the same one /admin/market uses', () => {
  const src = fs.readFileSync(new URL('../app/admin/stops/page.tsx', import.meta.url), 'utf8');
  const market = fs.readFileSync(new URL('../app/admin/market/page.tsx', import.meta.url), 'utf8');
  const guard = 'if (!(await requireAdmin())) notFound();';
  assert.ok(market.includes(guard), 'the market page still guards this way');
  assert.ok(src.includes("import { requireAdmin } from '@/lib/game/admin';"));
  const at = src.indexOf(guard);
  assert.ok(at > 0 && at < src.indexOf('adminClient()') && at < src.indexOf('loadStopRows('), 'nobody else gets as far as the database');
  assert.match(src, /robots: \{ index: false \}/);
  assert.ok(!/user_id|display_name|profiles|scores/.test(src), 'the page reads companies as totals, never a person');
});
