/*
 * The brain as a game director. It sits on top of the signals (brain.ts) and decides what the player meets, and when:
 *
 * 1. Founder profile: six skills (money, customers, product, people, compliance, fundraising), learned each week from
 *    what you chose and what happened. The weakest skill gets a daily goal and gentler advice.
 * 2. Pacing: a tension level from the pressure signals and recent bad news. The mood moves calm → build-up → crisis
 *    → breather. In a crisis threats are held back and help is favoured; after a long calm, a challenge is favoured.
 * 3. Visitors: in real time while you play, a story arrives at the gate every 6 to 18 minutes (fewer when you already
 *    have people waiting), chosen by the signals and the mood.
 * 4. Daily goals and a daily chest: three goals a day (one for your weakest skill), XP for each, and a founder level.
 * 5. A rival that learns you: a named company in your sector. Every 8 to 12 weeks it counters your strongest habit.
 *
 * Honest note: these are transparent rules and running averages, not a trained network. Every weight is in this file.
 */
import { type GameState, type GameEvent, type Message, type Tag, rand, note, newId, clamp, active, isDone } from '../state.ts';
import { signals, sig } from './brain.ts';
import { tagCount } from './memory.ts';
import { sectorOf } from './economy.ts';

export type Skill = 'money' | 'customers' | 'product' | 'people' | 'compliance' | 'fundraising';
export const SKILLS: Record<Skill, string> = { money: 'Money', customers: 'Customers', product: 'Product', people: 'People', compliance: 'Compliance', fundraising: 'Fundraising' };
export type Mood = 'calm' | 'buildup' | 'crisis' | 'breather';
export type Goal = { id: string; text: string; skill?: Skill; count: string; need: number; base: number; xp: number; done?: boolean };
export type Brain = {
  profile: Record<Skill, number>; tension: number; mood: Mood; calm: number;
  nextVisit: number; visits: number[];
  day: string; goals: Goal[]; chest: string; xp: number; counts: Record<string, number>;
  rival: { name: string; strength: number; habit: string; next: number; moves: number; customers?: number; level?: number; raised?: number; alive?: boolean; news?: { week: number; text: string; good: boolean }[]; ahead?: number };
};

const RIVALS: Record<string, string[]> = {
  qcom: ['Zappit', 'Minute Mart'], saas: ['Ledgerwise', 'Bahi Cloud'], coffee: ['Bean Theory', 'Kaapi Kult'], upi: ['PayPal-ish Pe', 'Tez Rupee'],
  edtech: ['Gyaan Box', 'Toppr Plus'], kitchen: ['Dabba Express', 'Rasoi Hub'], defence: ['Astra Aerial', 'Garuda Drones'], space: ['Orbitra', 'Vyom Labs'],
  ai: ['Bharat LLM', 'Lipi AI'], diag: ['TestKart', 'Pathwise'], lend: ['QuickUdhaar', 'Credsetu'], ev: ['ChargeKaro', 'Volta Hubs'],
  agri: ['FarmLink', 'Sabzi Direct'], skin: ['Glowkind', 'Twak Labs'], chip: ['Indus Silicon', 'Nila Semi'],
};
const MIN = 60000;
const dayOf = (now: number) => new Date(now + 5.5 * 3600000).toISOString().slice(0, 10); // the day in India

export function brainOf(s: GameState): Brain {
  if (!s.brain) {
    const names = RIVALS[s.company.sector] ?? ['Rival Co'];
    s.brain = {
      profile: { money: 50, customers: 50, product: 50, people: 50, compliance: 50, fundraising: 50 }, tension: 0.2, mood: 'calm', calm: 0,
      nextVisit: 0, visits: [], day: '', goals: [], chest: '', xp: 0, counts: {},
      rival: { name: names[s.rng % names.length], strength: 0.2, habit: '', next: 10, moves: 0 },
    };
  }
  return s.brain as Brain;
}

export const founderLevel = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 40));
export const xpForLevel = (lv: number) => (lv - 1) * (lv - 1) * 40;

/** Weekly: learn the profile, move the tension and the mood, let the rival act. */
export function brainWeek(s: GameState, ev: GameEvent[]) {
  const b = brainOf(s), all = signals(s);
  // 1. skills, as running averages of what this week shows (0 = struggling, 100 = strong)
  const runway = sig(all, 'runway'), churn = sig(all, 'churn_high'), overdue = sig(all, 'filings_overdue');
  const week: Record<Skill, number> = {
    money: 100 * (1 - runway) * 0.7 + 30 * Math.min(1, tagCount(s, 'frugal') / 5),
    customers: 100 * (1 - churn) * 0.6 + 40 * Math.min(1, (s.customers > 0 ? 1 : 0) * (0.3 + tagCount(s, 'customer') / 6)),
    product: Math.min(100, s.product * 1.1),
    people: 100 * (1 - sig(all, 'morale_low')) * 0.7 + 30 * Math.min(1, tagCount(s, 'people') / 5),
    compliance: 100 * (1 - overdue) * 0.8 + (isDone(s, 'inc') ? 20 : 0),
    fundraising: Math.min(100, 30 + (s.raised?.length ?? 0) * 18 + tagCount(s, 'honest') * 3 - tagCount(s, 'shortcut') * 6),
  };
  for (const k of Object.keys(week) as Skill[]) b.profile[k] = Math.round(clamp(b.profile[k] * 0.75 + clamp(week[k]) * 0.25));
  // 2. tension: the strongest pressure, plus this week's bad news
  const pressure = Math.max(0, ...all.filter((x) => !x.good).map((x) => x.level));
  const bad = ev.filter((e) => e.kind === 'bad').length;
  b.tension = clamp(b.tension * 0.6 + (pressure * 0.7 + Math.min(1, bad / 3) * 0.3) * 0.4, 0, 1);
  const was = b.mood;
  b.mood = b.tension > 0.7 ? 'crisis' : was === 'crisis' ? 'breather' : b.tension > 0.45 ? 'buildup' : 'calm';
  b.calm = b.mood === 'calm' ? b.calm + 1 : 0;
  // 3. the rival studies your strongest habit, grows with your success, and moves every 8 to 12 weeks
  b.rival.habit = habit(s);
  // they get stronger slowly, faster when you raise money (they hear about it), and weaker while you lead your market
  const yourShare = s.customers / Math.max(1, s.customers + (b.rival.customers ?? 0));
  b.rival.strength = clamp(b.rival.strength + 0.004 + (s.customers > 0 ? 0.003 : 0) - (yourShare > 0.6 ? 0.012 : 0), 0.1, 0.95);
  if (b.rival.alive !== false) {
    rivalGrow(s, b, ev);
    if (s.launched && s.week >= b.rival.next && b.mood !== 'crisis') { rivalMove(s, b); b.rival.next = s.week + 8 + Math.floor(rand(s) * 5); }
  }
}

/** The rival is a real company: it wins customers from the same market, raises money and grows its building. */
function rivalGrow(s: GameState, b: Brain, ev: GameEvent[]) {
  const r = b.rival, sec = sectorOf(s);
  r.customers ??= 0; r.level ??= 1; r.raised ??= 0; r.news ??= []; r.ahead ??= 0;
  const headline = (text: string, good: boolean) => { r.news!.unshift({ week: s.week, text, good }); r.news = r.news!.slice(0, 12); note(s, ev, good ? 'good' : 'bad', text); };
  if (s.week < 3) return; // they start a few weeks after you
  // they grow faster when stronger, and slower when your product and brand beat theirs
  const theirEdge = 0.4 + r.strength * 0.8, yourEdge = 0.4 + (s.product / 100) * 0.6 + (s.brand / 100) * 0.4;
  // they chase a size close to yours (bigger when they are strong), and close the gap faster when their edge beats yours
  const target = s.customers * (0.5 + r.strength * 0.9) + sec.market * 0.003 * r.strength + sec.founderSale * 2;
  r.customers = Math.max(0, r.customers + (target - r.customers) * 0.07 * (theirEdge / yourEdge));
  // money and size
  const share = s.customers + r.customers > 0 ? s.customers / (s.customers + r.customers) : 0.5;
  const lvl = 1 + Math.min(4, Math.floor(Math.log10(1 + r.customers * sec.arpu / 1e5)));
  if (lvl > r.level) { r.level = lvl; headline(`${r.name} moved into a bigger office.`, false); }
  if (rand(s) < 0.03 + r.strength * 0.04 && r.customers > 20) {
    const amt = Math.round(Math.max(2e7, r.customers * sec.arpu * 12 * 3) / 1e7) * 1e7;
    r.raised += amt; r.strength = clamp(r.strength + 0.05, 0.1, 0.95);
    headline(`${r.name} raised ₹${(amt / 1e7).toFixed(0)} crore. Expect them to spend it against you.`, false);
  }
  // winning: hold a big lead for long enough and they give up, or offer to sell
  r.ahead = share > 0.8 && s.customers > 50 ? r.ahead + 1 : 0;
  if (r.ahead >= 8 && !s.inbox.some((m) => m.key === 'rival-sale' && !m.answered)) {
    const price = Math.round(r.customers * sec.arpu * 12 / 1e5) * 1e5 + 500000;
    s.inbox.unshift(msg(s, r.name, `${r.name} wants to sell to you`, `They are running out of money. Their founders offer you the company, with its ${Math.round(r.customers).toLocaleString('en-IN')} customers, for ₹${(price / 1e5).toFixed(1)} lakh.`,
      'You held more than 80% of your market for two months.', [
        { label: 'Buy them', cash: price, effect: { customers: Math.round(r.customers * 0.6) }, tags: ['growth'], result: `${r.name} is now part of ${s.company.name}. Most of their customers stayed.` },
        { label: 'Let them close', effect: {}, tags: ['frugal'], result: `${r.name} shut down. Some of their customers will find you anyway.` },
      ], 'rival-sale'));
    r.alive = false;
    headline(`${r.name} is giving up. You won your market.`, true);
  } else if (share < 0.3 && s.customers > 0 && rand(s) < 0.15) headline(`${r.name} now has ${Math.round(r.customers).toLocaleString('en-IN')} customers to your ${Math.round(s.customers).toLocaleString('en-IN')}.`, false);
}

/** What you lean on most, as the rival sees it. */
function habit(s: GameState): string {
  const sec = sectorOf(s);
  const opts: [string, number][] = [
    ['price', s.price < 0.92 ? (1 - s.price) * 8 : 0],
    ['marketing', s.marketing > 0 ? Math.min(3, s.marketing / Math.max(1, sec.cac * 20)) : 0],
    ['product', s.product > 55 ? (s.product - 50) / 20 : 0],
    ['customers', tagCount(s, 'customer') * 0.4],
    ['team', active(s).length > 4 ? active(s).length / 8 : 0],
  ];
  return opts.sort((a, b) => b[1] - a[1])[0][1] > 0.3 ? opts[0][0] : 'growth';
}

function rivalMove(s: GameState, b: Brain) {
  const r = b.rival, sev = 0.6 + r.strength; r.moves++;
  const M: Record<string, () => Message> = {
    price: () => msg(s, r.name, `${r.name} cut prices below yours`, `They have matched your discount and gone 10% lower, with a "switch and save" banner aimed at your customers.`,
      'They saw you compete on price.', [
        { label: 'Hold your price and remind customers why you are better', hours: 4, effect: { brand: 2 }, tags: ['customer'], lasting: [{ kind: 'churn', value: 1 + 0.08 * sev, weeks: 6, label: `${r.name}'s price war` }], result: 'Some leave for the cheaper option. Most stay.' },
        { label: 'Cut again', effect: {}, tags: ['growth', 'risk'], lasting: [{ kind: 'margin', value: -0.05 * sev, weeks: 10, label: `Price war with ${r.name}` }], result: 'Nobody leaves. Nobody makes money either.' },
      ]),
    marketing: () => msg(s, r.name, `${r.name} is bidding on your name`, `Search for ${s.company.name} and their ad comes first. Your cost to win a customer just went up.`,
      'They saw where your marketing money goes.', [
        { label: 'Outbid them', cash: Math.round(sectorOf(s).cac * 40), effect: {}, tags: ['growth'], result: 'You are back on top, for a price.' },
        { label: 'Lean on referrals instead', hours: 6, effect: { brand: 1 }, tags: ['frugal', 'customer'], lasting: [{ kind: 'cac', value: 1 + 0.12 * sev, weeks: 8, label: `${r.name} bidding on your name` }], result: 'Slower, cheaper, and nobody can bid on word of mouth.' },
      ]),
    product: () => msg(s, r.name, `${r.name} is calling your engineers`, 'Two of your best engineers got offers from them this week, at 30% more.',
      'They know your product is your edge.', [
        { label: 'Match the offers', cash: 120000, effect: { morale: 6 }, tags: ['people'], result: 'Both stay. Everyone else noticed.' },
        { label: 'Talk to them about the mission', hours: 6, effect: { morale: 2 }, tags: ['honest'], lasting: [{ kind: 'product', value: -0.15 * sev, weeks: 6, label: `An engineer left for ${r.name}` }], result: 'One stays. One goes.' },
      ]),
    customers: () => msg(s, r.name, `${r.name} is calling your best customers`, 'Your top accounts are getting personal calls and a free first month from them.',
      'They know your customers love you, so that is where they hit.', [
        { label: 'Call your top customers yourself, today', hours: 8, effect: { brand: 2 }, tags: ['customer'], result: 'Every one of them stays. One sends a referral.' },
        { label: 'Offer a loyalty discount', effect: {}, tags: ['growth'], lasting: [{ kind: 'margin', value: -0.03 * sev, weeks: 8, label: 'Loyalty discount against the rival' }], result: 'They stay, for less.' },
      ]),
    team: () => msg(s, r.name, `${r.name} raised a big round`, `They just raised money and are hiring in your city, at salaries you cannot match.`,
      'Your team is your strength, so they are coming for it.', [
        { label: 'Give the team stock options', effect: { morale: 8 }, tags: ['people'], result: 'People feel like owners. Nobody leaves.' },
        { label: 'Ride it out', effect: { morale: -6 }, tags: ['frugal'], result: 'A few people update their LinkedIn.' },
      ]),
    growth: () => msg(s, r.name, `${r.name} launched in your city`, `A copy of your business, better funded, opened down the road this week.`,
      'Your growth made them notice you.', [
        { label: 'Focus on what they cannot copy', hours: 6, effect: { product: 3 }, tags: ['careful'], result: 'You find the gap they missed.' },
        { label: 'Spend to stay ahead', cash: Math.round(sectorOf(s).cac * 30), effect: { brand: 3 }, tags: ['growth', 'risk'], result: 'Louder than them, for now.' },
      ]),
  };
  s.inbox.unshift((M[r.habit] ?? M.growth)());
}
function msg(s: GameState, from: string, title: string, text: string, why: string, choices: Message['choices'], key = 'rival'): Message {
  return { id: newId(s, 'rv'), key, from, title, text, why: `Your rival ${from} studies you. ${why}`, choices, week: s.week, expiresWeek: s.week + 2 };
}

/** How much the mood favours a story: in a crisis help, after a long calm a challenge. */
export function moodBias(s: GameState, about: string[] | undefined, good: boolean) {
  const b = brainOf(s);
  if (b.mood === 'crisis' || b.mood === 'breather') return good ? 1.8 : 0.35;
  if (b.mood === 'calm' && b.calm >= 3) return good ? 0.7 : 1.6;
  return 1;
}

/** Every action, and every few seconds while playing: goals, the daily chest, and visitors at the gate. */
export function brainTick(s: GameState, ev: GameEvent[], now: number, did: string | null, deliver: (s: GameState) => boolean) {
  const b = brainOf(s), today = dayOf(now);
  if (b.day !== today) { b.day = today; b.counts = {}; b.goals = newGoals(s, b); }
  if (did) b.counts[did] = (b.counts[did] ?? 0) + 1;
  for (const g of b.goals) if (!g.done && (b.counts[g.count] ?? 0) >= g.need) {
    g.done = true; gainXp(s, b, g.xp, ev); note(s, ev, 'good', `Goal done: ${g.text} (+${g.xp} XP)`);
  }
  // visitors: only while the player is here, never more than three waiting, at most six an hour
  b.visits = b.visits.filter((t) => now - t < 60 * MIN);
  const waiting = s.inbox.filter((m) => !m.answered).length;
  if (!b.nextVisit) b.nextVisit = now + 4 * MIN;
  if (now >= b.nextVisit && waiting < 3 && b.visits.length < 6 && !s.ended) {
    if (deliver(s)) { b.visits.push(now); note(s, ev, 'info', 'Someone is at the gate.'); }
    const pace = b.mood === 'crisis' ? 1.6 : b.mood === 'calm' ? 0.8 : 1;
    b.nextVisit = now + (6 + rand(s) * 12) * MIN * pace * (1 + waiting * 0.5);
  }
}

export function openChest(s: GameState, ev: GameEvent[], now: number): string | null {
  const b = brainOf(s), today = dayOf(now);
  if (b.chest === today) return 'Today\'s chest is already open. Come back tomorrow.';
  b.chest = today;
  const energy = 10 + Math.floor(rand(s) * 15);
  s.founder.energy = clamp(s.founder.energy + energy);
  // the longest running task finishes 15 minutes sooner
  const t = [...(s.tasks ?? [])].sort((x, y) => y.until - x.until)[0];
  if (t) t.until = Math.max(now, t.until - 15 * MIN);
  gainXp(s, b, 25, ev);
  note(s, ev, 'good', `Daily chest: +${energy} energy${t ? `, ${t.label.toLowerCase()} 15 minutes sooner` : ''}, +25 XP.`);
  return null;
}

function gainXp(s: GameState, b: Brain, xp: number, ev: GameEvent[]) {
  const before = founderLevel(b.xp); b.xp += xp;
  const after = founderLevel(b.xp);
  if (after > before) note(s, ev, 'good', `Founder level ${after}!`);
}

function newGoals(s: GameState, b: Brain): Goal[] {
  const weakest = (Object.keys(b.profile) as Skill[]).sort((x, y) => b.profile[x] - b.profile[y])[0];
  const forSkill: Record<Skill, Omit<Goal, 'id' | 'base'>> = {
    money: { text: 'Collect your payments twice', skill: 'money', count: 'collect', need: 2, xp: 40 },
    customers: { text: s.launched ? 'Go out and sell 3 times' : 'Run 2 product sprints towards launch', skill: 'customers', count: s.launched ? 'sell' : 'build', need: s.launched ? 3 : 2, xp: 40 },
    product: { text: 'Run 3 product sprints', skill: 'product', count: 'build', need: 3, xp: 40 },
    people: { text: 'Hire someone', skill: 'people', count: 'hire', need: 1, xp: 50 },
    compliance: { text: 'File something yourself', skill: 'compliance', count: 'file', need: 1, xp: 40 },
    fundraising: { text: 'Pitch an investor', skill: 'fundraising', count: 'pitch', need: 1, xp: 50 },
  };
  const general: Omit<Goal, 'id' | 'base'>[] = [
    { text: 'Answer 2 visitors', count: 'reply', need: 2, xp: 30 },
    { text: 'End 2 weeks', count: 'endWeek', need: 2, xp: 30 },
    { text: 'Run 2 product sprints', count: 'build', need: 2, xp: 30 },
    { text: 'Collect your payments', count: 'collect', need: 1, xp: 25 },
  ];
  const pick = [forSkill[weakest], ...general.filter((g) => g.count !== forSkill[weakest].count)].slice(0, 3);
  return pick.map((g, i) => ({ ...g, id: `g${i}`, base: 0 }));
}

/** What the Brain screen shows. */
export function brainView(s: GameState, now: number) {
  const b = brainOf(s);
  const lv = founderLevel(b.xp);
  return {
    profile: (Object.keys(SKILLS) as Skill[]).map((k) => ({ key: k, name: SKILLS[k], value: b.profile[k] })),
    weakest: (Object.keys(b.profile) as Skill[]).sort((x, y) => b.profile[x] - b.profile[y])[0],
    mood: b.mood, tension: b.tension,
    moodText: { calm: 'Quiet for now. The brain will test you soon.', buildup: 'Pressure is building. Prepare.', crisis: 'Crisis. The brain is holding back new threats and sending help.', breather: 'A breather after the storm. Use it to rebuild.' }[b.mood],
    goals: b.goals.map((g) => ({ ...g, have: Math.min(g.need, b.counts[g.count] ?? 0) })),
    chestReady: b.chest !== dayOf(now),
    xp: b.xp, level: lv, levelFrom: xpForLevel(lv), levelTo: xpForLevel(lv + 1),
    share: s.customers + (b.rival.alive === false ? 0 : b.rival.customers ?? 0) > 0 ? s.customers / (s.customers + (b.rival.alive === false ? 0 : b.rival.customers ?? 0)) : 0.5,
    rival: { ...b.rival, customers: Math.round(b.rival.customers ?? 0), level: b.rival.level ?? 1, alive: b.rival.alive !== false, news: b.rival.news ?? [], habitText: { price: 'your low prices', marketing: 'your marketing spend', product: 'your product', customers: 'your loyal customers', team: 'your team', growth: 'your growth' }[b.rival.habit || 'growth'] },
    nextVisitIn: Math.max(0, b.nextVisit - now),
  };
}

export type { Tag };
