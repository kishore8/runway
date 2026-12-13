/*
 * Things to play while you wait for the next month. Each is real founder work, short, and different
 * every time. Pure helpers here (content, generators, scoring); the engine applies the results.
 *
 *  - Negotiation: haggle over a few rounds; the other side has a hidden limit and reacts to your offers.
 *  - Sprint planning: fit the most valuable work into your team's two-week capacity.
 *  - Hiring draft: pick two people for a project; skills, speed and chemistry decide how it goes.
 *  - Explore the city: visit two places; each can turn up something useful, or nothing.
 *
 * r(n) is a seeded random in [0,1) for slot n, so a window's content is the same on every device.
 */

/* ---------- negotiation ---------- */
export const NEG_KINDS = [
  { k: 'customer', dir: 1, n: 'A customer contract', who: 'Purchase head at a large company', unit: 'a one-year contract',
    open: 'They want your product for a year and ask what it costs. They open with a low number.',
    win: 'Contract signed. A quarter is paid up front.' },
  { k: 'supplier', dir: -1, n: 'A supplier price', who: 'Owner of your main supplier', unit: 'a year of supplies',
    open: 'Your main supplier wants to raise prices for next year. They open high.',
    win: 'New supplier price agreed. Your running costs come down.' },
];
/** A negotiation for this window. base: a sensible deal size for this company. */
export function negGen(r: any, base: any) {
  const K = NEG_KINDS[Math.floor(r(1) * NEG_KINDS.length)];
  if (K.dir === 1) { const lim = Math.round(base * (0.9 + r(2) * 0.6)), cur = Math.round(lim * (0.55 + r(3) * 0.15)); return { k: K.k, dir: 1, lim, cur, start: cur, pat: 3, round: 0, log: [] }; }
  const lim = Math.round(base * (0.6 + r(2) * 0.3)), cur = Math.round(lim * (1.35 + r(3) * 0.25));
  return { k: K.k, dir: -1, lim, cur, start: cur, pat: 3, round: 0, log: [] };
}
/** The range a player can offer in (slider 0..100 maps to it). */
export const negRange = (n: any) => (n.dir === 1 ? [n.start, Math.round(n.start * 2.4)] : [Math.round(n.start * 0.35), n.start]);
export const negAmount = (n: any, p: any) => { const [a, b] = negRange(n); return Math.round(a + (b - a) * Math.max(0, Math.min(100, p)) / 100); };
/** Your offer P. Returns {deal, walk, cue, cur}. Too greedy costs patience; out of patience, they walk. */
export function negStep(n: any, P: any) {
  const over = n.dir * (P - n.lim) / n.lim; // > 0: more than they can accept
  n.round++;
  if (over <= 0) return { deal: P, cue: 'They shake hands.' };
  if (over > 0.15) n.pat--;
  if (n.pat <= 0) return { walk: true, cue: 'They thank you for your time and leave the room.' };
  n.cur = n.dir === 1 ? Math.round(n.cur + (n.lim - n.cur) * 0.45) : Math.round(n.cur - (n.cur - n.lim) * 0.45);
  const cue = over > 0.3 ? 'They laugh. "That is not a serious number."' : over > 0.12 ? 'They frown. "That is steep. We can move a little."' : 'They pause. "We are close."';
  if (n.round >= 5) return { final: true, cue: `${cue} "This is our final offer."` };
  return { cue };
}
/** 0..1: how much of the possible gain you captured. */
export const negScore = (n: any, P: any) => Math.max(0, Math.min(1, n.dir === 1 ? (P - n.start) / Math.max(1, n.lim - n.start) : (n.start - P) / Math.max(1, n.start - n.lim)));

/* ---------- sprint planning ---------- */
// v: base value; why: which company pressure makes it worth more (brain pressure keys)
export const SPRINT_ITEMS = [
  { id: 'checkout', n: 'Faster checkout', pts: 3, v: 5, tag: 'growth', fx: { usersPct: 1.5 } },
  { id: 'referral', n: 'Referral programme', pts: 4, v: 6, tag: 'growth', fx: { usersPct: 2.5 } },
  { id: 'annual', n: 'Annual plan option', pts: 3, v: 5, tag: 'revenue', fx: { cashM: 0.3 } },
  { id: 'pricing', n: 'Pricing page test', pts: 2, v: 3, tag: 'revenue', fx: { cashM: 0.15 } },
  { id: 'bugs', n: 'Fix the top five bugs', pts: 3, v: 4, tag: 'quality', fx: { hype: 1, morale: 2 }, why: 'support' },
  { id: 'help', n: 'Help centre articles', pts: 2, v: 3, tag: 'quality', fx: { usersPct: 0.5, hype: 1 }, why: 'support' },
  { id: 'servers', n: 'Server upgrade', pts: 4, v: 4, tag: 'reliability', fx: { morale: 1, hype: 1 }, why: 'capacity' },
  { id: 'debt', n: 'Pay down tech debt', pts: 5, v: 4, tag: 'quality', fx: { morale: 4 } },
  { id: 'onboard', n: 'Onboarding emails', pts: 2, v: 4, tag: 'growth', fx: { usersPct: 1 } },
  { id: 'dark', n: 'Dark mode', pts: 3, v: 1, tag: 'vanity', fx: { hype: 1 } },
  { id: 'admin', n: 'Admin dashboard for big customers', pts: 5, v: 6, tag: 'revenue', fx: { cashM: 0.35 } },
  { id: 'security', n: 'Security review', pts: 3, v: 3, tag: 'reliability', fx: { hype: 1 }, why: 'security' },
];
/** Six backlog items for this window, valued for this company (its pressures make some work worth more). */
export function sprintGen(r: any, cap: any, press: any) {
  const pool = [...SPRINT_ITEMS], out = [];
  for (let i = 0; i < 6; i++) { const j = Math.floor(r(10 + i) * pool.length); out.push(pool.splice(j, 1)[0]); }
  const items = out.map((x) => ({ ...x, v: x.v + (x.why && press.includes(x.why) ? 4 : 0) }));
  return { cap, items };
}
/** The best value that fits, for scoring (six items: try every set). */
export function sprintBest(sp: any) {
  let best = 0;
  for (let m = 0; m < 64; m++) { let p = 0, v = 0; for (let i = 0; i < 6; i++) if (m & (1 << i)) { p += sp.items[i].pts; v += sp.items[i].v; } if (p <= sp.cap && v > best) best = v; }
  return best;
}
export const demandLabel = (v: any) => (v >= 8 ? 'Customers keep asking for this' : v >= 5 ? 'Some customers want this' : v >= 3 ? 'Nice to have' : 'Nobody has asked');

/* ---------- hiring draft ---------- */
const TRAITS = [
  { k: 'mentor', n: 'Mentor', d: 'Makes the people around them better' },
  { k: 'lone', n: 'Lone wolf', d: 'Brilliant alone, hard to work with' },
  { k: 'hustler', n: 'Hustler', d: 'Fast, sometimes sloppy' },
  { k: 'perfect', n: 'Perfectionist', d: 'Careful, sometimes slow' },
  { k: 'calm', n: 'Calm', d: 'Steady under pressure' },
];
export const DRAFT_PROJECTS = [
  { id: 'payments', n: 'Ship a payments feature in two weeks', need: { skill: 2, speed: 2, team: 1 }, fx: { usersPct: 2 } },
  { id: 'launch', n: 'Launch in a new neighbourhood', need: { skill: 1, speed: 2, team: 2 }, fx: { usersPct: 2.5 } },
  { id: 'rescue', n: 'Win back an angry big customer', need: { skill: 2, speed: 1, team: 2 }, fx: { hype: 3, usersPct: 1 } },
  { id: 'audit', n: 'Get ready for an investor\'s due diligence', need: { skill: 3, speed: 1, team: 1 }, fx: { warm: 1 } },
];
const ROLESD = ['Engineer', 'Designer', 'Marketer', 'Sales rep', 'Operations lead'];
export function draftGen(r: any, firstNames: any) {
  const P = DRAFT_PROJECTS[Math.floor(r(30) * DRAFT_PROJECTS.length)];
  const cands = [];
  for (let i = 0; i < 5; i++) {
    const s = (n: any) => 1 + Math.floor(r(40 + i * 7 + n) * 5);
    cands.push({ n: firstNames[Math.floor(r(80 + i) * firstNames.length)] || `Candidate ${i + 1}`, role: ROLESD[Math.floor(r(90 + i) * ROLESD.length)], skill: s(1), speed: s(2), team: s(3), ask: Math.round((0.8 + r(100 + i) * 0.6) * 100) / 100, trait: TRAITS[Math.floor(r(110 + i) * TRAITS.length)] });
  }
  return { p: P, cands };
}
export function draftValue(P: any, a: any, b: any) {
  const w = P.need; let v = (a.skill + b.skill) * w.skill + (a.speed + b.speed) * w.speed + (a.team + b.team) * w.team;
  const t = [a.trait.k, b.trait.k];
  if (t.includes('mentor')) v += 4;
  if (t[0] === 'lone' && t[1] === 'lone') v -= 8; else if (t.includes('lone')) v -= 2;
  if (t.includes('hustler') && t.includes('perfect')) v -= 3;
  if (t.includes('calm')) v += 2;
  v -= Math.max(0, a.ask - 1.2) * 10 + Math.max(0, b.ask - 1.2) * 10;
  return v;
}
export function draftBest(d: any) { let best = -1e9; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) best = Math.max(best, draftValue(d.p, d.cands[i], d.cands[j])); return best; }
export function draftWorst(d: any) { let w = 1e9; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) w = Math.min(w, draftValue(d.p, d.cands[i], d.cands[j])); return w; }

/* ---------- explore the city ---------- */
// each place: outcomes with a chance p; fx uses the engine's keys plus warm, hireDisc, rival, opsCut
export const PLACES = [
  { id: 'college', n: 'A college campus', icon: '🎓', out: [
    { p: 0.55, t: 'A final-year student wants to intern with you. Your next hire costs 20% less.', fx: { hireDisc: 0.2 } },
    { p: 0.45, t: 'It is exam week. The corridors are empty.', fx: {} }] },
  { id: 'rival', n: 'Your rival\'s busiest store', icon: '🕵️', out: [
    { p: 0.65, t: 'Their queue is long and the staff look tired. You note what customers complain about.', fx: { rival: -0.05 } },
    { p: 0.35, t: 'Their manager recognises you. Awkward smiles all round.', fx: { hype: -1 } }] },
  { id: 'cafe', n: 'The startup café', icon: '☕', out: [
    { p: 0.3, t: 'An angel at the next table asks what you are building. A warm intro: +4 in your next pitch.', fx: { warm: 1 } },
    { p: 0.7, t: 'Good chai, a quiet hour to think.', fx: { morale: 1 } }] },
  { id: 'cowork', n: 'A co-working space', icon: '💼', out: [
    { p: 0.5, t: 'Two teams there need exactly what you sell. New customers.', fx: { usersPct: 1 } },
    { p: 0.5, t: 'You practise your pitch on three strangers. It gets sharper.', fx: { hype: 1 } }] },
  { id: 'market', n: 'The wholesale market', icon: '🏪', out: [
    { p: 0.5, t: 'A supplier offers a better rate for a longer contract. Running costs come down 2%.', fx: { opsCut: 2 } },
    { p: 0.5, t: 'Prices are the same everywhere this week.', fx: {} }] },
  { id: 'meetup', n: 'A founders\' meetup', icon: '🤝', out: [
    { p: 0.45, t: 'A founder two years ahead of you shares the mistake that nearly killed them. Your team hears the story.', fx: { morale: 2 } },
    { p: 0.3, t: 'Someone there is hiring for the same role as you. You swap notes on salaries.', fx: { hireDisc: 0.1 } },
    { p: 0.25, t: 'Mostly people selling things to founders.', fx: {} }] },
];
export const explorePick = (place: any, roll: any) => { let a = 0; for (const o of place.out) { a += o.p; if (roll < a) return o; } return place.out[place.out.length - 1]; };
