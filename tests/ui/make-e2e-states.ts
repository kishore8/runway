// End-to-end screen test, step 1: saved companies at every stage a player can be in, taken from real bot games, so the
// browser run (tests/ui/render.py) can open every screen with real data behind it.
//   node --experimental-strip-types --import ./tests/setup.ts tests/ui/make-e2e-states.ts OUTDIR
import { writeFileSync } from 'node:fs';
import { play } from '../sim.ts';
import * as E from '../../lib/engine/core.ts';

const out = process.argv[2] || '/tmp/e2e', X = E as any, got: Record<string, any> = {};
const clone = (s: any) => JSON.parse(JSON.stringify(s));
const free = (s: any) => !s.pending;
const WANT: Record<string, (s: any) => boolean> = {
  g_card: (s) => s.phase === 'garage' && !s.out && free(s) && s.mi >= 2,
  g_report: (s) => s.phase === 'garage' && !!s.out && free(s) && s.mi >= 2,
  hq_early: (s) => s.phase === 'hq' && free(s) && (s.goal || 0) <= 1 && (s.mi - (s.miU || 0)) >= 2,
  hq_mid: (s) => s.phase === 'hq' && free(s) && s.goal === 3 && !s.fr,
  hq_reach: (s) => s.phase === 'hq' && !!s.fr && !s.fr.dd && (s.fr.inv || []).some((x: any) => x && x.st === 'new') && free(s),
  hq_raise: (s) => s.phase === 'hq' && !!s.fr && (s.fr.sheets || []).length > 0 && free(s),
  hq_loan: (s) => s.phase === 'hq' && (s.loans || []).length > 0 && free(s),
  hq_cities: (s) => s.phase === 'hq' && (s.cities || []).length >= 3 && free(s),
  hq_group: (s) => s.phase === 'hq' && (s.divs || []).length >= 1 && free(s),
  hq_abroad: (s) => s.phase === 'hq' && Object.values(s.abroad || {}).some((x: any) => x && x.live) && free(s),
  hq_exit: (s) => s.phase === 'hq' && !!s.exit && (s.exit.offers || []).some((o: any) => o.st === 'open') ,
  hq_chain: (s) => s.phase === 'hq' && Object.values(s.chain || {}).filter((c: any) => c && c.o != null).length >= 3 && free(s),
  hq_agents: (s) => s.phase === 'hq' && !!s.agents && free(s),
  hq_late: (s) => s.phase === 'hq' && free(s) && s.goal >= 4 && !s.listed && s.mi >= 60,
  listed: (s) => s.phase === 'hq' && !!s.listed && free(s) && (s.qn || 0) >= 2,
};
const jobs: [number, string, string][] = [[31, 'diligent', 'saas'], [32, 'diligent', 'qcom'], [33, 'diligent', 'coffee'], [34, 'diligent', 'upi'], [35, 'risky', 'skincare'], [36, 'risky', 'food'], [37, 'lazy', 'edtech'], [38, 'diligent', 'health'], [39, 'risky', 'saas'], [40, 'diligent', 'chips'], [41, 'lazy', 'qcom'], [42, 'lazy', 'shoes'], [43, 'risky', 'ev'], [44, 'lazy', 'food']];
for (const [seed, style, sec] of jobs) {
  const r: any = play(seed, style as any, sec, 'Bengaluru', 2026, 'in', undefined, { onStep: (s: any) => {
    for (const k in WANT) if (!got[k]) { try { if (WANT[k](s)) got[k] = clone(s); } catch { /* next */ } }
    const p = s.pending; if (p && p.k) { const key = 'p_' + String(p.k).replace(/[^a-z0-9]/gi, ''); if (!got[key]) got[key] = clone(s); }
  } });
  const key = 'over_' + r.end; if (r.state && r.state.phase === 'over' && !got[key]) got[key] = clone(r.state);
}
/* stages the bots never reach are made by taking the actions a player would, on a rich company */
const rich = got.hq_late || got.listed || got.hq_mid;
const drive = (name: string, base: any, acts: any[], ok: (s: any) => boolean) => { if (got[name] || !base) return; let s = clone(base), now = (s.ts || 1.9e12) + 1000; s.cash = Math.max(s.cash, 5e9);
  for (const a of acts) { const r: any = E.act(s, a, now += 1500); s = r.state; if (s.pending && a.type !== 'ev') { const d: any = E.act(s, { type: 'dismiss', t: String(s.pending.k).slice(0, 10) }, now += 500); s = d.state; } }
  if (ok(s)) got[name] = s; else console.log('could not make', name); };
if (rich) {
  X.bindView(clone(rich)); const G = X.groupInfo(clone(rich));
  drive('hq_group', rich, [{ type: 'venture', sector: 'coffee', name: 'Second Co' }, ...(G.offers[0] ? [{ type: 'acquire', id: G.offers[0].id }] : [])], (s) => (s.divs || []).length >= 1);
  drive('hq_agents', rich, [{ type: 'aiTeam', r: 'sup', v: 2 }, { type: 'aiTeam', r: 'eng', v: 2 }], (s) => !!s.aiTools || !!s.agents);
  // abroad: open a country, then mark its set-up as finished (the four filings take months of game time)
  if (!got.hq_abroad) { let t = clone(rich); t.cash = Math.max(t.cash, 5e9); const r: any = E.act(t, { type: 'abroad', id: 'us' }, (t.ts || 1.9e12) + 1000); t = r.state; if (t.pending) t = (E.act(t, { type: 'dismiss', t: String(t.pending.k).slice(0, 10) }, (t.ts || 1.9e12) + 2000) as any).state;
    const ab = t.abroad || {}, k = Object.keys(ab)[0]; if (k) { ab[k].live = 1; ab[k].step = 4; ab[k].due = 0; ab[k].users = Math.max(ab[k].users || 0, 800); t.pending = null; got.hq_abroad = t; } else console.log('could not make hq_abroad', r.error || ''); }
  drive('hq_exit', rich, [{ type: 'exitOpen' }], (s) => !!s.exit);
}
// stages that need a little more than the bots reach: personal money to invest, and a country still being set up
if (got.listed && !got.listed_rich) got.listed_rich = { ...clone(got.listed), pcash: 5e8 };
if (got.hq_abroad && !got.hq_abroad_setup) { const t = clone(got.hq_abroad), ab = t.abroad || {}, x: any = Array.isArray(ab) ? ab[0] : Object.values(ab)[0]; if (x) { x.live = 0; x.step = 1; x.due = 0; got.hq_abroad_setup = t; } }
for (const [k, v] of Object.entries(got)) writeFileSync(`${out}/e_${k}.json`, JSON.stringify(v));
console.log('saved', Object.keys(got).sort().join(' '));
console.log('missing', Object.keys(WANT).filter((k) => !got[k]).join(' ') || 'none');
