// Private league scoring. Pure: no database, so it can be tested directly.
//
// Weekly table: ranked by how much each company's value grew since Monday (UTC), as a percentage,
// so a small company can beat a big one. Season table: ranked by company value this quarter.

export const LEAGUE_LIMITS = { maxMembers: 50, maxLeagues: 10, maxOwned: 5, nameMin: 3, nameMax: 30 } as const;

/** Codes avoid look-alike characters (no I, O, 0 or 1) so they are easy to read out. */
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeCode(randomBytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_CHARS[randomBytes[i] % CODE_CHARS.length];
  return s;
}

export function cleanCode(raw: unknown): string | null {
  const c = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-HJ-NP-Z2-9]{6}$/.test(c) ? c : null;
}

/** Monday (UTC) of the week containing `d`, as YYYY-MM-DD. */
export function weekOf(d = new Date()): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
}

/** Milliseconds until the next Monday 00:00 UTC. */
export function msToWeekEnd(d = new Date()): number {
  const start = new Date(weekOf(d) + 'T00:00:00Z').getTime();
  return start + 7 * 864e5 - d.getTime();
}

export interface MemberRow {
  user_id: string;
  display_name: string;
  company: string | null;
  country: string | null;
  city: string | null;
  sector: string | null;
  value: number | string | null;
  week_start: number | string | null;
  prev_start: number | string | null;
  joined_at: string;
}

export interface Standing {
  me: boolean;
  name: string;
  company: string | null;
  country: string | null;
  city: string | null;
  /** Company value this season, in game units (comparable across countries). Null if not on campus yet. */
  value: number | null;
  /** Growth since Monday as a fraction (0.12 = +12%), null if there's nothing to compare. */
  week: number | null;
}

const num = (v: number | string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v));

function growth(from: number | null, to: number | null): number | null {
  if (from === null || to === null || from <= 0) return null;
  return Math.round(((to - from) / from) * 10000) / 10000;
}

export function standings(rows: MemberRow[], meId: string) {
  const list: (Standing & { last: number | null; joined: string })[] = rows.map((r) => {
    const value = num(r.value), ws = num(r.week_start), ps = num(r.prev_start);
    // No row for this week means the company hasn't changed since Monday.
    const week = value === null ? null : ws === null ? 0 : growth(ws, value);
    // Last week ended where this week started (or at today's value if they haven't played since).
    const last = growth(ps, ws ?? value);
    return { me: r.user_id === meId, name: r.display_name, company: r.company, country: r.country, city: r.city, value, week, last, joined: r.joined_at };
  });

  const byWeek = [...list].sort((a, b) =>
    (b.week ?? -Infinity) - (a.week ?? -Infinity) || (b.value ?? -1) - (a.value ?? -1) || a.joined.localeCompare(b.joined));
  const bySeason = [...list].sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.joined.localeCompare(b.joined));
  const lastBest = list.filter((x) => x.last !== null).sort((a, b) => (b.last as number) - (a.last as number))[0];

  const strip = ({ last, joined, ...s }: (typeof list)[number]): Standing => s;
  return {
    week: byWeek.map(strip),
    season: bySeason.map(strip),
    lastWinner: lastBest && (lastBest.last as number) > 0 ? { name: lastBest.name, company: lastBest.company, growth: lastBest.last as number } : null,
  };
}
