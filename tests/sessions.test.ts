import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';
import { play } from './sim.ts';

/* Plays whole games the way the browser does: instant guesses for quick actions, the state saved to
   and loaded from the database after every action, and the player leaving and coming back hours
   later. Fails on anything a player would hit: a popup that can't be closed, a click the browser
   drops, a guess that disagrees with the server, numbers that aren't numbers, books that don't add
   up, or a game that stops making progress. */
const COUNTRIES = ['in', 'us', 'uk', 'sg', 'ae', 'ng'];
const CITY: Record<string, string> = {};

function badNumbers(o: any, path = '', out: string[] = []) {
  if (out.length > 5) return out;
  if (typeof o === 'number' && !Number.isFinite(o)) out.push(path);
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) badNumbers(o[k], path + '.' + k, out);
  return out;
}

test('full games through the browser path, across countries and business types', () => {
  const problems: string[] = [];
  const sectors = E.SECTORS.map((s: any) => s.id);
  let games = 0;
  for (let n = 0; n < 18; n++) {
    const country = COUNTRIES[n % COUNTRIES.length];
    const { state: probe } = E.newGame({ name: 'x', co: 'x', city: 'Pune', sector: 'saas', year: 2026, seed: 1, now: 1, country } as any);
    const city = CITY[country] || (CITY[country] = probe.city);
    const sector = sectors[(n * 5) % sectors.length];
    const seen = new Set<string>();
    const report = (kind: string, msg: string) => { const key = kind + msg.slice(0, 60); if (!seen.has(key)) { seen.add(key); problems.push(`[${country} ${sector} #${n}] ${kind}: ${msg}`); } };
    const lastMonths = new Set<string>();
    const sink = (v: any) => {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const s = JSON.stringify(v);
        if (/\bNaN\b|undefined|\[object Object\]/.test(s)) report('bad text', s.slice(0, 140));
      }
    };
    const r = play(5000 + n, (['diligent', 'lazy', 'risky'] as const)[n % 3], sector, city, 2026, country, sink, { client: true, gaps: true, report });
    games++;
    const st: any = r.state;
    const bad = badNumbers(st);
    if (bad.length) report('not a number', bad.join(', '));
    // 'long' is a company still going after twelve game years; a timeout while working towards the IPO is the same thing
    if (r.end === 'STUCK' || (r.end === 'timeout' && !(r.goal >= 4))) report('stuck', r.stuckAt || r.end);
    for (const m of st.fin?.months || []) {
      if (m.start == null || lastMonths.has(m.m)) continue;
      lastMonths.add(m.m);
      const calc = m.start + m.rev - m.sal - m.ops + m.other - m.tax + m.fund - m.debt;
      if (Math.abs(calc - m.end) > 2) report('books', `${m.m}: ${Math.round(calc)} vs ${m.end}`);
    }
    E.bindView(st);
    if (st.phase === 'hq' && !Number.isInteger(E.defense())) report('not whole', 'defence ' + E.defense());
  }
  assert.equal(games, 18);
  assert.deepEqual(problems, [], problems.join('\n'));
});
