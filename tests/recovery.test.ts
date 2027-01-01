// A phone that dies, a tab that closes, a server that restarts: the company is reloaded from its save and goes on as if
// nothing had happened. Played twice with the same player, once straight through and once saved and reloaded at every step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { play } from './sim.ts';
const run = (seed: number, sector: string, reload: boolean) => {
  let steps = 0, end: any = null;
  play(seed, 'diligent', sector, 'Pune', 2026, 'in', undefined, {
    maxMi: 30,
    onStep: (s: any) => { steps++; if (reload) { const c = JSON.parse(JSON.stringify(s)); for (const k of Object.keys(s)) delete s[k]; Object.assign(s, c); } end = JSON.stringify({ mi: s.mi, cash: s.cash, users: s.users, morale: s.morale, hype: s.hype, own: s.own, b: s.b, ppl: s.ppl, rival: s.rival, phase: s.phase, end: s.end, led: (s.led || []).length }); },
  } as any);
  return { steps, end };
};
test('saved and reloaded at every step, the company is the same one', () => {
  for (const [seed, sector] of [[3, 'saas'], [8, 'coffee'], [12, 'qcom']] as const) { const a = run(seed, sector, false), b = run(seed, sector, true); assert.ok(a.steps > 100, String(a.steps)); assert.equal(b.end, a.end, sector); assert.equal(b.steps, a.steps); }
});
test('the load script can only ever reach a database it made itself', () => {
  const sh = readFileSync(new URL('../scripts/load/run.sh', import.meta.url), 'utf8'); assert.match(sh, /export PGHOST=\$DIR /); assert.match(sh, /listen_addresses=''/); assert.match(sh, /unset PGPASSWORD PGHOSTADDR PGSERVICE DATABASE_URL/); assert.doesNotMatch(sh, /supabase\.co|https?:|\$\{?(DATABASE_URL|SUPABASE)/); assert.ok(sh.indexOf('export PGHOST') < sh.indexOf('psql '));
});
