/*
 * Funding rounds, grants, buyout offers and the IPO.
 * Every investor answer is worked out from the company as it is when they reply: revenue, growth, product,
 * the brain's signals, the founder's reputation (tags) and what this investor remembers of you (trust).
 * A pass always names the reason, so the player can see what to fix.
 */
import { type GameState, type GameEvent, type Message, type Choice, rand, note, newId, spend, isDone, countRole, clamp } from '../state.ts';
import { ROUNDS, INVESTORS, GRANTS, IPO, DEEPTECH, type StageId, type Investor, type Grant } from '../data/money.ts';
import { FILINGS } from '../data/filings.ts';
import { sectorOf, headcount } from './economy.ts';
import { signals, sig } from './brain.ts';
import { tagCount } from './memory.ts';

export type MoneyAction =
  | { t: 'raise' } | { t: 'pitch'; investor: string }
  | { t: 'grant'; id: string } | { t: 'ipo' };
export const MONEY_HOURS = { raise: 6, pitch: 6 };

const cr = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(n >= 1e9 ? 0 : 1)} crore` : `₹${(n / 1e5).toFixed(0)} lakh`);

/** Revenue a month now: last closed month, or what this month is running at. */
export function revenueMonth(s: GameState) {
  const last = s.books[s.books.length - 1];
  const now = s.customers * sectorOf(s).arpu * s.price;
  return Math.max(last?.revenue ?? 0, now);
}
/** Month-on-month revenue growth over the last three closed months. */
export function growth(s: GameState) {
  const b = s.books.slice(-4);
  if (b.length < 2 || b[0].revenue <= 0) return 0;
  return Math.pow(b[b.length - 1].revenue / b[0].revenue, 1 / (b.length - 1)) - 1;
}
export const deeptech = (s: GameState) => DEEPTECH.includes(s.company.sector);
export const nextStage = (s: GameState) => ROUNDS[Math.min(ROUNDS.length - 1, new Set(s.raised.map((r) => r.stage)).size)];
export const roundOf = (id: string) => ROUNDS.find((r) => r.id === id)!;

/** How far the company is towards what investors expect at this stage: 1 = clears the bar. */
export function readiness(s: GameState, stage = nextStage(s)) {
  const rev = stage.revenue ? revenueMonth(s) / stage.revenue : 1;
  const prod = s.product / stage.product;
  // deep tech before revenue: the product carries it, up to Series A
  if (deeptech(s) && ['preseed', 'seed', 'a'].includes(stage.id)) return Math.max(rev, prod * (stage.id === 'a' ? 0.8 : 1));
  return stage.revenue ? Math.min(rev, 0.5 + prod / 2) : prod;
}

/** Post-money valuation an investor would put on the company now. */
export function valuation(s: GameState, stage = nextStage(s)) {
  const g = growth(s);
  const fromRevenue = revenueMonth(s) * 12 * stage.multiple * clamp(1 + g * 4, 0.6, 2.2);
  return Math.max(stage.floor * Math.min(1.5, readiness(s, stage)), fromRevenue);
}

/** What this investor thinks, and the main reason. */
export function judge(s: GameState, inv: Investor) {
  const stage = nextStage(s), all = signals(s);
  const reasons: { v: number; text: string }[] = [];
  const add = (v: number, text: string) => { reasons.push({ v, text }); return v; };
  let score = 0.25;
  const r = readiness(s, stage);
  score += add(0.4 * Math.min(1.2, r) - 0.2, r >= 1 ? 'The numbers are where they want them at this stage.' : stage.revenue && !deeptech(s) ? `Revenue is ${cr(revenueMonth(s))} a month; they want about ${cr(stage.revenue)} for a ${stage.name}.` : `The product is not far enough along for a ${stage.name}.`);
  if (inv.sectors) score += add(inv.sectors.includes(s.company.sector) ? 0.1 : -0.25, inv.sectors.includes(s.company.sector) ? 'Your sector is exactly what they back.' : 'Your sector is outside what they invest in.');
  for (const t of inv.likes) { const n = tagCount(s, t); if (n) score += add(Math.min(0.08, n * 0.02), `They like how you run things: you have been ${t} in ${n} decisions.`); }
  for (const t of inv.dislikes) { const n = tagCount(s, t); if (n) score += add(-Math.min(0.15, n * 0.04), `They heard you took ${n} ${t === 'shortcut' ? 'shortcuts' : `${t} decisions`}, and they do not like it.`); }
  score += add(sig(all, 'growth') * 0.15, 'Revenue is growing fast.');
  score += add(-sig(all, 'churn_high') * 0.12, 'Too many customers leave.');
  score += add(-sig(all, 'filings_overdue') * 0.1, 'Their lawyers found overdue registrations.');
  score += add(-sig(all, 'tired') * 0.06, 'You looked exhausted in the meeting.');
  score += add(-sig(all, 'runway') * 0.05, 'You are close to running out of money, and they can tell.');
  const t = s.trust[inv.name] || 0; if (t) score += add(t / 400, t > 0 ? 'They remember you kindly.' : 'They remember the last time you met.');
  score += (rand(s) - 0.5) * 0.25;
  const worst = reasons.filter((x) => x.v < 0).sort((a, b) => a.v - b.v)[0];
  const best = reasons.filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0];
  return { score, worst: worst?.text ?? 'It is not the right time for them.', best: best?.text ?? 'They liked the meeting.' };
}

function termSheet(s: GameState, inv: Investor, score: number): Message {
  const stage = nextStage(s);
  const post = Math.round(valuation(s, stage) * (0.85 + Math.min(0.4, (score - 0.65) * 1.2)) / 1e5) * 1e5;
  const pct = Math.round(clamp(24 - (score - 0.65) * 25, 12, 25));
  const amount = Math.round((post * pct) / 100 / 1e5) * 1e5;
  const better = rand(s) < clamp(0.25 + (score - 0.65) * 1.5, 0.1, 0.8);
  const pct2 = Math.max(8, pct - 4), amount2 = Math.round((post * 1.2 * pct2) / 100 / 1e5) * 1e5;
  const accept: Choice = { label: `Accept: ${cr(amount)} for ${pct}%`, hours: 4, effect: { equity: { investor: inv.name, stage: stage.id, pct, amount }, trust: 10 },
    result: `${stage.name} closed with ${inv.firm.startsWith('angel') ? inv.name : inv.firm}. ${cr(amount)} is in the bank.`, tags: ['growth'] };
  const push: Choice = better
    ? { label: 'Push for a higher valuation', hours: 6, effect: { equity: { investor: inv.name, stage: stage.id, pct: pct2, amount: amount2 }, trust: -5 }, result: `They grumbled, then agreed: ${cr(amount2)} for ${pct2}%.`, tags: ['risk'] }
    : { label: 'Push for a higher valuation', hours: 6, effect: { trust: -25 }, result: `${inv.name} withdrew the offer. Word gets around.`, tags: ['risk'] };
  return {
    id: newId(s, 'ts'), key: `termsheet-${inv.id}`, from: inv.name, title: `Term sheet: ${stage.name}`, week: s.week, expiresWeek: s.week + 2,
    text: `${inv.name} (${inv.firm}) offers ${cr(amount)} for ${pct}% of ${s.company.name}, valuing it at ${cr(post)} after the money. Two weeks to decide.`,
    why: judge(s, inv).best,
    choices: [accept, push, { label: 'Decline', effect: { trust: -5 }, result: 'You said no. The round stays open.', tags: ['careful'] }],
  };
}

export function actMoney(s: GameState, a: MoneyAction, ev: GameEvent[]): string | null {
  switch (a.t) {
    case 'raise': {
      if (s.round) return 'A round is already open.';
      if (!isDone(s, 'inc')) return 'Investors can only buy shares in a registered company.';
      if (s.ipo || new Set(s.raised.map((r) => r.stage)).size >= ROUNDS.length) return 'There are no more private rounds to raise.';
      if (s.hours < MONEY_HOURS.raise) return `Preparing a deck takes ${MONEY_HOURS.raise} hours.`;
      s.hours -= MONEY_HOURS.raise;
      const st = nextStage(s);
      s.round = { stage: st.id, week: s.week, pitched: [], waiting: [] };
      note(s, ev, 'info', `You opened your ${st.name} round. Pitch investors from the Money screen.`);
      return null;
    }
    case 'pitch': {
      if (!s.round) return 'Open a round first.';
      const inv = INVESTORS.find((x) => x.id === a.investor);
      if (!inv) return 'Unknown investor.';
      if (!inv.stages.includes(s.round.stage as StageId)) return `${inv.name} does not invest at this stage.`;
      if (s.round.pitched.includes(inv.id)) return `You already pitched ${inv.name} this round.`;
      if (s.hours < MONEY_HOURS.pitch) return `A pitch takes ${MONEY_HOURS.pitch} hours.`;
      s.hours -= MONEY_HOURS.pitch;
      s.round.pitched.push(inv.id);
      s.round.waiting.push({ investor: inv.id, week: s.week + 1 + Math.floor(rand(s) * 2) });
      note(s, ev, 'info', `You pitched ${inv.name}. They will reply in a week or two.`);
      return null;
    }
    case 'grant': {
      const g = GRANTS.find((x) => x.id === a.id);
      if (!g) return 'Unknown grant.';
      const no = grantBlocker(s, g); if (no) return no;
      s.hours -= g.hours;
      s.grants[g.id] = { status: 'applied', week: s.week, decide: s.week + g.weeks };
      note(s, ev, 'info', `Applied for ${g.name}. A decision in about ${g.weeks} weeks.`);
      return null;
    }
    case 'ipo': {
      const no = ipoBlockers(s)[0]; if (no) return no;
      spend(s, IPO.cost, 'fees', 'IPO: bankers, lawyers, auditors');
      s.hours -= IPO.hours;
      s.ipo = { start: s.week, ready: s.week + IPO.weeks };
      note(s, ev, 'info', `You filed the draft prospectus with SEBI. If the numbers hold, ${s.company.name} lists in about ${IPO.weeks} weeks.`);
      return null;
    }
  }
}

export function grantBlocker(s: GameState, g: Grant): string | null {
  if (s.grants[g.id]) return s.grants[g.id].status === 'applied' ? 'Already applied; waiting for the decision.' : 'You can apply only once.';
  if (g.sectors && !g.sectors.includes(s.company.sector)) return 'Not for your sector.';
  if (g.cities && !g.cities.includes(s.company.city)) return `Only for companies in ${g.cities.join(', ')}.`;
  for (const f of g.needs) if (!isDone(s, f)) return `Needs ${FILINGS[f].name} first.`;
  if (s.product < g.minProduct) return `The product needs to be further along (${g.minProduct}; now ${Math.floor(s.product)}).`;
  if (s.hours < g.hours) return `The application takes ${g.hours} hours.`;
  return null;
}

export function ipoBlockers(s: GameState): string[] {
  const out: string[] = [];
  if (s.ipo) out.push('The IPO is already under way.');
  if (s.week < IPO.minWeeks) out.push(`Public investors want a longer record: about ${Math.ceil((IPO.minWeeks - s.week) / 52)} more year${IPO.minWeeks - s.week > 52 ? 's' : ''} of accounts.`);
  const rev = revenueMonth(s);
  if (rev < IPO.revenueMonth) out.push(`Revenue needs to reach about ${cr(IPO.revenueMonth)} a month (now ${cr(rev)}).`);
  const last3 = s.books.slice(-3);
  if (last3.length < 3 || (last3.some((m) => m.net < 0) && growth(s) < 0.03)) out.push('Investors in a listing want three profitable months, or fast growth.');
  if (headcount(s) < IPO.team) out.push(`A listed company needs a real team: about ${IPO.team} people (now ${headcount(s)}).`);
  if (!countRole(s, 'acct')) out.push('Hire an accountant: auditors will not sign off without one.');
  if (Object.values(s.filings).some((f) => f && f.status !== 'done')) out.push('Every registration must be complete.');
  if (s.cash < IPO.cost) out.push(`The listing costs about ${cr(IPO.cost)} up front.`);
  if (s.hours < IPO.hours) out.push(`The prospectus takes ${IPO.hours} hours of your week.`);
  return out;
}

/** Once a week: investor replies, grant decisions, buyout offers and the IPO. */
export function weekMoney(s: GameState, ev: GameEvent[]) {
  const w = s.week;
  if (s.round) {
    for (const x of s.round.waiting.filter((x) => x.week <= w)) {
      const inv = INVESTORS.find((i) => i.id === x.investor)!;
      const j = judge(s, inv);
      if (j.score >= 0.65) { s.inbox.push(termSheet(s, inv, j.score)); note(s, ev, 'good', `${inv.name} sent a term sheet.`); }
      else note(s, ev, 'bad', `${inv.name} passed. ${j.worst}`);
    }
    s.round.waiting = s.round.waiting.filter((x) => x.week > w);
    // a round left with no one waiting and no open term sheet for a long time closes itself
    const open = s.inbox.some((m) => m.key.startsWith('termsheet') && !m.answered);
    if (!open && !s.round.waiting.length && w - s.round.week >= 16) { note(s, ev, 'info', 'Your round has gone quiet. Open it again when the numbers are better.'); s.round = undefined; }
  }
  for (const g of GRANTS) {
    const st = s.grants[g.id];
    if (!st || st.status !== 'applied' || st.decide > w) continue;
    const all = signals(s);
    const p = clamp(0.3 + (s.product - g.minProduct) / 100 + tagCount(s, 'honest') * 0.03 - tagCount(s, 'shortcut') * 0.05 - sig(all, 'filings_overdue') * 0.2, 0.1, 0.8);
    if (rand(s) < p) {
      st.status = 'won';
      if (g.amount) { s.cash += g.amount; s.month.items.push({ label: g.name, amount: g.amount }); }
      if (g.computeCut) { const l = s.chain.gpu; if (l) l.extra = Math.max(-0.3, l.extra + g.computeCut); }
      note(s, ev, 'good', `${g.name} approved${g.amount ? `: ${cr(g.amount)}` : ''}.`);
    } else { st.status = 'lost'; note(s, ev, 'bad', `${g.name} turned you down. The committee wanted a stronger product.`); }
  }
  // buyout offers: a few a year once the company is real, more often when money is short
  if (s.launched && s.customers > 0 && !s.ipo && w % 13 === 7 && !s.inbox.some((m) => m.key === 'buyout' && !m.answered)) {
    const short = sig(signals(s), 'runway');
    if (rand(s) < 0.12 + short * 0.25) {
      const price = Math.round(valuation(s) * (0.6 + rand(s) * 0.6) / 1e5) * 1e5;
      s.inbox.push({
        id: newId(s, 'bo'), key: 'buyout', from: 'Sanjay Nair', title: 'An offer to buy the company', week: w, expiresWeek: w + 3,
        text: `A large Indian group wants to buy ${s.company.name} outright for ${cr(price)}. Your ${Math.round(s.own)}% would be worth ${cr((price * s.own) / 100)}.`,
        why: short > 0.4 ? 'Buyers move when they sense a company is short of money.' : 'Your growth caught the attention of a bigger player.',
        choices: [
          { label: `Sell for ${cr(price)}`, effect: { sell: price }, result: 'The papers are signed. The company is theirs.', tags: ['careful'] },
          { label: 'Not for sale', effect: { trust: -5 }, result: 'You keep building.', tags: ['risk'] },
        ],
      });
    }
  }
  if (s.ipo && w >= s.ipo.ready) {
    const rev = revenueMonth(s);
    if (rev >= IPO.revenueMonth * 0.8) {
      const mcap = Math.round(rev * 12 * 8 * (1 + clamp(growth(s) * 3, -0.3, 1)));
      const payout = (mcap * s.own) / 100;
      s.ended = { kind: 'ipo', week: w, payout, text: `${s.company.name} listed on the NSE at a value of ${cr(mcap)}. Your ${Math.round(s.own)}% is worth ${cr(payout)}.` };
      note(s, ev, 'end', s.ended.text);
    } else {
      s.ipo = undefined;
      s.brand = clamp(s.brand - 8);
      note(s, ev, 'bad', 'Revenue fell while the prospectus was with SEBI. The bankers pulled the IPO.');
    }
  }
}

/** Selling shares, or the whole company, when a message choice says so. */
export function applyMoneyEffect(s: GameState, e: { equity?: { investor: string; stage: string; pct: number; amount: number }; sell?: number }, ev: GameEvent[]) {
  if (e.equity) {
    const q = e.equity;
    s.own = Math.round(s.own * (1 - q.pct / 100) * 100) / 100;
    s.cash += q.amount;
    s.month.items.push({ label: `${roundOf(q.stage).name}: ${q.investor}`, amount: q.amount });
    s.raised.push({ stage: q.stage, investor: q.investor, amount: q.amount, pct: q.pct, week: s.week });
    s.round = undefined;
    for (const m of s.inbox) if (m.key.startsWith('termsheet') && !m.answered) m.answered = { choice: m.choices.length - 1, result: 'The round closed with someone else.', late: false };
    note(s, ev, 'good', `${roundOf(q.stage).name} closed: ${cr(q.amount)} for ${q.pct}%. You now own ${s.own}%.`);
  }
  if (e.sell) {
    const payout = (e.sell * s.own) / 100;
    s.ended = { kind: 'acquired', week: s.week, payout, text: `You sold ${s.company.name} for ${cr(e.sell)}. Your share: ${cr(payout)}.` };
    note(s, ev, 'end', s.ended.text);
  }
}

/** What the Money screen shows. */
export function moneyView(s: GameState) {
  const st = nextStage(s);
  return {
    own: s.own, raised: s.raised.map((r) => ({ ...r, name: roundOf(r.stage).name })),
    next: { ...st, readiness: readiness(s, st), valuation: valuation(s, st) },
    revenueMonth: revenueMonth(s), growth: growth(s),
    round: s.round ? { ...s.round, name: roundOf(s.round.stage).name } : null,
    investors: s.round ? INVESTORS.filter((i) => i.stages.includes(s.round!.stage as StageId)).map((i) => ({ ...i, pitched: s.round!.pitched.includes(i.id), waiting: s.round!.waiting.some((x) => x.investor === i.id), focus: !i.sectors || i.sectors.includes(s.company.sector) })) : [],
    grants: GRANTS.filter((g) => (!g.sectors || g.sectors.includes(s.company.sector)) && (!g.cities || g.cities.includes(s.company.city))).map((g) => ({ ...g, state: s.grants[g.id]?.status ?? null, decideIn: s.grants[g.id] ? Math.max(0, s.grants[g.id].decide - s.week) : null, blocker: s.grants[g.id] ? null : grantBlocker(s, g) })),
    ipo: s.ipo ? { readyIn: Math.max(0, s.ipo.ready - s.week) } : null,
    ipoBlockers: ipoBlockers(s),
    hours: MONEY_HOURS,
  };
}
