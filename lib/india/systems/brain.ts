/*
 * The brain: reads the whole company every week as signals, turns them into pressures and opportunities, and
 * decides what reaches the founder and why. It also forecasts and advises.
 *
 * Design: each signal is a measured value plus a level from 0 (fine) to 1 (urgent), with the reason in words and
 * the decisions behind it. Signals are grouped (money, customers, product, team, founder, compliance, chain, market,
 * calendar, reputation). Messages declare which signals they respond to; their odds of arriving are their base weight
 * times how strongly those signals fire, so what lands in the inbox follows from the state of the company and from
 * the founder's own past choices. Weights are data (W below) so they can later be fitted to real players' games.
 */
import { SECTORS } from '../data/sectors.ts';
import { type GameState, active, countRole, dateOf, clamp } from '../state.ts';
import { tagCount, modOf } from './memory.ts';
import * as eco from './economy.ts';

export type Group = 'money' | 'customers' | 'product' | 'team' | 'founder' | 'compliance' | 'chain' | 'market' | 'calendar' | 'reputation';
export type Signal = { key: string; group: Group; value: number; level: number; text: string; good?: boolean; sources?: string[] };

const lin = (v: number, lo: number, hi: number) => clamp((v - lo) / (hi - lo), 0, 1); // 0 at lo, 1 at hi
const r1 = (v: number) => Math.round(v * 10) / 10;
const rs = (n: number) => (Math.abs(n) >= 1e7 ? `₹${(n / 1e7).toFixed(1)}Cr` : Math.abs(n) >= 1e5 ? `₹${(n / 1e5).toFixed(1)}L` : `₹${Math.round(n).toLocaleString('en-IN')}`);

/** Weights: how much each signal raises the odds of the messages that respond to it. Fitted later from real games. */
export const W: Record<string, number> = {};
const w = (k: string) => W[k] ?? 1;

const last = (s: GameState, n = 1) => s.books[s.books.length - n];
const recent = (s: GameState, weeks: number) => s.decisions.filter((d) => d.week > s.week - weeks);

export function signals(s: GameState): Signal[] {
  const sec = SECTORS[s.company.sector];
  const out: Signal[] = [];
  const add = (x: Signal) => out.push({ ...x, value: r1(x.value), level: Math.round(x.level * 100) / 100 });
  const m1 = last(s), m2 = last(s, 2), m3 = last(s, 3);
  const burn = m1 ? -m1.net : eco.fixedMonthly(s);
  const run = eco.runway(s);
  const cap = eco.capacity(s), sup = eco.supportCap(s), d = eco.demand(s);
  const a = active(s), date = dateOf(s), mon = date.getUTCMonth();

  // ---- money
  add({ key: 'runway', group: 'money', value: run ?? 99, level: run == null ? 0 : lin(12 - run, 0, 10), text: run == null ? 'The company makes money every month.' : `About ${r1(run)} months of cash at last month's burn.` });
  add({ key: 'cash_low', group: 'money', value: s.cash, level: lin(eco.fixedMonthly(s) * 2 - s.cash, 0, eco.fixedMonthly(s) * 2 + 1), text: `Cash ${rs(s.cash)} against fixed costs of ${rs(eco.fixedMonthly(s))} a month.` });
  add({ key: 'burn_rising', group: 'money', value: m1 && m2 ? -m1.net + m2.net : 0, level: m1 && m2 && m2.net < 0 ? lin((-m1.net) / Math.max(1, -m2.net), 1.1, 1.8) : 0, text: 'Monthly loss grew compared with the month before.' });
  add({ key: 'profit', group: 'money', value: m1?.net || 0, level: m1 && m1.net > 0 ? lin(m1.net / Math.max(1, m1.revenue), 0, 0.25) : 0, good: true, text: m1 && m1.net > 0 ? `Profit of ${rs(m1.net)} last month.` : 'Not yet profitable.' });
  add({ key: 'margin_thin', group: 'money', value: eco.margin(s), level: s.launched ? lin(0.15 - eco.margin(s), 0, 0.15) : 0, text: `${Math.round(eco.margin(s) * 100)}% of revenue is left after the product and partners.`, sources: modOf(s, 'margin').why.map((x) => x.source) });
  add({ key: 'payback', group: 'money', value: d.cac / Math.max(1, sec.arpu * s.price * Math.max(0.02, eco.margin(s))), level: s.marketing > 0 ? lin(d.cac / Math.max(1, sec.arpu * s.price * Math.max(0.02, eco.margin(s))), 12, 30) : 0, text: `A customer from ads pays back in about ${Math.round(d.cac / Math.max(1, sec.arpu * s.price * Math.max(0.02, eco.margin(s))))} months.` });
  add({ key: 'payroll_heavy', group: 'money', value: eco.payroll(s), level: m1 && m1.revenue > 0 ? lin(eco.payroll(s) / m1.revenue, 0.6, 1.5) : lin(eco.payroll(s), 300000, 1500000), text: `Salaries are ${rs(eco.payroll(s))} a month.` });
  add({ key: 'fees_spike', group: 'money', value: m1?.fees || 0, level: m1 && m1.revenue > 0 ? lin(m1.fees / m1.revenue, 0.1, 0.4) : 0, text: 'One-off costs were high last month.' });

  // ---- customers
  const g = m1 && m2 && m2.customersEnd > 0 ? m1.customersEnd / m2.customersEnd - 1 : 0;
  add({ key: 'growth', group: 'customers', value: g, level: lin(g, 0.05, 0.3), good: true, text: `Customers ${g >= 0 ? 'grew' : 'fell'} ${Math.round(Math.abs(g) * 100)}% last month.` });
  add({ key: 'stalled', group: 'customers', value: g, level: s.launched && s.week > 16 ? lin(0.02 - g, 0, 0.1) : 0, text: 'Growth has stalled.' });
  const ch = eco.churnWeek(s) * 4.33;
  add({ key: 'churn_high', group: 'customers', value: ch, level: s.launched ? lin(ch / sec.churn, 1.1, 2) : 0, text: `About ${Math.round(ch * 100)}% of customers leave each month (usual for this business: ${Math.round(sec.churn * 100)}%).`, sources: modOf(s, 'churn').why.map((x) => x.source) });
  add({ key: 'support_load', group: 'customers', value: s.customers / Math.max(1, sup), level: s.launched ? lin(s.customers / Math.max(1, sup), 0.85, 1.6) : 0, text: `${Math.round(s.customers)} customers for a team that can look after ${sup}.` });
  add({ key: 'capacity_full', group: 'customers', value: cap === Infinity ? 0 : s.customers / Math.max(1, cap), level: cap === Infinity ? 0 : lin(s.customers / Math.max(1, cap), 0.8, 1), text: cap === Infinity ? 'No capacity limit.' : `Using ${Math.round(s.customers / Math.max(1, cap) * 100)}% of what the chain can serve.` });
  add({ key: 'turned_away', group: 'customers', value: s.lost, level: lin(s.lost, 5, 200), text: `About ${Math.round(s.lost)} customers turned away this month.` });
  add({ key: 'big_customers', group: 'customers', value: s.customers, level: sec.b2b && s.customers > 0 && s.customers < 25 ? 0.6 : 0, text: 'A few customers make up most of the revenue: losing one would hurt.' });
  add({ key: 'price_high', group: 'customers', value: s.price, level: lin(s.price, 1.15, 1.5), text: `Price is ${Math.round(s.price * 100)}% of the usual for this business.` });
  add({ key: 'price_low', group: 'customers', value: s.price, level: lin(1 - s.price, 0.1, 0.3), text: `Price is ${Math.round(s.price * 100)}% of the usual: cheap, but margins suffer.` });
  add({ key: 'first_customers', group: 'customers', value: s.customers, level: s.launched && s.customers > 0 && s.customers < 50 ? 0.7 : 0, good: true, text: 'The first customers: every one of them is listening to how you treat them.' });

  // ---- product
  add({ key: 'product_weak', group: 'product', value: s.product, level: lin(60 - s.product, 0, 40), text: `Product ${Math.floor(s.product)} of 100.` });
  add({ key: 'product_strong', group: 'product', value: s.product, level: lin(s.product, 70, 95), good: true, text: 'The product is better than most in its market.' });
  add({ key: 'no_builders', group: 'product', value: countRole(s, 'eng'), level: s.launched && countRole(s, 'eng') === 0 && s.week > 12 ? 0.6 : 0, text: 'No one is building the product full time; rivals keep improving.' });
  add({ key: 'shipping', group: 'product', value: eco.productRate(s), level: lin(eco.productRate(s), 1, 4), good: true, text: `The team adds about ${r1(eco.productRate(s))} product a week.` });

  // ---- team
  const mor = eco.teamMorale(s);
  add({ key: 'morale_low', group: 'team', value: mor, level: a.length ? lin(55 - mor, 0, 30) : 0, text: `Team morale ${Math.round(mor)}.`, sources: modOf(s, 'morale').why.map((x) => x.source) });
  add({ key: 'unpaid', group: 'team', value: s.unpaid, level: s.unpaid ? 1 : 0, text: 'Salaries were paid late.' });
  add({ key: 'desks_full', group: 'team', value: eco.headcount(s) / Math.max(1, eco.desks(s)), level: lin(eco.headcount(s) / Math.max(1, eco.desks(s)), 0.85, 1), text: `${eco.headcount(s)} people, ${eco.desks(s)} desks.` });
  add({ key: 'key_person', group: 'team', value: countRole(s, 'eng'), level: countRole(s, 'eng') === 1 && s.launched ? 0.5 : 0, text: 'One engineer holds all the knowledge of the product.' });
  add({ key: 'hiring', group: 'team', value: s.team.length - a.length, level: lin(s.team.length - a.length, 1, 6), text: `${s.team.length - a.length} people serving notice before they join.` });
  add({ key: 'team_growth', group: 'team', value: a.length, level: lin(a.length, 5, 40), text: `${a.length} people on the team.` });
  add({ key: 'no_ops', group: 'team', value: countRole(s, 'ops'), level: s.launched && s.customers > sup * 0.7 && countRole(s, 'ops') === 0 ? 0.7 : 0, text: 'No one looks after customers full time.' });

  // ---- founder
  const eng = s.founder.energy;
  add({ key: 'tired', group: 'founder', value: eng, level: lin(45 - eng, 0, 35), text: `Your energy is ${Math.round(eng)} of 100.` });
  add({ key: 'overworked', group: 'founder', value: s.founder.longWeeks, level: lin(s.founder.longWeeks, 2, 6), text: `${s.founder.longWeeks} long weeks in a row.` });
  add({ key: 'founder_led', group: 'founder', value: s.customers, level: s.launched && a.length === 0 && s.week > 20 ? 0.6 : 0, text: 'You are still doing everything yourself.' });

  // ---- compliance
  const overdue = eco.filingsDue(s).filter((f) => s.due[f.id] != null && s.week - s.due[f.id]! >= 2);
  add({ key: 'filings_overdue', group: 'compliance', value: overdue.length, level: lin(overdue.length, 0, 2), text: overdue.length ? `Overdue: ${overdue.map((f) => f.id.toUpperCase()).join(', ')}.` : 'All required registrations are in.' });
  add({ key: 'returns_late', group: 'compliance', value: s.lateMonths, level: lin(s.lateMonths, 0, 3), text: s.lateMonths ? `Monthly returns late for ${s.lateMonths} month${s.lateMonths === 1 ? '' : 's'}.` : 'Monthly returns are on time.' });
  add({ key: 'no_accountant', group: 'compliance', value: countRole(s, 'acct'), level: eco.returnsApply(s) && countRole(s, 'acct') === 0 && a.length >= 5 ? 0.5 : 0, text: 'No accountant, and the paperwork grows with the team.' });
  add({ key: 'shortcuts', group: 'compliance', value: tagCount(s, 'shortcut'), level: lin(tagCount(s, 'shortcut'), 0, 4), text: `You have cut corners ${tagCount(s, 'shortcut')} times. Inspectors and auditors notice patterns.` });

  // ---- chain
  const links = eco.links(s);
  const biggest = links.filter((x) => x.opt && !x.opt.building).sort((x, y) => (y.opt!.cut) - (x.opt!.cut))[0];
  add({ key: 'dependence', group: 'chain', value: biggest?.opt?.cut || 0, level: biggest ? lin(biggest.opt!.cut, 0.15, 0.35) : 0, text: biggest ? `${biggest.opt!.name} takes ${Math.round(biggest.opt!.cut * 100)}% of every rupee of revenue.` : 'No large partner dependence.' });
  const extra = links.reduce((n, x) => n + (x.link?.extra || 0), 0);
  add({ key: 'price_rises', group: 'chain', value: extra, level: lin(extra, 0.005, 0.04), text: `Partners have raised prices by ${(extra * 100).toFixed(1)}% of revenue since you signed.` });
  add({ key: 'setup_pending', group: 'chain', value: links.filter((x) => x.link && !x.live).length, level: lin(links.filter((x) => x.link && !x.live).length, 0, 2), text: 'Partners still setting up.' });
  const distrust = Object.values(s.trust).filter((t) => t < -20).length;
  add({ key: 'burned_bridges', group: 'chain', value: distrust, level: lin(distrust, 0, 3), text: `${distrust} people or partners do not trust you.` });

  // ---- market
  add({ key: 'saturation', group: 'market', value: s.customers / sec.market, level: lin(s.customers / sec.market, 0.3, 0.8), text: `You have about ${Math.round(s.customers / sec.market * 100)}% of the customers you can reach in ${s.company.city}.` });
  add({ key: 'brand_low', group: 'market', value: s.brand, level: s.launched ? lin(20 - s.brand, 0, 20) : 0, text: `Brand ${Math.floor(s.brand)}: few people have heard of you.` });
  add({ key: 'noticed', group: 'market', value: s.brand, level: lin(s.brand, 30, 70), good: true, text: 'People in the industry have started to notice you.' });
  add({ key: 'rivals', group: 'market', value: s.customers, level: s.launched ? lin(s.customers, 200, 5000) * 0.7 : 0, text: 'Your traction attracts competitors.' });

  // ---- calendar (India)
  const festive = mon === 9 || mon === 10; // Oct-Nov: Navratri, Diwali
  add({ key: 'festive', group: 'calendar', value: mon, level: festive && !sec.b2b ? 0.8 : 0, good: true, text: 'Festive season: people are spending.' });
  add({ key: 'year_end', group: 'calendar', value: mon, level: mon === 2 ? 0.7 : 0, text: 'March: the financial year closes. Budgets, audits and tax deadlines.' });
  add({ key: 'exams', group: 'calendar', value: mon, level: s.company.sector === 'edtech' && (mon >= 0 && mon <= 4) ? 0.8 : 0, good: true, text: 'Exam season: students sign up and study hardest now.' });
  add({ key: 'monsoon', group: 'calendar', value: mon, level: (mon >= 5 && mon <= 8) && ['qcom', 'kitchen'].includes(s.company.sector) ? 0.6 : 0, text: 'Monsoon: deliveries slow down, and orders rise.' });
  add({ key: 'weddings', group: 'calendar', value: mon, level: (mon === 10 || mon === 11 || mon === 1) && s.company.sector === 'kitchen' ? 0.5 : 0, good: true, text: 'Wedding season: bulk orders and catering requests.' });
  add({ key: 'budget_day', group: 'calendar', value: mon, level: mon === 1 ? 0.5 : 0, text: 'The Union Budget: new rules and incentives may affect you.' });

  // ---- reputation (from the founder's own choices)
  add({ key: 'known_people', group: 'reputation', value: tagCount(s, 'people'), level: lin(tagCount(s, 'people'), 1, 5), good: true, text: 'You have a name for looking after your people.' });
  add({ key: 'known_hard', group: 'reputation', value: tagCount(s, 'hard'), level: lin(tagCount(s, 'hard'), 1, 5), text: 'You have a name for hard bargains.' });
  add({ key: 'known_customer', group: 'reputation', value: tagCount(s, 'customer'), level: lin(tagCount(s, 'customer'), 1, 5), good: true, text: 'Customers say you listen.' });
  add({ key: 'known_risk', group: 'reputation', value: tagCount(s, 'risk'), level: lin(tagCount(s, 'risk'), 1, 5), text: 'You are known for big bets.' });
  add({ key: 'known_frugal', group: 'reputation', value: tagCount(s, 'frugal'), level: lin(tagCount(s, 'frugal'), 1, 5), good: true, text: 'You are known for spending carefully.' });
  add({ key: 'ignored_customers', group: 'reputation', value: s.decisions.filter((x) => /Let it wait|Put it on the list/.test(x.choice)).length, level: lin(s.decisions.filter((x) => /Let it wait|Put it on the list/.test(x.choice)).length, 0, 3), text: 'You have kept customers waiting more than once.', sources: s.decisions.filter((x) => /Let it wait|Put it on the list/.test(x.choice)).map((x) => x.id) });
  return out;
}

export const sig = (all: Signal[], key: string) => all.find((x) => x.key === key)?.level ?? 0;

/** How strongly a message is wanted right now: its base weight times the signals it answers. */
export function relevance(all: Signal[], keys: string[] | undefined) {
  if (!keys || !keys.length) return 0.4;
  let best = 0;
  for (const k of keys) best = Math.max(best, sig(all, k) * w(k));
  return best;
}

/** The brain's read of the company: what is going wrong, what is going right, ranked. */
export function read(s: GameState) {
  const all = signals(s);
  const risks = all.filter((x) => !x.good && x.level >= 0.3).sort((a, b) => b.level - a.level).slice(0, 5);
  const strengths = all.filter((x) => x.good && x.level >= 0.3).sort((a, b) => b.level - a.level).slice(0, 3);
  return { all, risks, strengths, mood: risks.length ? (risks[0].level > 0.75 ? 'danger' : 'pressure') : strengths.length ? 'good' : 'steady' };
}

/** Next moves the brain suggests, each tied to a signal. */
export function advice(s: GameState): { text: string; why: string; signal: string }[] {
  const all = signals(s), out: { text: string; why: string; signal: string }[] = [];
  const say = (key: string, text: string) => { const x = all.find((y) => y.key === key); if (x && x.level >= 0.4) out.push({ text, why: x.text, signal: key }); };
  const blockers = eco.launchBlockers(s);
  if (!s.launched && blockers.length) out.push({ text: `Next step to launch: ${blockers[0]}.`, why: 'Customers cannot buy until everything on the launch list is done.', signal: 'launch' });
  say('filings_overdue', 'File the overdue registrations before the penalties grow.');
  say('returns_late', 'File this month\'s returns, or hire an accountant.');
  say('runway', 'Cut costs or raise money: runway is short.');
  say('capacity_full', 'Add capacity: build or sign a bigger partner before customers are turned away.');
  say('support_load', 'Hire an operations associate: customers are waiting for help.');
  say('churn_high', 'Find out why customers leave: product work, design or support.');
  say('tired', 'Take time off. Tired founders make expensive mistakes.');
  say('desks_full', 'You are out of desks: rent coworking or start an office before hiring.');
  say('morale_low', 'The team is unhappy: look at pay, workload and late salaries.');
  say('margin_thin', 'Renegotiate with partners or raise prices: little is left of each sale.');
  say('payback', 'Ads are too expensive for what a customer brings: spend less or improve the product.');
  say('no_builders', 'Hire an engineer: the product is falling behind.');
  return out.slice(0, 4);
}

/** Cash three months from now if nothing changes, and the month it would run out. */
export function forecast(s: GameState) {
  const m = last(s);
  const net = m ? m.net : -eco.fixedMonthly(s);
  const cash3 = s.cash + net * 3;
  const out = net < 0 ? Math.floor(s.cash / -net) : null;
  return { net, cash3, outInMonths: out };
}
export { tagCount };
