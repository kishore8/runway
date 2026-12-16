/*
 * Ending a week: the founder's energy, things finishing, the market, the product, the inbox, and at month end the
 * books. This is the only place time moves.
 */
import { BUILDINGS } from '../data/buildings.ts';
import { ROLES } from '../data/roles.ts';
import { FILINGS, MONTHLY } from '../data/filings.ts';
import { STORY_PACK } from '../data/story-pack.ts';
import { type Story, storyFits, tell } from './stories.ts';
import { type GameState, type GameEvent, active, isDone, clamp, dateOf, monthLabel, emptyMonth, newId, note, rand, spend } from '../state.ts';
import {
  sectorOf, capacity, margin, demand, churnWeek, arpuWeek, productRate, launchBlockers, weekHours, filingsDue,
  returnsApply, returnsCovered, payroll, rent, chainFixed, links, teamMorale,
} from './economy.ts';
import { applyEffect } from './actions.ts';
import { weekMoney } from './money.ts';
import { bank } from './clock.ts';
import { brainWeek, moodBias } from './director.ts';
import { remember, weekMemory } from './memory.ts';
import { signals, relevance } from './brain.ts';

const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function endWeek(s: GameState, ev: GameEvent[]) {
  const sec = sectorOf(s);
  const w = s.week;

  // 1. the founder: long weeks wear you down, short ones restore you
  const used = weekHours(s) - s.hours;
  s.founder.energy = clamp(s.founder.energy + (used > 50 ? -(used - 50) * 0.8 : (50 - used) * 0.35));
  s.founder.longWeeks = used > 55 ? s.founder.longWeeks + 1 : 0;

  // 2. unanswered messages that expire now take their last choice
  for (const m of s.inbox) {
    if (m.answered || m.expiresWeek > w) continue;
    const c = m.choices[m.choices.length - 1];
    const did = remember(s, ev, { kind: 'message', title: m.title, choice: `${c.label} (no answer)`, result: c.result, from: m.from, cash: -(c.cash || 0) + (c.effect.cash || 0) }, c);
    if (c.cash && s.cash >= c.cash) spend(s, c.cash, 'fees', `${m.title}: ${c.label}`, did);
    applyEffect(s, c.effect, ev, m.from, did, m.title);
    m.answered = { choice: m.choices.length - 1, result: c.result, late: true };
    note(s, ev, 'info', `${m.title}: no answer, so "${c.label.toLowerCase()}". ${c.result}`);
  }
  s.inbox = s.inbox.filter((m) => !m.answered || m.week >= w - 4);

  // 3. the market
  if (s.launched) {
    const d = demand(s), cap = capacity(s);
    const room = Math.max(0, cap - s.customers);
    const gained = Math.min(d.total, room);
    if (d.total - gained > 0.5) s.lost += d.total - gained;
    const left = s.customers * churnWeek(s);
    s.customers = Math.max(0, Math.min(cap, s.customers + gained - left));
    const revenue = s.customers * arpuWeek(s);
    const cogs = revenue * (1 - margin(s));
    bank(s, ev, revenue - cogs); // waits in the buildings until collected
    s.month.revenue += revenue;
    s.month.cogs += cogs;
    if (s.marketing) spend(s, s.marketing, 'marketing');
    s.brand = clamp(s.brand + Math.min(1.2, s.marketing / 400000) - 0.15 + (s.customers > 1000 ? 0.1 : 0));
    s.product = clamp(s.product - 0.12); // rivals raise the bar every week
  }
  s.product = clamp(s.product + productRate(s));

  // 4. the team: morale drifts back towards how the company is doing
  const target = 70 + (s.unpaid ? -25 : 0) + (s.launched && s.customers > 0 ? 5 : 0);
  for (const p of active(s)) p.morale = clamp(p.morale + (target - p.morale) * 0.08);

  // consequences of earlier decisions that land now, and lasting effects that end
  weekMemory(s, ev, (e, from) => applyEffect(s, e, ev, from));

  // 5. time moves
  const before = dateOf(s, w);
  s.week = w + 1;
  const now = dateOf(s, s.week);

  // things that finish this week
  for (const b of s.campus) if (b.readyWeek === s.week && BUILDINGS[b.type].levels[0].weeks > 0) note(s, ev, 'good', `${BUILDINGS[b.type].name}${b.level > 1 ? ` level ${b.level}` : ''} is ready.`);
  for (const p of s.team) if (p.joinsWeek === s.week) note(s, ev, 'good', `${p.name} joined as ${ROLES[p.role].name.toLowerCase()}.`);
  for (const [id, f] of Object.entries(s.filings)) if (f && f.status === 'filed' && f.doneWeek <= s.week) { f.status = 'done'; note(s, ev, 'good', `${FILINGS[id as keyof typeof FILINGS].name} approved.`); }
  for (const x of links(s)) if (x.link && x.link.readyWeek === s.week && x.opt && !x.opt.building) note(s, ev, 'good', `${x.opt.name} is live.`);
  for (const f of filingsDue(s)) if (s.due[f.id] == null) s.due[f.id] = s.week;

  if (!s.launched && launchBlockers(s).length === 0) {
    s.launched = true;
    note(s, ev, 'good', `${s.company.name} is open for business. Customers can now buy.`);
  }

  // 6. the month closes when the calendar turns
  if (now.getUTCMonth() !== before.getUTCMonth()) closeMonth(s, ev, monthLabel(before), monthLabel(now));

  // 7. investors, grants, offers, the IPO; the director learns and paces; then new messages
  if (!s.ended) weekMoney(s, ev);
  if (!s.ended) brainWeek(s, ev);
  if (!s.ended) deliverMessages(s);
  s.hours = weekHours(s);
}

function closeMonth(s: GameState, ev: GameEvent[], label: string, next: string) {
  // fixed costs are paid on the last day of the month
  const pay = payroll(s);
  spend(s, rent(s), 'rent');
  spend(s, chainFixed(s), 'chainFixed');
  if (s.cash >= pay) { spend(s, pay, 'salaries'); s.unpaid = 0; }
  else {
    const paid = Math.max(0, s.cash);
    spend(s, paid, 'salaries');
    s.unpaid += 1;
    for (const p of s.team) p.morale = clamp(p.morale - 20);
    note(s, ev, 'bad', `Payroll is short by ${rs(pay - paid)}. Salaries are late, and everyone knows it.`);
  }
  // monthly returns
  if (returnsApply(s)) {
    if (s.monthlyDone || returnsCovered(s)) { s.lateMonths = 0; if (returnsCovered(s) && !s.monthlyDone) note(s, ev, 'info', 'Your accountant filed this month\'s returns.'); }
    else { s.lateMonths += 1; spend(s, MONTHLY.lateFee, 'fees'); note(s, ev, 'bad', `Monthly returns were not filed: ${rs(MONTHLY.lateFee)} in late fees and interest.`); }
  }
  s.monthlyDone = false;
  // registrations that are overdue by more than a month
  for (const f of filingsDue(s)) {
    const since = s.due[f.id];
    const def = FILINGS[f.id];
    if (since != null && s.week - since >= 4 && def.latePerMonth > 0) {
      spend(s, def.latePerMonth, 'fees');
      note(s, ev, 'bad', `${def.name} is overdue (${f.why}): ${rs(def.latePerMonth)} penalty.`);
    }
  }
  if (s.lost > 1) note(s, ev, 'bad', `About ${Math.round(s.lost)} ${sectorOf(s).unit[1]} wanted to buy but you had no room for them. Add capacity.`);
  s.lost = 0;
  // close the books
  const m = s.month;
  m.net = Math.round(m.revenue - m.cogs - m.salaries - m.rent - m.chainFixed - m.marketing - m.fees);
  m.cashEnd = Math.round(s.cash);
  m.customersEnd = Math.round(s.customers);
  for (const k of ['revenue', 'cogs', 'salaries', 'rent', 'chainFixed', 'marketing', 'fees'] as const) m[k] = Math.round(m[k]);
  s.books.push(m);
  note(s, ev, 'month', `${label}: revenue ${rs(m.revenue)}, ${m.net >= 0 ? 'profit' : 'loss'} ${rs(Math.abs(m.net))}, cash ${rs(m.cashEnd)}.`);
  s.month = emptyMonth(next);

  // out of money: one month of grace to fix it, then the company is gone
  if (s.cash < 0 || s.unpaid >= 2) {
    if (s.unpaid >= 2 || s.books.slice(-2).every((b) => b.cashEnd < 0)) {
      s.ended = { kind: 'broke', week: s.week, payout: 0, text: `${s.company.name} ran out of money. Suppliers and staff could not be paid, and you closed the company.` };
      note(s, ev, 'end', s.ended.text);
    } else note(s, ev, 'bad', `You are ${rs(-s.cash)} overdrawn. Cut costs or bring in money before the month ends, or the company closes.`);
  }
}

/** The stories in play: the built-in pack, or what the server loaded from the database. */
let STORIES: Story[] = STORY_PACK;
export function useStories(list: Story[]) { STORIES = list.length ? list : STORY_PACK; }

/** Up to two new messages a week, from stories whose moment has come and that have not been sent lately. */
/** A story counts as help when the signals it answers are good ones (or it has none that are bad). */
function helpful(t: Story, all: ReturnType<typeof signals>) {
  const keys = t.about || [];
  return keys.length > 0 && keys.every((k) => all.find((x) => x.key === k)?.good !== false);
}
/** One visitor at the gate now, chosen by the signals and the director's mood. Returns whether anyone came. */
export function deliverOne(s: GameState) {
  const before = s.inbox.length;
  deliverMessages(s, 1);
  return s.inbox.length > before;
}
function deliverMessages(s: GameState, force = 0) {
  const waiting = s.inbox.filter((m) => !m.answered).length;
  if (waiting >= 4) return;
  const all = signals(s);
  // each message's chance: its base weight times how strongly the signals it answers are firing, times the mood
  const ready = STORIES.filter((t) => s.week - (s.sent[t.key] ?? -999) >= t.every && safeFits(t, s, all)).map((t) => ({ t, wgt: (t.weight || 1) * (0.25 + relevance(all, t.about)) * moodBias(s, t.about, helpful(t, all)) }));
  const pressure = Math.max(0, ...all.filter((x) => !x.good).map((x) => x.level));
  const n = force || (rand(s) < 0.45 + pressure * 0.3 ? 1 : rand(s) < 0.35 ? 2 : 0);
  for (let i = 0; i < n && ready.length && waiting + i < 4; i++) {
    const tot = ready.reduce((a, x) => a + x.wgt, 0);
    let r = rand(s) * tot, k = 0;
    while (k < ready.length - 1 && (r -= ready[k].wgt) > 0) k++;
    const { t } = ready.splice(k, 1)[0];
    const m = tell(t, s);
    const top = (t.about || []).map((key) => all.find((x) => x.key === key)).filter((x) => x && x.level > 0.2).sort((a, b) => b!.level - a!.level)[0];
    s.inbox.unshift({ id: newId(s, 'm'), key: t.key, from: m.from, title: m.title, text: m.text, choices: m.choices, week: s.week, expiresWeek: s.week + (m.days ? Math.ceil(m.days / 7) : 2), why: top ? top.text : undefined });
    s.sent[t.key] = s.week;
  }
}
const safeFits = (t: Story, s: GameState, all: ReturnType<typeof signals>) => { try { return storyFits(t, s, all); } catch { return false; } };

export { isDone, teamMorale };
