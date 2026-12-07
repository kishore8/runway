// Bots that play the fresh engine, for balance checks. Run: node --experimental-strip-types tests/v2/sim.ts [games]
import * as G from '../../lib/engine2/game/api.ts';
import type { GameState } from '../../lib/engine2/game/state.ts';
import type { SectorId } from '../../lib/engine2/game/data/sectors.ts';

export type Style = 'careful' | 'lazy' | 'risky';
const SECT: SectorId[] = ['saas', 'fintech', 'market', 'd2c', 'edtech', 'health'];

function tryAct(s: GameState, a: any) { const r = G.act(s, a); return r.error ? s : r.state; }

/** One bot turn between months. */
export function botTurn(s: GameState, style: Style): GameState {
  if (s.pending) {
    const c = s.pending.choices;
    const i = style === 'risky' ? c.findIndex((x) => x.odds != null) : style === 'lazy' ? c.length - 1 : c.findIndex((x) => x.odds == null && !(x.fx.cash && x.fx.cash < -s.cash * 0.3));
    s = tryAct(s, { type: 'decide', i: Math.max(0, i) });
  }
  if (!s.registered && (style !== 'lazy' || s.mi > 6) && s.product.quality > 15) s = tryAct(s, { type: 'register' });
  if (!s.launched) s = tryAct(s, { type: 'launch' });
  if (!s.launched || !s.registered) return s;
  const rev = G.revenue(s), rw = G.runway(s);
  if (style === 'lazy') { if (s.market.marketing === 0) s = tryAct(s, { type: 'marketing', amount: 20_000 }); return s; }
  const aim = style === 'risky' ? 0.9 : 0.45;
  const budget = Math.max(15_000, Math.round(rev * aim));
  s = tryAct(s, { type: 'marketing', amount: rw < (style === 'risky' ? 2 : 6) ? Math.round(budget * 0.3) : budget });
  if (G.load(s) > 0.6) s = tryAct(s, { type: 'hire', role: 'eng' });
  if (G.supportCover(s) < 0.9 && rw > 4) s = tryAct(s, { type: 'hire', role: 'support' });
  if (rev > 600_000 && s.team.n.growth < 2 && rw > 8) s = tryAct(s, { type: 'hire', role: 'growth' });
  if (s.market.users > 5000 && s.team.n.sec === 0 && rw > 8) s = tryAct(s, { type: 'hire', role: 'sec' });
  if (style === 'careful' && rw < 3 && s.team.n.growth > 0) s = tryAct(s, { type: 'fire', role: 'growth' });
  return s;
}

export function play(seed: number, style: Style, sector: SectorId, maxMonths = 180) {
  let s = G.newGame({ name: 'Bot', co: 'Botco', city: 'Bengaluru', sector, seed });
  for (let i = 0; i < maxMonths && s.phase !== 'over'; i++) {
    s = botTurn(s, style);
    if (s.pending) s = botTurn(s, style);
    s = G.month(s).state;
  }
  return s;
}

if (process.argv[1]?.endsWith('sim.ts')) {
  const n = Number(process.argv[2] || 30);
  const rows: any[] = [];
  for (let i = 0; i < n; i++) {
    const style = (['careful', 'lazy', 'risky'] as Style[])[i % 3], sector = SECT[i % SECT.length];
    const s = play(1000 + i, style, sector);
    rows.push({ style, sector, end: s.end?.kind || 'running', mi: s.mi, users: s.market.users, mrr: Math.round(G.revenue(s)), cash: Math.round(s.cash), q: Math.round(s.product.quality) });
  }
  for (const r of rows) console.log(JSON.stringify(r));
  const by = (k: string) => Object.entries(rows.reduce((a: any, r) => ((a[r[k]] = (a[r[k]] || 0) + 1), a), {}));
  console.log('ends', by('end'));
}
