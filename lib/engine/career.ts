/* Career map and the founder's life: progress across companies, not just inside one.

   The career map is five chapters of stops, from the garage to an exit. Stops come from what you have
   already done across all your companies (badges, the furthest stage reached, your founder level,
   playbook cards, your crew), plus the company you are running now. The next stop is always shown.

   Your life: where you live follows what you have taken home from exits (and, while a company runs, a
   little of what your shares are worth on paper). It is how the game shows the founder's own story. */

export type CareerIn = {
  badges: string[]; bestGoal: number; best: string | null; level: number; runs: number;
  cards: number; crew: number; earned: number; now?: { badges: string[]; goal: number } | null;
};
type Stop = { id: string; n: string; d: string; ok: (x: CareerIn & { all: Set<string>; goal: number }) => boolean };
const B = (id: string) => (x: any) => x.all.has(id);

export const CHAPTERS: { n: string; stops: Stop[] }[] = [
  { n: 'The garage', stops: [
    { id: 'start', n: 'Start a company', d: 'Every founder starts somewhere.', ok: (x) => x.runs > 0 || !!x.now },
    { id: 'pvt', n: 'Incorporate', d: 'Register your company.', ok: B('pvt') },
    { id: 'hire1', n: 'First hire', d: 'Grow beyond yourself.', ok: B('hire1') },
    { id: 'profit', n: 'In the black', d: 'A month with a net profit.', ok: B('profit') },
  ] },
  { n: 'Traction', stops: [
    { id: 'rocket', n: 'Rocket month', d: 'Grow revenue 20% in a month.', ok: B('rocket') },
    { id: 'clean', n: 'Paperwork pro', d: 'Nothing overdue after incorporating.', ok: B('clean') },
    { id: 'crore', n: 'Crore club', d: 'Big yearly revenue: the Crore club badge.', ok: B('crore') },
    { id: 'lvl3', n: 'Founder level 3', d: 'Reputation from your companies.', ok: (x) => x.level >= 3 },
  ] },
  { n: 'Funded', stops: [
    { id: 'seed', n: 'Close a seed round', d: 'Your first investors.', ok: (x) => x.goal >= 1 || x.all.has('seed') },
    { id: 'cards25', n: '25 playbook cards', d: 'Lessons from real founders, collected.', ok: (x) => x.cards >= 25 },
    { id: 'seriesA', n: 'Series A', d: 'Proof the model works.', ok: (x) => x.goal >= 2 },
    { id: 'fort', n: 'Fortress', d: 'Block 5 rival raids.', ok: B('fort') },
  ] },
  { n: 'Scale', stops: [
    { id: 'cities3', n: 'Three cities', d: 'Go beyond your home city.', ok: B('cities3') },
    { id: 'team10', n: 'A real team', d: 'Ten people on the payroll.', ok: B('team10') },
    { id: 'crew3', n: 'A crew of three', d: 'People who would follow you to your next company.', ok: (x) => x.crew >= 3 },
    { id: 'seriesB', n: 'Series B', d: 'Money to scale.', ok: (x) => x.goal >= 3 },
  ] },
  { n: 'The exit', stops: [
    { id: 'unicorn', n: 'Unicorn', d: 'Valued at over a billion dollars.', ok: B('unicorn') },
    { id: 'exit', n: 'A good exit', d: 'An IPO, or a sale that pays you.', ok: (x) => x.best === 'ipo' || x.best === 'acq' },
    { id: 'ipo', n: 'Ring the bell', d: 'List on the stock exchange.', ok: (x) => x.best === 'ipo' || x.all.has('ipo') },
    { id: 'legend', n: 'Legend', d: 'Founder level 8.', ok: (x) => x.level >= 8 },
  ] },
];

export function careerMap(x: CareerIn) {
  const all = new Set([...(x.badges || []), ...((x.now && x.now.badges) || [])]), goal = Math.max(x.bestGoal || 0, (x.now && x.now.goal) || 0);
  const X = { ...x, all, goal };
  let next: { ch: number; id: string } | null = null;
  const chapters = CHAPTERS.map((c, ci) => ({ n: c.n, stops: c.stops.map((s) => { const done = !!s.ok(X); if (!done && !next) next = { ch: ci, id: s.id }; return { id: s.id, n: s.n, d: s.d, done }; }) }));
  const done = chapters.reduce((a, c) => a + c.stops.filter((s) => s.done).length, 0), total = chapters.reduce((a, c) => a + c.stops.length, 0);
  return { chapters, next, done, total };
}

/* ---------- your life ---------- */
export const HOMES = [
  { at: 0, n: 'A PG room', d: 'A shared room, a shared bathroom and a lot of instant noodles.', icon: '🛏️' },
  { at: 2e6, n: 'A 1BHK on rent', d: 'Your own kitchen. Your mother is relieved.', icon: '🏠' },
  { at: 2e7, n: 'A 2BHK of your own', d: 'A home loan, a balcony and a spare room for visiting family.', icon: '🏡' },
  { at: 2e8, n: 'A big flat in the city', d: 'Paid off. Three bedrooms and a view.', icon: '🏙️' },
  { at: 1e9, n: 'A house with a garden', d: 'Room for the family, a garden, and time to enjoy it.', icon: '🌳' },
];
/** where the founder lives: from what they have taken home, plus a fifth of what their shares are worth now */
export function homeOf(earned: number, paper = 0) {
  const w = Math.max(0, earned) + Math.max(0, paper) * 0.2;
  let i = 0; for (let k = 0; k < HOMES.length; k++) if (w >= HOMES[k].at) i = k;
  const next = HOMES[i + 1] || null;
  return { ...HOMES[i], i, wealth: Math.round(w), next: next ? { n: next.n, icon: next.icon, need: Math.max(0, Math.round(next.at - w)) } : null };
}
