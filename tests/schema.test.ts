import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/* The database only accepts values listed in its check constraints. If the code uses a value the
   migrations don't allow, the write fails in production only (that is how the speed-up ad broke).
   This compares the code with the final state of the migrations, without needing a database. */
const SQL = readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort().map((f) => readFileSync('supabase/migrations/' + f, 'utf8')).join('\n');

/** The allowed values in the last check on `column` for `table`, in migration order. */
function allowed(table: string, column: string): Set<string> {
  let last: string | null = null;
  // inline checks in create table, and later alter table ... add constraint ... check (...)
  const re = new RegExp(`(create table if not exists public\\.${table}[\\s\\S]*?${column} text not null check \\(${column} in \\(([^)]*)\\)\\))|(alter table public\\.${table} add constraint ${table}_${column}_check\\s+check \\(${column} in \\(([^)]*)\\)\\))`, 'g');
  for (const m of SQL.matchAll(re)) last = m[2] || m[4];
  assert.ok(last, `no check found for ${table}.${column}`);
  return new Set([...last!.matchAll(/'([^']+)'/g)].map((m) => m[1]));
}

test('every daily counter the code uses is allowed by the database', () => {
  const live = readFileSync('lib/game2/liveops.ts', 'utf8');
  const kinds = [...live.match(/export type AdKind = ([^;]+);/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const used = new Set<string>(kinds.map((k) => 'ad_' + k));
  for (const m of live.matchAll(/bump\(userId, '([a-z_]+)'(?!\s*\+)/g)) used.add(m[1]);
  const ok = allowed('daily_usage', 'kind');
  for (const k of used) assert.ok(ok.has(k), `daily_usage.kind '${k}' is used in code but not allowed by the migrations`);
  const tickets = allowed('ad_tickets', 'kind');
  for (const k of kinds) assert.ok(tickets.has(k), `ad_tickets.kind '${k}' is used in code but not allowed by the migrations`);
});

test('every ops event kind the code records is allowed by the database', () => {
  const src = readFileSync('lib/ops/track.ts', 'utf8');
  const kinds = [...src.match(/export type OpsKind = ([^;]+);/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const ok = allowed('ops_events', 'kind');
  for (const k of kinds) assert.ok(ok.has(k), `ops_events.kind '${k}' is not allowed by the migrations`);
});
