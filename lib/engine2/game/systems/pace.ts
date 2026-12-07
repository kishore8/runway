// Pace: a new game month every few hours (the first months are free), and things to do while you wait.
// Each activity is a short founder skill game. Doing it brings the next month sooner, gives a small,
// earned effect, and teaches the brain about how you work.
import type { System, Ctx } from '../../kernel/registry.ts';
import type { Rng } from '../../kernel/rng.ts';
import type { GameState } from '../state.ts';
import { ALLOWANCE, PACING, refill, sooner, allowanceAt, type Allowance } from '../../kernel/clock.ts';
import { sectorOf, revenue } from '../econ.ts';
import { applyFx, nudge } from './events.ts';
import { ROLES } from '../data/roles.ts';

export const WINDOW_MS = 3 * 3600e3;
export const SOONER = { neg: 15, sprint: 15, draft: 15, explore: 15, call: 25 } as const; // minutes
export type Kind = keyof typeof SOONER;
export const KINDS = Object.keys(SOONER) as Kind[];

export type Neg = { k: 'neg'; what: 'vendor' | 'salary' | 'customer'; who: string; ask: number; floor: number; offers: number[]; counter: number; round: number; done?: { deal: number | null } };
export type Item = { n: string; effort: number; value: number; tag: 'customers' | 'debt' | 'revenue' | 'shiny' };
export type Sprint = { k: 'sprint'; cap: number; items: Item[]; done?: { got: number; best: number } };
export type Cand = { n: string; role: 'eng' | 'support' | 'growth'; skill: number; fit: number; ask: number; hidden: number; note: string };
export type Draft = { k: 'draft'; cands: Cand[]; pick: number; done?: { picked: number[]; score: number } };
export type Place = { n: string; line: string; odds: number; good: string; bad: string; fx: Record<string, number> };
export type Explore = { k: 'explore'; places: Place[]; done?: { i: number; ok: boolean; text: string } };
export type Q = { q: string; a: string[]; best: number; why: string };
export type Call = { k: 'call'; who: string; qs: Q[]; ans: number[]; done?: { right: number } };
export type Activity = Neg | Sprint | Draft | Explore | Call;

export type Pace = { al: Allowance; win: number; done: Kind[]; cur: Activity | null; last: { k: Kind; text: string } | null };
export const paceOf = (s: GameState): Pace => ((s as any).pace ||= { al: { b: 0, t: null }, win: -1, done: [], cur: null, last: null });

/** Can the next month be played now, and if not, when? */
export function monthsInfo(s: GameState, now: number) {
  const p = paceOf(s), free = !PACING.on || s.mi < ALLOWANCE.freeMonths, a = allowanceAt(p.al, now);
  return { free, left: free ? 99 : a.left, ok: free || a.left >= 1, inMs: free ? 0 : a.inMs, max: ALLOWANCE.max };
}
/** Spend one month of the allowance (the API calls this when a month is played). */
export function useMonth(s: GameState, now: number) {
  const p = paceOf(s);
  p.al = refill(p.al, now);
  if (PACING.on && s.mi >= ALLOWANCE.freeMonths) p.al = { ...p.al, b: Math.max(0, p.al.b - 1) };
}

// ---------- generators: each activity is built from the company's real situation ----------
const VENDORS = ['the cloud provider', 'your office landlord', 'the payroll software vendor', 'a design agency', 'the courier company'];
const NAMES = ['Aditi', 'Rahul', 'Meghna', 'Farhan', 'Kavya', 'Vikas', 'Neha', 'Imran', 'Pooja', 'Arvind', 'Shreya', 'Tenzin', 'Lavanya', 'Joel'];

function genNeg(s: GameState, r: Rng): Neg {
  const what = r.pick(['vendor', 'salary', 'customer'] as const);
  const base = what === 'salary' ? ROLES.eng.pay * 12 : what === 'vendor' ? Math.max(120_000, Math.round(revenue(s) * 0.6 + 150_000)) : Math.max(200_000, sectorOf(s).price * 400);
  const ask = Math.round(base / 1000) * 1000;
  // their real limit is hidden: vendors and candidates will come down, customers will go up
  const give = 0.08 + r.next() * 0.22;
  const floor = Math.round((what === 'customer' ? ask * (1 + give) : ask * (1 - give)) / 1000) * 1000;
  const who = what === 'vendor' ? r.pick(VENDORS) : what === 'salary' ? `${r.pick(NAMES)}, a senior engineer` : `a larger ${sectorOf(s).unit} who wants a yearly deal`;
  return { k: 'neg', what, who, ask, floor, offers: [], counter: ask, round: 0 };
}
/** Your offer: they accept if it is on their side of the floor; otherwise they move a little, and lose patience. */
export function negStep(n: Neg, offer: number, r: Rng): Neg {
  const buyer = n.what !== 'customer'; // you pay vendors and candidates; customers pay you
  const ok = buyer ? offer >= n.floor : offer <= n.floor;
  const round = n.round + 1, offers = [...n.offers, offer];
  if (ok) return { ...n, offers, round, done: { deal: offer } };
  const insult = buyer ? offer < n.floor * 0.8 : offer > n.floor * 1.25;
  if (round >= 4 || (insult && r.chance(0.5))) return { ...n, offers, round, done: { deal: null } };
  const counter = Math.round((n.counter + (n.floor - n.counter) * 0.45) / 1000) * 1000;
  return { ...n, offers, round, counter };
}

const ITEMS: Item[] = [
  { n: 'Fix the slow login', effort: 2, value: 6, tag: 'customers' }, { n: 'The feature three customers asked for', effort: 3, value: 8, tag: 'customers' },
  { n: 'Pay down the payment code debt', effort: 3, value: 5, tag: 'debt' }, { n: 'Annual billing', effort: 2, value: 7, tag: 'revenue' },
  { n: 'Dark mode', effort: 2, value: 2, tag: 'shiny' }, { n: 'An AI assistant demo for investors', effort: 4, value: 3, tag: 'shiny' },
  { n: 'Automated tests for checkout', effort: 2, value: 4, tag: 'debt' }, { n: 'Referral rewards', effort: 3, value: 6, tag: 'revenue' },
  { n: 'Rewrite the app in a new framework', effort: 5, value: 3, tag: 'shiny' }, { n: 'Better onboarding emails', effort: 1, value: 4, tag: 'customers' },
];
function genSprint(s: GameState, r: Rng): Sprint {
  const pool = ITEMS.slice(), items: Item[] = [];
  for (let i = 0; i < 6; i++) items.push(pool.splice(r.int(pool.length), 1)[0]);
  return { k: 'sprint', cap: 6 + Math.min(4, s.team.n.eng), items };
}
export function sprintBest(sp: Sprint) {
  let best = 0;
  for (let m = 0; m < 1 << sp.items.length; m++) { let e = 0, v = 0; sp.items.forEach((it, i) => { if (m & (1 << i)) { e += it.effort; v += it.value; } }); if (e <= sp.cap) best = Math.max(best, v); }
  return best;
}

const NOTES = ['Built a side project with 10,000 users', 'Strong CV, vague answers', 'Asked great questions about customers', 'Wants to work remotely from Mysuru', 'Left her last job after 8 months', 'Taught himself to code in a bank', 'Two offers already; decides Friday', 'Asked about the equity before the work'];
function genDraft(s: GameState, r: Rng): Draft {
  const roles = ['eng', 'support', 'growth'] as const;
  const cands: Cand[] = [];
  for (let i = 0; i < 5; i++) {
    const role = r.pick(roles as unknown as ('eng' | 'support' | 'growth')[]), skill = 40 + r.int(55), fit = 30 + r.int(65);
    cands.push({ n: NAMES[(r.int(NAMES.length) + i) % NAMES.length], role, skill, fit, ask: Math.round(ROLES[role].pay * (0.8 + skill / 160) / 1000) * 1000, hidden: r.int(41) - 20, note: r.pick(NOTES) });
  }
  return { k: 'draft', cands, pick: 2 };
}
export const candValue = (c: Cand) => c.skill * 0.5 + c.fit * 0.6 + c.hidden - (c.ask / ROLES[c.role].pay - 1) * 40;

const PLACES: Place[] = [
  { n: 'A college tech fest', line: 'Hundreds of final-year students and a free stall.', odds: 0.7, good: 'Two students want to intern. One is brilliant.', bad: 'Free stickers gone, no leads.', fx: { hype: 4, morale: 3 } },
  { n: 'A founders\' breakfast', line: 'Eight founders, one long table, honest numbers.', odds: 0.65, good: 'Someone shares a channel that halves your ad costs.', bad: 'Lots of advice, none of it new.', fx: { cacPct: -0.08 } },
  { n: 'A trade fair for your customers', line: 'Two days on your feet, hundreds of conversations.', odds: 0.55, good: 'You sign twenty new customers on the spot.', bad: 'Expensive stall, few buyers.', fx: { usersPct: 0.04, cash: -30_000 } },
  { n: 'A government startup cell', line: 'Grants exist. Paperwork too.', odds: 0.4, good: 'A small grant comes through.', bad: 'The form asks for documents you do not have.', fx: { cash: 250_000 } },
  { n: 'Your customers\' office', line: 'Watch them use your product for a morning.', odds: 0.85, good: 'You see three things nobody would ever have told you.', bad: 'They were on leave. You get tea.', fx: { quality: 3, churn: -0.005 } },
  { n: 'An investor office hour', line: 'Twenty minutes with a partner.', odds: 0.5, good: 'She remembers you when you raise.', bad: 'She was checking her phone.', fx: { hype: 3 } },
];
function genExplore(_s: GameState, r: Rng): Explore {
  const pool = PLACES.slice(), places: Place[] = [];
  for (let i = 0; i < 3; i++) places.push(pool.splice(r.int(pool.length), 1)[0]);
  return { k: 'explore', places };
}

const CALLS: { who: string; qs: Q[] }[] = [
  { who: 'An angry customer', qs: [
    { q: 'Your app charged me twice. Why should I stay?', a: ['Explain how billing works', 'Apologise, refund now, then find the cause', 'Offer a discount next month'], best: 1, why: 'Fix the customer first, the system second.' },
    { q: 'Will this happen again?', a: ['Never, I promise', 'I am adding a check today and will email you when it is live', 'It is the bank\'s fault'], best: 1, why: 'Promise only what you control, and follow up.' }] },
  { who: 'An investor checking in', qs: [
    { q: 'How was the month?', a: ['Great, everything is up', 'Revenue up 6%, churn up too; here is why and the fix', 'Busy'], best: 1, why: 'Good investors trust founders who share bad news early.' },
    { q: 'What do you need from me?', a: ['Nothing, all good', 'Two introductions to CFOs in retail', 'More money'], best: 1, why: 'Specific asks get specific help.' }] },
  { who: 'A candidate deciding on your offer', qs: [
    { q: 'Why should I join a startup instead of a big company?', a: ['We will be the next unicorn', 'You will own real problems from week one; here is one', 'Better perks'], best: 1, why: 'Sell the work, not the dream.' },
    { q: 'What happens if you run out of money?', a: ['We will not', 'We have 14 months of cash and a plan if a raise is late', 'Do not worry about that'], best: 1, why: 'Candidates trust founders who know their runway.' }] },
  { who: 'Your biggest customer', qs: [
    { q: 'We want 30% off to renew.', a: ['Agree to keep them', 'Ask what changed, and offer a longer contract for 10%', 'Refuse'], best: 1, why: 'Trade discount for commitment, never for nothing.' },
    { q: 'Your rival offered us more features.', a: ['We will build them all', 'Which of those would you actually use next quarter?', 'They are worse'], best: 1, why: 'Find the real need behind a feature list.' }] },
];
function genCall(_s: GameState, r: Rng): Call { const c = r.pick(CALLS); return { k: 'call', who: c.who, qs: c.qs, ans: [] }; }

const GEN: Record<Kind, (s: GameState, r: Rng) => Activity> = { neg: genNeg, sprint: genSprint, draft: genDraft, explore: genExplore, call: genCall };

function finish(ctx: Ctx, k: Kind, text: string) {
  const s = ctx.state as GameState, p = paceOf(s);
  p.al = sooner(p.al, SOONER[k] * 60e3, ctx.now);
  p.done.push(k); p.last = { k, text }; p.cur = null;
  ctx.log(text);
  ctx.emit({ t: 'pace.done', k });
}

export const pace: System = {
  id: 'pace',
  actions: {
    'play.start'(ctx, a) {
      const s = ctx.state as GameState, p = paceOf(s), k = a.k as Kind;
      if (!KINDS.includes(k)) return 'unknown activity';
      const win = Math.floor(ctx.now / WINDOW_MS);
      if (p.win !== win) { p.win = win; p.done = []; }
      if (p.done.includes(k)) return 'already done in this window';
      if (p.cur && !p.cur.done) return 'finish the current one first';
      if ((k === 'neg' || k === 'draft') && !s.registered) return 'register the company first';
      p.cur = GEN[k](s, ctx.rng('play'));
    },
    'play.move'(ctx, a) {
      const s = ctx.state as GameState, p = paceOf(s), c = p.cur;
      if (!c) return 'nothing in progress';
      const r = ctx.rng('play');
      if (c.k === 'neg') {
        const v = Number(a.offer); if (!(v > 0)) return 'make an offer';
        const n = negStep(c, Math.round(v), r); p.cur = n;
        if (!n.done) return;
        const deal = n.done.deal, buyer = n.what !== 'customer';
        nudge(s, 'gamble', Math.min(1, Math.abs(n.offers[0] - n.ask) / (n.ask * 0.4)), 0.15);
        if (deal == null) { nudge(s, 'care', 0.3, 0.1); return finish(ctx, 'neg', `No deal with ${n.who}.`); }
        const gain = buyer ? n.ask - deal : deal - n.ask; // what you won versus their first number
        if (n.what === 'vendor' || n.what === 'salary') applyFx(s, { cash: Math.round(gain / (n.what === 'salary' ? 12 : 1)) });
        else applyFx(s, { cash: Math.round(deal * 0.25), users: 1 });
        return finish(ctx, 'neg', `Deal with ${n.who}: you won ${Math.round((gain / n.ask) * 100)}% against their first number.`);
      }
      if (c.k === 'sprint') {
        const pick = (a.pick as number[]) || [];
        if (!Array.isArray(pick) || pick.some((i) => !c.items[i])) return 'pick items';
        const eff = pick.reduce((t, i) => t + c.items[i].effort, 0);
        if (eff > c.cap) return 'over capacity';
        const got = pick.reduce((t, i) => t + c.items[i].value, 0), best = sprintBest(c), score = got / best;
        const shiny = pick.filter((i) => c.items[i].tag === 'shiny').length, debt = pick.filter((i) => c.items[i].tag === 'debt').length, cust = pick.filter((i) => c.items[i].tag === 'customers').length;
        applyFx(s, { quality: Math.round(score * 4) });
        nudge(s, 'craft', debt ? 0.9 : 0.4, 0.12); nudge(s, 'reply', cust ? 0.9 : 0.3, 0.12); if (shiny) nudge(s, 'curious', 0.8, 0.1);
        c.done = { got, best };
        return finish(ctx, 'sprint', `Sprint planned: ${Math.round(score * 100)}% of the best possible value${shiny ? '; the shiny item will not move a single customer' : ''}.`);
      }
      if (c.k === 'draft') {
        const pick = (a.pick as number[]) || [];
        if (!Array.isArray(pick) || pick.length !== c.pick || new Set(pick).size !== c.pick || pick.some((i) => !c.cands[i])) return `pick ${c.pick} people`;
        const vals = c.cands.map(candValue), mine = pick.reduce((t, i) => t + vals[i], 0), best = vals.slice().sort((x, y) => y - x).slice(0, c.pick).reduce((t, v) => t + v, 0);
        const score = Math.max(0, mine / best);
        const fitAvg = pick.reduce((t, i) => t + c.cands[i].fit, 0) / c.pick;
        applyFx(s, { morale: Math.round((fitAvg - 55) / 8), quality: Math.round(score * 2) });
        nudge(s, 'care', fitAvg / 100, 0.12);
        c.done = { picked: pick, score };
        return finish(ctx, 'draft', `Shortlist done: ${Math.round(score * 100)}% as good as the best pair. ${c.cands.filter((_, i) => pick.includes(i)).map((x) => x.n).join(' and ')} move to final rounds.`);
      }
      if (c.k === 'explore') {
        const i = Number(a.i), pl = c.places[i]; if (!pl) return 'pick a place';
        const ok = r.chance(pl.odds);
        if (ok) applyFx(s, pl.fx as any);
        nudge(s, 'curious', 0.9, 0.1);
        c.done = { i, ok, text: ok ? pl.good : pl.bad };
        return finish(ctx, 'explore', `${pl.n}: ${ok ? pl.good : pl.bad}`);
      }
      if (c.k === 'call') {
        const ans = Number(a.ans); if (!(ans >= 0 && ans <= 2)) return 'choose an answer';
        c.ans.push(ans);
        if (c.ans.length < c.qs.length) return;
        const right = c.ans.filter((x, i) => x === c.qs[i].best).length;
        applyFx(s, { hype: right, morale: right - 1 });
        nudge(s, 'reply', right / c.qs.length, 0.1); nudge(s, 'promise', right / c.qs.length, 0.1);
        c.done = { right };
        return finish(ctx, 'call', `Call with ${c.who.toLowerCase()}: ${right} of ${c.qs.length} answers landed.`);
      }
    },
    'play.quit'(ctx) { const p = paceOf(ctx.state as GameState); if (!p.cur) return 'nothing in progress'; p.cur = null; },
  },
  info: {
    months: (ctx) => monthsInfo(ctx.state as GameState, ctx.now),
    today: (ctx) => { const p = paceOf(ctx.state as GameState), win = Math.floor(ctx.now / WINDOW_MS); return { left: KINDS.filter((k) => p.win !== win || !p.done.includes(k)), next: (win + 1) * WINDOW_MS }; },
  },
};

/** A reward outside the game (a rewarded ad): bring the next month sooner. */
export function soonerBy(s: GameState, ms: number, now: number) { const p = paceOf(s); p.al = sooner(p.al, ms, now); }
