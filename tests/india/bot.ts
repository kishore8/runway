/*
 * A bot that plays Runway (India) the way a person might, in three styles, to measure balance.
 *   careful:  registers properly, launches, sells, hires to need, spends on marketing it can afford, keeps runway
 *   lazy:     does the bare minimum and ends weeks
 *   reckless: hires and markets far ahead of revenue
 */
import { newGame, play, view, type Play } from '../../lib/india/api.ts';
import { setInstant } from '../../lib/india/api.ts';
setInstant(true); // bots play without real-time waits
import type { GameState } from '../../lib/india/state.ts';
import type { SectorId } from '../../lib/india/data/sectors.ts';
import type { OriginId } from '../../lib/india/data/origins.ts';
import * as eco from '../../lib/india/systems/economy.ts';

export type Style = 'careful' | 'lazy' | 'reckless';
export type Run = { state: GameState; weeks: number; errors: string[]; peakCustomers: number; profitableMonths: number };

export function botGame(seed: number, style: Style, sector: SectorId, origin: OriginId = 'quit', maxWeeks = 260): Run {
  let s = newGame({ name: 'Bot', company: 'BotCo', sector, city: 'Bengaluru', origin, seed, now: Date.UTC(2027, 0, 4) });
  const errors: string[] = [];
  let peak = 0;
  const go = (a: Play, quiet = true) => { const r = play(s, a); if (r.error) { if (!quiet) errors.push(`${a.t}: ${r.error}`); return false; } s = r.state; return true; };
  while (!s.ended && s.week < maxWeeks) {
    if (style === 'lazy') lazyWeek(() => s, go);
    else smartWeek(() => s, go, style === 'reckless');
    if (s.ended || !go({ t: 'endWeek' }, false)) break;
    peak = Math.max(peak, s.customers);
  }
  return { state: s, weeks: s.week, errors, peakCustomers: Math.round(peak), profitableMonths: s.books.filter((b) => b.net > 0).length };
}

type Go = (a: Play, quiet?: boolean) => boolean;

function answer(get: () => GameState, go: Go, pickFirst: boolean) {
  for (const m of get().inbox.slice()) if (!m.answered) {
    let order = pickFirst ? m.choices.map((_, i) => i) : m.choices.map((_, i) => i).reverse();
    if (m.key === 'buyout') order = (eco.runway(get()) ?? 99) < 3 ? [0] : [1]; // sell only when about to run out
    if (m.key.startsWith('termsheet')) order = [0, 2];
    for (const i of order) if (go({ t: 'reply', id: m.id, choice: i })) break;
  }
}

function lazyWeek(get: () => GameState, go: Go) {
  answer(get, go, false);
  if (!get().filings.inc) go({ t: 'file', id: 'inc', via: 'ca' });
  for (const f of view(get()).filings) if (f.status === 'due') go({ t: 'file', id: f.id, via: 'self' });
  for (const st of view(get()).chain) if (!st.chosen) go({ t: 'sign', stage: st.id, option: st.options.find((o) => !o.building)?.id || st.options[0].id });
  if (get().launched) go({ t: 'sell' });
  else go({ t: 'build' });
}

function smartWeek(get: () => GameState, go0: Go, reckless: boolean) {
  let s = get();
  const go: Go = (a, q) => { const ok = go0(a, q); s = get(); return ok; };
  const v = () => view(s);
  const sec = eco.sectorOf(s);
  // the inbox first: careful players take the first sensible option they can afford
  answer(get, go, true);
  // filings: anything due, plus DPIIT; use a CA to save hours once there is money
  for (const f of v().filings) if ((f.status === 'due' || (f.id === 'dpiit' && s.filings.inc?.status === 'done')) && !s.filings[f.id]) go({ t: 'file', id: f.id, via: s.cash > 500000 ? 'ca' : 'self' });
  if (!s.filings.inc) go({ t: 'file', id: 'inc', via: 'ca' });
  // the chain: the cheapest option that is not capped too low; in-house once you can afford its building
  for (const st of v().chain) {
    if (st.chosen) continue;
    const opts = st.options.filter((o) => !o.building).sort((a, b) => a.cut + a.fixed / 2e6 - (b.cut + b.fixed / 2e6));
    const pickO = opts.find((o) => (o.capacity ?? 1e9) >= 2000 && o.fixed < s.cash / 10) || opts[0] || st.options[0];
    for (const f of pickO.needs || []) if (!s.filings[f]) go({ t: 'file', id: f, via: 'ca' });
    go({ t: 'sign', stage: st.id, option: pickO.id });
  }
  // before launch: build the product
  if (!s.launched) { while (s.hours >= 8 && s.product < sec.launchProduct + 5) go({ t: 'build' }); }
  // capacity: build in-house capacity when the chain is nearly full
  const vv = v();
  if (s.launched && s.customers > vv.capacity * 0.75) {
    for (const st of vv.chain) {
      const inh = st.options.find((o) => o.building);
      if (inh && (st.options.find((o) => o.id === st.chosen)?.capacity ?? 1e9) <= vv.capacity + 1) {
        if (go({ t: 'construct', type: inh.building! })) { if (st.chosen !== inh.id && eco.stageCapacity(s, inh) > 0) go({ t: 'sign', stage: st.id, option: inh.id }); }
        else if (st.chosen !== inh.id && eco.stageCapacity(s, inh) > 0) go({ t: 'sign', stage: st.id, option: inh.id });
      }
    }
  }
  // move to in-house once a building is up
  for (const st of v().chain) { const inh = st.options.find((o) => o.building); if (inh && st.chosen !== inh.id && eco.stageCapacity(s, inh) > (st.options.find((o) => o.id === st.chosen)?.capacity ?? 1e9)) go({ t: 'sign', stage: st.id, option: inh.id }); }
  // money from outside: grants when eligible, a round when ready and needed, the IPO when allowed
  {
    const mv = view(get()).money;
    for (const g of mv.grants) if (!g.state && !g.blocker) go({ t: 'grant', id: g.id });
    const deep = ['defence', 'space', 'ai', 'chip'].includes(get().company.sector);
    if (!mv.round && mv.next.readiness >= 0.9 && ((eco.runway(get()) ?? 99) < 12 || reckless || deep)) go({ t: 'raise' });
    for (const i of view(get()).money.investors) if (!i.pitched && i.focus && get().hours >= 14) go({ t: 'pitch', investor: i.id });
    if (!mv.ipoBlockers.length) go({ t: 'ipo' });
  }
  // hiring to need
  const runway = eco.runway(s) ?? 99;
  const canHire = reckless ? s.cash > 300000 : runway > 9 && s.cash > eco.fixedMonthly(s) * 6;
  if (canHire && s.launched) {
    const want: string[] = [];
    if (s.customers > eco.desks(s) * 0 + vv.support * 0.8) want.push('ops');
    if (sec.b2b && eco.payroll(s) < (vv.revenueMonth * 0.6)) want.push('sales');
    if (s.product < 75) want.push('eng');
    if (vv.returns.apply && vv.team_active >= 3 && !vv.returns.covered) want.push('acct');
    if (s.marketing > 100000 && !s.team.some((p) => p.role === 'growth')) want.push('growth');
    if (reckless && s.week % 3 === 0) want.push(['eng', 'sales', 'growth'][s.week % 9 / 3 | 0]);
    for (const r of want) {
      if (eco.headcount(s) + 1 > eco.desks(s)) { if (!go({ t: 'construct', type: eco.desks(s) < 20 ? 'cowork' : 'office' })) go({ t: 'construct', type: 'office' }); }
      go({ t: 'hire', role: r as any });
    }
  }
  // monthly returns
  if (vv.returns.apply && !vv.returns.done && !vv.returns.covered) go({ t: 'returns', via: s.cash > 1000000 ? 'ca' : 'self' });
  // marketing: careful spends what one quarter of runway allows and only while CAC pays back within a year
  if (s.launched) {
    const arpuMargin = sec.arpu * s.price * Math.max(0.05, eco.margin(s));
    const payback = vv.cac / Math.max(1, arpuMargin);
    let budget = reckless ? Math.max(0, s.cash / 20) : payback < 12 && runway > 6 ? Math.min(s.cash / 40, Math.max(20000, vv.revenueMonth * 0.08)) : 0;
    if (s.customers > vv.capacity * 0.9) budget = Math.min(budget, 20000);
    go({ t: 'marketing', value: Math.round(budget / 1000) * 1000 });
    // negotiate with partners when allowed
    for (const st of v().chain) if (st.canNegotiate && s.hours >= 13) go({ t: 'negotiate', stage: st.id });
  }
  // rest when tired, then spend the rest of the week selling or building
  if (s.founder.energy < 35) go({ t: 'rest', hours: 16 });
  while (s.hours >= 8) {
    const did = s.launched && (sec.b2b || s.customers < 3000) ? go({ t: 'sell' }) : go({ t: 'build' });
    if (!did) break;
    if (!reckless && s.hours <= 12) break; // careful founders keep an evening free
  }
  if (!reckless && s.founder.energy < 60 && s.hours >= 4) go({ t: 'rest', hours: s.hours });
}
