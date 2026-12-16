/*
 * What the player can do during a week. Each action checks it is allowed, spends hours and money, changes the state
 * and says what happened. A refused action returns a plain sentence saying why, and changes nothing.
 */
import { BUILDINGS, type BuildingId } from '../data/buildings.ts';
import { ROLES, NAMES, type RoleId } from '../data/roles.ts';
import { FILINGS, MONTHLY, type FilingId } from '../data/filings.ts';
import { type GameState, type GameEvent, type Effect, active, isDone, clamp, newId, note, rand, spend } from '../state.ts';
import { sectorOf, desks, headcount, monthlyHours, returnsApply, returnsCovered } from './economy.ts';
import { remember } from './memory.ts';
import { SECTORS } from '../data/sectors.ts';
import { LAND, landStep, plots } from '../data/land.ts';
import { actMoney, applyMoneyEffect, type MoneyAction } from './money.ts';

export type Action =
  | { t: 'sell' } | { t: 'build' } | { t: 'rest'; hours: number }
  | { t: 'hire'; role: RoleId } | { t: 'fire'; id: string }
  | { t: 'construct'; type: BuildingId }
  | { t: 'sign'; stage: string; option: string } | { t: 'negotiate'; stage: string }
  | { t: 'file'; id: FilingId; via: 'self' | 'ca' } | { t: 'returns'; via: 'self' | 'ca' }
  | { t: 'price'; value: number } | { t: 'marketing'; value: number }
  | { t: 'reply'; id: string; choice: number }
  | { t: 'shutdown' }
  | { t: 'expand' }
  | MoneyAction;

/** Hours a founder action takes. */
export const HOURS = { sell: 8, build: 8, hire: 4, fire: 1, construct: 2, sign: 5, negotiate: 5, ca: 1 };

const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function need(s: GameState, hours: number, cash = 0): string | null {
  if (s.hours < hours) return `That takes ${hours} hours; you have ${s.hours} left this week.`;
  if (cash > 0 && s.cash < cash) return `That costs ${rs(cash)}; you have ${rs(Math.max(0, s.cash))}.`;
  return null;
}

/** Apply a message choice's effects. */
export function applyEffect(s: GameState, e: Partial<Effect>, ev: GameEvent[], from?: string, source?: string, label?: string) {
  if (e.cash) { if (e.cash < 0) spend(s, -e.cash, 'fees', label || 'One-off cost', source); else { s.cash += e.cash; s.month.items.push({ label: label || 'One-off income', amount: e.cash, source }); } }
  if (e.customers) s.customers = Math.max(0, Math.abs(e.customers) < 1 ? s.customers * (1 + e.customers) : s.customers + e.customers);
  if (e.product) s.product = clamp(s.product + e.product);
  if (e.brand) s.brand = clamp(s.brand + e.brand);
  if (e.energy) s.founder.energy = clamp(s.founder.energy + e.energy);
  if (e.morale) for (const p of s.team) p.morale = clamp(p.morale + e.morale);
  if (e.trust && from) s.trust[from] = clamp((s.trust[from] || 0) + e.trust, -100, 100);
  if (e.raise) { const p = s.team.find((x) => x.id === e.raise![0]); if (p) { p.salary = Math.round(p.salary * (1 + e.raise[1]) / 1000) * 1000; p.morale = clamp(p.morale + 10); } }
  if (e.leave) { const i = s.team.findIndex((x) => x.id === e.leave); if (i >= 0) { const [p] = s.team.splice(i, 1); note(s, ev, 'bad', `${p.name} (${ROLES[p.role].name.toLowerCase()}) has left.`); } }
  if (e.cut) { const l = s.chain[e.cut[0]]; if (l) l.extra = Math.max(0, l.extra + e.cut[1]); }
  if (e.equity || e.sell) applyMoneyEffect(s, e, ev);
}

export function act(s: GameState, a: Action, ev: GameEvent[]): string | null {
  const sec = sectorOf(s);
  switch (a.t) {
    case 'sell': {
      if (!s.launched) return 'Nothing to sell yet: finish what is listed under "Before you can sell".';
      const no = need(s, HOURS.sell); if (no) return no;
      s.hours -= HOURS.sell;
      const n = sec.founderSale * (0.6 + s.product / 100) * Math.pow(s.price, -1.3) * (s.founder.energy < 30 ? 0.6 : 1);
      const got = sec.b2b ? (rand(s) < n % 1 ? Math.ceil(n) : Math.floor(n)) : Math.round(n * (0.8 + rand(s) * 0.4));
      s.customers += got;
      note(s, ev, got ? 'good' : 'info', got ? `A day of selling: ${got} new ${got === 1 ? sec.unit[0] : sec.unit[1]}.` : 'A day of selling: good conversations, no one signed yet.');
      return null;
    }
    case 'build': {
      const no = need(s, HOURS.build); if (no) return no;
      s.hours -= HOURS.build;
      const gain = (3.2 / (1 + s.product / 40)) * (s.founder.energy < 30 ? 0.6 : 1);
      s.product = clamp(s.product + gain);
      note(s, ev, 'good', `A day on the product: +${gain.toFixed(1)} (now ${Math.floor(s.product)}).`);
      return null;
    }
    case 'rest': {
      const h = Math.max(4, Math.min(s.hours, Math.round(a.hours)));
      if (s.hours < 4) return 'You have less than 4 hours left this week.';
      s.hours -= h;
      s.founder.energy = clamp(s.founder.energy + h * 0.7);
      note(s, ev, 'info', `${h} hours off. Energy ${Math.round(s.founder.energy)}.`);
      return null;
    }
    case 'hire': {
      const r = ROLES[a.role]; if (!r) return 'No such role.';
      if (!isDone(s, 'inc')) return 'Register the company first: you cannot put people on a payroll without it.';
      if (headcount(s) + 1 > desks(s)) return `No free desk: ${headcount(s)} people and ${desks(s)} desks. Rent coworking desks or build an office.`;
      const no = need(s, HOURS.hire); if (no) return no;
      s.hours -= HOURS.hire;
      const used = new Set(s.team.map((p) => p.name));
      const free = NAMES.filter((n) => !used.has(n));
      const name = free.length ? free[Math.floor(rand(s) * free.length)] : `${NAMES[Math.floor(rand(s) * NAMES.length)]} ${s.team.length}`;
      const joins = s.week + r.noticeWeeks;
      s.team.push({ id: newId(s, 'p'), name, role: r.id, salary: r.salary, joinsWeek: joins, morale: 72 + Math.min(10, (s.tags.people || 0) * 2) - Math.min(10, (s.tags.hard || 0) * 2) });
      remember(s, ev, { kind: 'action', title: `Hired a ${r.name.toLowerCase()}`, choice: name, result: `Joins in ${r.noticeWeeks} weeks`, cash: 0, effects: [`payroll +${rs(r.salary)} a month from week ${joins}`, r.does] });
      note(s, ev, 'good', `${name} accepted your offer as ${r.name.toLowerCase()} (${rs(r.salary)} a month). Joins in ${r.noticeWeeks} weeks, after their notice period.`);
      return null;
    }
    case 'fire': {
      const i = s.team.findIndex((p) => p.id === a.id); if (i < 0) return 'No such person.';
      const no = need(s, HOURS.fire); if (no) return no;
      s.hours -= HOURS.fire;
      const [p] = s.team.splice(i, 1);
      const joined = p.joinsWeek <= s.week;
      if (joined) { spend(s, p.salary, 'fees', `Severance: ${p.name}`); for (const q of s.team) q.morale = clamp(q.morale - 6); }
      remember(s, ev, { kind: 'action', title: joined ? `Let ${p.name} go` : `Withdrew ${p.name}'s offer`, choice: ROLES[p.role].name, result: joined ? 'A month\'s pay as severance' : 'Before they joined', cash: joined ? -p.salary : 0, tags: ['hard'], effects: joined ? ['team morale −6', `payroll −${rs(p.salary)} a month`] : [] });
      note(s, ev, 'bad', joined ? `You let ${p.name} go, with a month's pay (${rs(p.salary)}). The team is quieter today.` : `You withdrew ${p.name}'s offer before they joined.`);
      return null;
    }
    case 'construct': {
      const def = BUILDINGS[a.type]; if (!def || a.type === 'home' || a.type === 'cafe') return 'You cannot build that.';
      if (def.sectors && !def.sectors.includes(s.company.sector)) return `${def.name} is not part of a ${sec.name.toLowerCase()} business.`;
      if (a.type !== 'cowork' && !isDone(s, 'inc')) return 'Register the company first: landlords and contractors sign with a company.';
      const cur = def.many ? undefined : s.campus.find((b) => b.type === a.type);
      if (cur && cur.readyWeek > s.week) return `${def.name} is already being built. Ready in ${cur.readyWeek - s.week} weeks.`;
      const next = cur ? cur.level + 1 : 1;
      if (next > def.levels.length) return `${def.name} is at its highest level.`;
      if (!cur && s.campus.length >= plots(s.land ?? 8).length) return 'No room left on your land. Buy the plot next door first.';
      const lv = def.levels[next - 1];
      const no = need(s, HOURS.construct, lv.cost); if (no) return no;
      s.hours -= HOURS.construct;
      spend(s, lv.cost, 'fees', `${def.name}${next > 1 ? ` level ${next}` : ''}: construction`);
      remember(s, ev, { kind: 'action', title: `Started ${def.name.toLowerCase()}${next > 1 ? ` level ${next}` : ''}`, choice: rs(lv.cost), result: `${lv.weeks} weeks`, cash: -lv.cost, effects: [lv.desks ? `${lv.desks} desks` : '', lv.capacity ? `room for ${lv.capacity.toLocaleString('en-IN')} more customers` : '', `${rs(lv.monthly)} a month to run`].filter(Boolean) });
      if (cur) { cur.level = next; cur.readyWeek = s.week + lv.weeks; }
      else s.campus.push({ id: newId(s, 'b'), type: a.type, level: 1, readyWeek: s.week + lv.weeks });
      note(s, ev, 'info', `${def.name}${next > 1 ? ` level ${next}` : ''}: work started (${rs(lv.cost)}). ${lv.weeks ? `Ready in ${lv.weeks} weeks.` : 'Ready now.'}`);
      return null;
    }
    case 'sign': {
      const st = sec.stages.find((x) => x.id === a.stage), opt = st?.options.find((o) => o.id === a.option);
      if (!st || !opt) return 'No such partner.';
      if (!isDone(s, 'inc')) return 'Register the company first: partners sign contracts with a company, not a person.';
      for (const f of opt.needs || []) if (!isDone(s, f)) return `${opt.name} needs ${FILINGS[f].name} first.`;
      if (s.chain[st.id]?.option === opt.id) return `${opt.name} is already your partner.`;
      const no = need(s, HOURS.sign); if (no) return no;
      s.hours -= HOURS.sign;
      const prev = s.chain[st.id];
      s.chain[st.id] = { option: opt.id, readyWeek: s.week + opt.setupWeeks, deal: 0, extra: 0, triedWeek: -99 };
      if (prev) { const old = st.options.find((o) => o.id === prev.option); if (old && !old.building) s.trust[old.name] = clamp((s.trust[old.name] || 0) - 25, -100, 100); }
      remember(s, ev, { kind: 'action', title: `${prev ? 'Switched' : 'Signed'} ${st.name.toLowerCase()}: ${opt.name}`, choice: opt.name, result: opt.note, cash: 0, from: opt.name, effects: [`${(opt.cut * 100).toFixed(0)}% of revenue`, opt.fixed ? `${rs(opt.fixed)} a month` : '', opt.capacity ? `up to ${opt.capacity.toLocaleString('en-IN')} customers` : '', opt.reach && opt.reach !== 1 ? `${opt.reach > 1 ? 'more' : 'fewer'} customers find you (×${opt.reach})` : '', prev ? 'the old partner will remember you left' : ''].filter(Boolean) });
      note(s, ev, 'good', `Signed ${opt.name} for ${st.name.toLowerCase()}. ${opt.setupWeeks ? `Live in ${opt.setupWeeks} week${opt.setupWeeks === 1 ? '' : 's'}.` : 'Live now.'}`);
      return null;
    }
    case 'negotiate': {
      const st = sec.stages.find((x) => x.id === a.stage), l = st && s.chain[st.id];
      if (!st || !l) return 'Sign a partner first.';
      const opt = st.options.find((o) => o.id === l.option)!;
      if (opt.building) return 'This is your own operation; there is no one to negotiate with.';
      if (opt.cut <= 0) return `${opt.name} already sells at cost.`;
      if (s.week - l.triedWeek < 8) return `${opt.name} will not reopen terms until ${8 - (s.week - l.triedWeek)} more weeks have passed.`;
      if (l.deal >= 0.3) return `You already have ${opt.name}'s best terms.`;
      const no = need(s, HOURS.negotiate); if (no) return no;
      s.hours -= HOURS.negotiate; l.triedWeek = s.week;
      // a bigger customer gets better terms; so does one they trust
      const odds = clamp(0.3 + Math.min(0.3, s.customers / sec.market * 3) + (s.trust[opt.name] || 0) / 300, 0.1, 0.8);
      if (rand(s) < odds) {
        l.deal = Math.min(0.3, l.deal + 0.1);
        s.trust[opt.name] = clamp((s.trust[opt.name] || 0) - 3, -100, 100);
        remember(s, ev, { kind: 'action', title: `Negotiated with ${opt.name}`, choice: 'Better terms', result: 'They agreed', cash: 0, from: opt.name, tags: ['hard'], effects: [`their cut falls to ${(opt.cut * (1 - l.deal) * 100).toFixed(1)}% of revenue`] });
        note(s, ev, 'good', `${opt.name} agreed to better terms: their cut falls to ${(opt.cut * (1 - l.deal) * 100).toFixed(1)}% of revenue.`);
      } else {
        s.trust[opt.name] = clamp((s.trust[opt.name] || 0) - 5, -100, 100);
        note(s, ev, 'info', `${opt.name} held firm this time. Try again in 8 weeks, ideally with more volume to offer.`);
      }
      return null;
    }
    case 'file': {
      const f = FILINGS[a.id]; if (!f) return 'No such filing.';
      if (s.filings[a.id]) return `${f.name} is already ${s.filings[a.id]!.status === 'done' ? 'done' : 'filed'}.`;
      for (const p of f.needs || []) if (!isDone(s, p)) return `${f.name} needs ${FILINGS[p].name} approved first.`;
      const hours = a.via === 'ca' ? HOURS.ca : f.hours, cash = f.fee + (a.via === 'ca' ? f.caFee : 0);
      const no = need(s, hours, cash); if (no) return no;
      s.hours -= hours; spend(s, cash, 'fees', `${f.name}${a.via === 'ca' ? ' (with a CA)' : ''}`);
      remember(s, ev, { kind: 'action', title: `Filed ${f.name}`, choice: a.via === 'ca' ? 'Through a CA' : 'Yourself', result: `Approval in about ${f.weeks} weeks`, cash: -cash, tags: ['careful'] });
      s.filings[a.id] = { status: 'filed', doneWeek: s.week + f.weeks, via: a.via };
      note(s, ev, 'info', `${f.name} filed${a.via === 'ca' ? ' by your CA' : ''} (${rs(cash)}). Approval in about ${f.weeks} week${f.weeks === 1 ? '' : 's'}.`);
      return null;
    }
    case 'returns': {
      if (!returnsApply(s)) return 'No returns are due before you register for GST.';
      if (returnsCovered(s)) return 'Your accountant files the returns.';
      if (s.monthlyDone) return 'This month\'s returns are already filed.';
      const hours = a.via === 'ca' ? HOURS.ca : monthlyHours(s), cash = a.via === 'ca' ? MONTHLY.caRetainer : 0;
      const no = need(s, hours, cash); if (no) return no;
      s.hours -= hours; if (cash) spend(s, cash, 'fees', 'Monthly returns by a CA');
      s.monthlyDone = true; s.lateMonths = 0;
      note(s, ev, 'info', `This month's GST, TDS and PF returns are filed${a.via === 'ca' ? ' by your CA' : ''}.`);
      return null;
    }
    case 'price': {
      const v = Math.round(a.value * 20) / 20;
      if (!(v >= 0.7 && v <= 1.5)) return 'Price can be set from 70% to 150% of the usual price.';
      if (Math.abs(v - s.price) >= 0.05) remember(s, ev, { kind: 'action', title: `Changed price to ${Math.round(v * 100)}% of usual`, choice: `${Math.round(s.price * 100)}% → ${Math.round(v * 100)}%`, result: v > s.price ? 'More per customer, fewer sign-ups' : 'More sign-ups, less per customer', cash: 0, tags: v > s.price ? [] : ['growth'] });
      s.price = v; return null;
    }
    case 'marketing': {
      const v = Math.round(a.value / 1000) * 1000;
      if (!(v >= 0 && v <= 50000000)) return 'Marketing must be between ₹0 and ₹5 crore a week.';
      if (v > 0 && !s.launched) return 'Start marketing once customers can buy; until then it would be wasted.';
      if (Math.abs(v - s.marketing) >= Math.max(10000, s.marketing * 0.25)) remember(s, ev, { kind: 'action', title: `Marketing set to ${rs(v)} a week`, choice: `${rs(s.marketing)} → ${rs(v)}`, result: v > s.marketing ? 'More customers, more spend' : 'Less spend, slower growth', cash: 0, tags: v > s.marketing * 2 && v > 100000 ? ['growth'] : v < s.marketing ? ['frugal'] : [] });
      s.marketing = v; return null;
    }
    case 'reply': {
      const m = s.inbox.find((x) => x.id === a.id);
      if (!m || m.answered) return 'That message is no longer waiting.';
      const c = m.choices[a.choice]; if (!c) return 'No such choice.';
      const no = need(s, c.hours || 0, c.cash || 0); if (no) return no;
      s.hours -= c.hours || 0;
      const did = remember(s, ev, { kind: 'message', title: m.title, choice: c.label, result: c.result, from: m.from, cash: -(c.cash || 0) + (c.effect.cash || 0) }, c);
      if (c.cash) spend(s, c.cash, 'fees', `${m.title}: ${c.label}`, did);
      applyEffect(s, c.effect, ev, m.from, did, m.title);
      m.answered = { choice: a.choice, result: c.result, late: false };
      note(s, ev, 'info', `${m.title}: ${c.result}`);
      return null;
    }
    case 'shutdown': {
      const payout = Math.max(0, s.cash) * s.own / 100;
      remember(s, ev, { kind: 'action', title: 'Closed the company', choice: 'Shut down', result: 'Returned what was left', cash: 0 });
      s.ended = { kind: 'shutdown', week: s.week, payout, text: `You closed ${s.company.name} after ${s.week} weeks and returned what was left.` };
      note(s, ev, 'end', s.ended.text);
      return null;
    }
    case 'expand': {
      const i = landStep(s.land ?? 8), nx = LAND[i + 1];
      if (!nx) return 'Your land is as big as it gets.';
      if (!isDone(s, 'inc')) return 'Register the company first: land is bought by a company.';
      if (s.cash < nx.cost) return `The next plot costs ${rs(nx.cost)}; you have ${rs(Math.max(0, s.cash))}.`;
      spend(s, nx.cost, 'fees', `Land: ${nx.size}×${nx.size}`);
      s.land = nx.size;
      remember(s, ev, { kind: 'action', title: 'Bought more land', choice: rs(nx.cost), result: `${nx.size}×${nx.size} plot`, cash: -nx.cost, effects: [`room for ${plots(nx.size).length} buildings`] });
      note(s, ev, 'good', `Your land is now ${nx.size}×${nx.size}: room for ${plots(nx.size).length} buildings.`);
      return null;
    }
    case 'raise': case 'pitch': case 'grant': case 'ipo':
      return actMoney(s, a, ev);
  }
  return 'Unknown action.';
}

export { active };
