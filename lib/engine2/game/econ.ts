// Derived numbers every system and the UI agree on. Pure functions of state.
import { SECTORS } from './data/sectors.ts';
import { ROLES, ROLE_IDS, SEAT_RENT, FOUNDER_LIVING } from './data/roles.ts';
import type { GameState } from './state.ts';

export const sectorOf = (s: GameState) => SECTORS[s.sector];
export const headcount = (s: GameState) => ROLE_IDS.reduce((a, r) => a + s.team.n[r], 0);
export const price = (s: GameState) => Math.round(sectorOf(s).price * s.market.priceX);
export const revenue = (s: GameState) => (s.launched ? s.market.users * price(s) : 0);
/** Gross margin after operations staff: each ops person trims serving costs, with diminishing returns. */
export const grossMargin = (s: GameState) => { const g = sectorOf(s).gm; return Math.min(0.92, g + (1 - g) * 0.25 * (1 - Math.exp(-s.team.n.ops / 3))); };
export const payroll = (s: GameState) => ROLE_IDS.reduce((a, r) => a + s.team.n[r] * ROLES[r].pay, 0) + (s.registered ? FOUNDER_LIVING * (s.cofounder ? 2 : 1) : 0);
export const rent = (s: GameState) => { const h = headcount(s) + 1 + (s.cofounder ? 1 : 0); return h > 3 ? h * SEAT_RENT : 0; };
/** Monthly costs before tax. In the garage the founder's living costs come out of savings. */
export const costs = (s: GameState) => revenue(s) * (1 - grossMargin(s)) + payroll(s) + rent(s) + s.market.marketing + (s.registered ? 0 : FOUNDER_LIVING);
export const net = (s: GameState) => revenue(s) - costs(s);
/** Months of cash left at today's burn; 99 when the company makes money. */
export const runway = (s: GameState) => { const n = net(s); return n >= 0 ? 99 : Math.max(0, Math.min(98, s.cash / -n)); }; // 99 means profitable
/** Share of customers support can look after (1 = everyone). The founder covers the first few. */
export const supportCover = (s: GameState) => { const u = s.market.users; if (!u) return 1; const S = sectorOf(s); return Math.min(1, (s.team.n.support * S.perSupport + S.perSupport * 0.3) / u); };
/** How full the product is: customers per engineer against what one engineer can carry. */
export const load = (s: GameState) => { const S = sectorOf(s); return s.market.users / Math.max(S.perEng * 0.25, s.team.n.eng * S.perEng); };
/** Revenue growth last month. */
export const growth = (s: GameState) => { const b = s.books, n = b.length; if (n < 2 || b[n - 2].revenue <= 0) return 0; return b[n - 1].revenue / b[n - 2].revenue - 1; };
/** What the company is worth, for league and season tables: cash plus about six times yearly revenue. */
export const worth = (s: GameState) => Math.max(0, Math.round(Math.max(0, s.cash) + revenue(s) * 12 * 6));
/** Months until cash runs out if the recent trend in monthly profit continues (99 = never). */
export function trendRunway(s: GameState) {
  const b = s.books.slice(-4);
  if (b.length < 3) return runway(s);
  const nets = b.map((x) => x.net), slope = (nets[nets.length - 1] - nets[0]) / (nets.length - 1);
  let cash = s.cash, n = net(s);
  for (let m = 1; m <= 36; m++) { n += slope; cash += n; if (cash < 0) return m; }
  return 99;
}
