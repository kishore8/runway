/*
 * The numbers behind the company, read from the state and never changing it. The week simulation and the screens
 * both use these, so what the player sees is exactly what the game uses.
 */
import { SECTORS, type Sector, type ChainOption } from '../data/sectors.ts';
import { BUILDINGS, type BuildingId } from '../data/buildings.ts';
import { ROLES } from '../data/roles.ts';
import { FILINGS, MONTHLY, type FilingId } from '../data/filings.ts';
import { type GameState, active, countRole, isDone, clamp } from '../state.ts';
import { modOf } from './memory.ts';

export const sectorOf = (s: GameState): Sector => SECTORS[s.company.sector];

/** Customers the team can look after; above this, customers leave faster. The founder covers a small number alone. */
export function supportCap(s: GameState) {
  const per = SECTORS[s.company.sector].supportPer;
  return Math.round(per * (0.15 + countRole(s, 'ops') + 0.5 * countRole(s, 'lead')));
}

/** Buildings that are finished (the current level is complete). Under construction they still work at the level below. */
export function builtLevel(s: GameState, b: GameState['campus'][number]) {
  return b.readyWeek <= s.week ? b.level : b.level - 1;
}
export function levelOf(s: GameState, type: BuildingId) {
  return s.campus.filter((b) => b.type === type).reduce((n, b) => n + builtLevel(s, b), 0);
}

/** Desks available: the flat, coworking and office, whichever are built. */
export function desks(s: GameState) {
  let n = 0;
  for (const b of s.campus) {
    const lv = builtLevel(s, b);
    if (lv > 0) n += BUILDINGS[b.type].levels[lv - 1].desks || 0;
  }
  return n;
}
/** People who need a desk: the founder plus everyone hired, including those still serving notice. */
export const headcount = (s: GameState) => 1 + s.team.length;

/** The option signed for each stage, and whether it is live yet. */
export function links(s: GameState) {
  const sec = sectorOf(s);
  return sec.stages.map((st) => {
    const l = s.chain[st.id];
    const opt = l ? st.options.find((o) => o.id === l.option) : undefined;
    return { stage: st, link: l, opt, live: !!(l && opt && l.readyWeek <= s.week) };
  });
}

/** Customers each stage can serve. In-house options count the buildings of their type. */
export function stageCapacity(s: GameState, opt: ChainOption | undefined) {
  if (!opt) return 0;
  if (opt.building) {
    let cap = 0;
    for (const b of s.campus.filter((x) => x.type === opt.building)) {
      const lv = builtLevel(s, b);
      if (lv > 0) cap += BUILDINGS[b.type].levels[lv - 1].capacity || 0;
    }
    return cap;
  }
  return opt.capacity ?? Infinity;
}
/** How many customers the chain can serve: the tightest live stage. */
export function capacity(s: GameState) {
  let cap = Infinity;
  for (const x of links(s)) cap = Math.min(cap, x.live ? stageCapacity(s, x.opt) : 0);
  return cap;
}

/** Share of revenue left after the product and every chain partner take their cut. */
export function margin(s: GameState) {
  const sec = sectorOf(s);
  let m = sec.margin;
  for (const x of links(s)) if (x.opt && x.link) m -= Math.max(0, x.opt.cut * (1 - x.link.deal) + x.link.extra);
  return m + modOf(s, 'margin').value;
}
/** Fixed chain costs a month: partner minimums and retainers. */
export function chainFixed(s: GameState) {
  const l = links(s);
  const rnd = l.some((x) => x.live) ? sectorOf(s).trainingMonthly ?? 0 : 0;
  return l.reduce((n, x) => n + (x.opt && x.link ? x.opt.fixed : 0), rnd);
}
/** How much extra traffic the chain brings (an aggregator or marketplace). */
export function reach(s: GameState) {
  return links(s).reduce((m, x) => m * (x.live && x.opt?.reach ? x.opt.reach : 1), 1);
}

/** Monthly rent and running costs of the campus. */
export function rent(s: GameState) {
  let n = 0;
  for (const b of s.campus) {
    const lv = builtLevel(s, b);
    if (lv > 0) n += BUILDINGS[b.type].levels[lv - 1].monthly;
  }
  return n;
}
export const payroll = (s: GameState) => active(s).reduce((n, p) => n + p.salary, 0);
export const teamMorale = (s: GameState) => {
  const a = active(s);
  return a.length ? a.reduce((n, p) => n + p.morale, 0) / a.length : 70;
};
/** A happy, well-run team works at full speed; an unhappy one at about two thirds. */
export const workRate = (s: GameState) => (0.65 + teamMorale(s) / 100 * 0.45) * (countRole(s, 'lead') ? 1.1 : 1);

/** Founder hours each week: 60, plus 8 from each head of operations (at most one counts), less when exhausted. */
export function weekHours(s: GameState) {
  const base = 60 + (countRole(s, 'lead') ? 8 : 0) + modOf(s, 'hours').value;
  return Math.max(10, s.founder.energy < 20 ? Math.round(base * 0.6) : base);
}

/** What is missing before customers can buy, in order. Empty when ready. */
export function launchBlockers(s: GameState): string[] {
  const sec = sectorOf(s);
  const out: string[] = [];
  for (const f of sec.needs) if (!isDone(s, f)) out.push(`${FILINGS[f].name} approved`);
  if (s.product < sec.launchProduct) out.push(`Product good enough to sell (${Math.floor(s.product)} of ${sec.launchProduct})`);
  for (const x of links(s)) if (!x.live) out.push(x.link ? `${x.stage.name}: ${x.opt?.name} still setting up` : `${x.stage.name}: choose a partner`);
  if (capacity(s) <= 0) out.push('Somewhere to serve customers (build one on the campus)');
  return out;
}

/** Filings the law requires right now that are not done, with the reason. */
export function filingsDue(s: GameState): { id: FilingId; why: string }[] {
  const n = active(s).length, out: { id: FilingId; why: string }[] = [];
  const need = (id: FilingId, why: string) => { if (!s.filings[id]) out.push({ id, why }); };
  for (const f of sectorOf(s).needs) need(f, 'needed before you can sell');
  if (n >= 1) { need('shops', 'you have staff'); need('pt', 'you pay salaries'); }
  if (n >= 10) need('esi', '10 or more employees');
  if (n >= 20) need('epf', '20 or more employees');
  return out;
}
/** Hours the monthly returns take a founder doing them alone. */
export const monthlyHours = (s: GameState) => MONTHLY.hours + (active(s).length ? 2 : 0);
/** Whether monthly returns apply yet (they start once GST is registered). */
export const returnsApply = (s: GameState) => isDone(s, 'gst');
/** Returns are covered without the founder: an accountant on the team. */
export const returnsCovered = (s: GameState) => countRole(s, 'acct') > 0;

/** New customers a week from each source, before capacity limits. */
export function demand(s: GameState) {
  const sec = sectorOf(s);
  if (!s.launched) return { paid: 0, organic: 0, sales: 0, total: 0, cac: 0 };
  const quality = 0.45 + s.product / 100 * 0.9; // 0.45 .. 1.35
  const fame = 0.75 + s.brand / 100 * 0.7;
  // the city fills up, and the rival's customers are customers you cannot win
  const rivalCustomers = (s.brain?.rival?.alive !== false ? s.brain?.rival?.customers : 0) ?? 0;
  const room = clamp(1 - (s.customers + rivalCustomers * 0.8) / sec.market, 0.05, 1);
  const priceEffect = Math.pow(s.price, -1.3);
  const growthCut = 1 - 0.1 * Math.min(3, countRole(s, 'growth'));
  const cac = (sec.cac * growthCut * modOf(s, 'cac').value) / (quality * fame * priceEffect * reach(s));
  // diminishing returns: the cheapest customers come first; each city yields only so many a week
  const q = s.marketing / cac, k = sec.market * 0.004;
  const paid = ((q * k) / (q + k || 1)) * room;
  const organic = ((s.customers * sec.organic) / 4.33) * (s.product / 70) * room;
  const sales = countRole(s, 'sales') * sec.repWeek * workRate(s) * priceEffect * room;
  return { paid, organic, sales, total: paid + organic + sales, cac: Math.round(cac / Math.max(0.05, room)) };
}

/** Share of customers who leave in a week. */
export function churnWeek(s: GameState) {
  const sec = sectorOf(s);
  const quality = clamp(1.5 - s.product / 100, 0.6, 1.5); // product 60 -> 0.9
  const design = 1 - 0.05 * Math.min(3, countRole(s, 'design'));
  const overload = s.customers > supportCap(s) ? 1 + Math.min(1, (s.customers / Math.max(1, supportCap(s)) - 1)) : 1;
  return (sec.churn / 4.33) * quality * design * overload * Math.pow(s.price, 0.6) * modOf(s, 'churn').value;
}

/** Revenue per active customer per week at the current price. */
export const arpuWeek = (s: GameState) => (sectorOf(s).arpu * s.price) / 4.33;

/** Product gained in a week from the team and the studio; the better it is, the harder the next point. */
export function productRate(s: GameState) {
  const studio = s.campus.find((b) => b.type === 'studio');
  const lv = studio ? builtLevel(s, studio) : 0;
  const boost = lv ? BUILDINGS.studio.levels[lv - 1].boost || 0 : 0;
  const raw = (countRole(s, 'eng') * 1.5 + countRole(s, 'design') * 0.6) * workRate(s) + boost;
  return raw / (1 + s.product / 80);
}

/** Months of cash left at the last month's net burn; null when the company makes money. */
export function runway(s: GameState) {
  const last = s.books[s.books.length - 1];
  const burn = last ? -last.net : rent(s) + payroll(s) + chainFixed(s) + s.marketing * 4.33;
  if (burn <= 0) return null;
  return Math.max(0, s.cash / burn);
}

/** Monthly costs that do not depend on sales: salaries, rent, chain minimums, marketing. */
export const fixedMonthly = (s: GameState) => payroll(s) + rent(s) + chainFixed(s) + Math.round(s.marketing * 4.33);

export { ROLES };
