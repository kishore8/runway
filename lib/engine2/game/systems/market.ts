// Customers: who comes, who leaves, what they pay, and the rival who wants them.
import type { System } from '../../kernel/registry.ts';
import type { GameState } from '../state.ts';
import { sectorOf, supportCover } from '../econ.ts';

/** Customers paid marketing brings this month. CAC rises as you saturate the market and with a strong rival. */
/** Product-market fit, hidden from the founder: most ideas fit their market poorly. 1 is a decent fit.
 *  Drawn once at launch, log-normal: about a quarter of ideas fit well, a few fit superbly. */
export function drawFit(u1: number, u2: number) {
  const z = Math.sqrt(-2 * Math.log(Math.max(1e-9, u1))) * Math.cos(2 * Math.PI * u2);
  return Math.exp(-0.45 + 0.6 * z);
}
const fitOf = (s: GameState) => s.market.fit || 1;

export function paidNew(s: GameState) {
  const S = sectorOf(s), m = s.market, q = s.product.quality / 100;
  // the cheapest customers come first; more money in a month buys pricier ones (channel saturation)
  const sat = (1 + 3 * (m.users / S.market)) * (1 + m.marketing / (S.cac * 400)) ** 0.45 / Math.sqrt(fitOf(s));
  const growthTeam = 1 + 0.25 * Math.min(4, s.team.n.growth);
  const cac = S.cac * sat * (1.4 - q * 0.6) * (1 + m.rival) * m.cacX * (m.priceX ** 1.2) / growthTeam;
  return m.marketing / cac;
}
export function organicNew(s: GameState) {
  const S = sectorOf(s), m = s.market, q = s.product.quality / 100, room = Math.max(0, 1 - m.users / S.market);
  return (m.users * S.viral * fitOf(s) * q * q * (0.7 + m.hype / 100) / (m.priceX ** 1.5) + 15 * q * (m.hype / 30)) * room * (1 - m.rival * 0.5);
}
export function churnRate(s: GameState) {
  const S = sectorOf(s), m = s.market, q = s.product.quality / 100, sc = supportCover(s);
  return Math.min(0.5, S.churn * (1.5 - q * 0.8) / fitOf(s) ** 0.8 * (1 + (1 - sc) * 0.9) * (m.priceX ** 1.3) * m.churnX + m.churnMo);
}

export const market: System = {
  id: 'market',
  actions: {
    price(ctx, a) {
      const s = ctx.state as GameState, x = Number(a.x);
      if (!(x >= 0.5 && x <= 2)) return 'price must be between half and double the usual';
      s.market.priceX = Math.round(x * 100) / 100;
    },
    marketing(ctx, a) {
      const s = ctx.state as GameState, n = Number(a.amount);
      if (!(n >= 0) || n > 1e9) return 'marketing budget out of range';
      if (!s.launched && n > 0) return 'launch first';
      const prev = s.market.marketing;
      s.market.marketing = Math.round(n);
      ctx.emit({ t: 'market.budget', prev, now: s.market.marketing });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState, m = s.market, r = ctx.rng('market');
    if (s.launched && !s.market.fit) s.market.fit = drawFit(r.next(), r.next());
    if (s.launched) {
      const noise = 0.85 + r.next() * 0.3;
      const gain = (paidNew(s) + organicNew(s)) * noise, lost = m.users * churnRate(s);
      m.users = Math.max(0, Math.round(m.users + gain - lost));
    }
    // rivals get stronger over time, faster when you are small and slow
    const S = sectorOf(s);
    m.rival = Math.max(0.05, Math.min(0.9, m.rival + 0.004 + r.next() * 0.008 - (m.users / S.market) * 0.02));
    m.hype += (15 - m.hype) * 0.12;
    m.churnMo = 0;
    for (const k of ['cacX', 'churnX'] as const) m[k] += (1 - m[k]) * 0.25; // shocks wear off
  },
};
