/*
 * Two fires, one team.
 *
 * Most hard decisions are not "what should I do about this?" but "which of these do I leave burning?". This takes the
 * two problems the company really has today and asks the founder to choose. The one left alone is looked at again three
 * months later: still bad, and it costs what was at stake; fixed in the meantime, and nothing happens.
 *
 * Pure rules: core.ts measures the problems, applies each fix and settles what was left.
 */
export type Id = 'support' | 'ops' | 'team' | 'customers' | 'rival' | 'costs' | 'growth';
export type Fire = { id: Id; score: number; fact: string };
export type Left = { id: Id; at: number; mi: number; half?: boolean; pick: string };

type Def = { n: string; fix: string; con: string; pro: string; fx: Record<string, number>; t: string; bad: string; good: string };
export const FIRES: Record<Id, Def> = {
  support: { n: 'Support', fix: 'Clear the support queue', pro: 'customers get answers for four months', con: '', fx: {}, t: 'For the first time this year, the queue is empty by six in the evening.', bad: 'The unanswered customers stopped writing. Then they stopped paying.', good: 'You found another way to answer customers, and hardly anyone left.' },
  ops: { n: 'Operations', fix: 'Fix how the work gets done', pro: 'operations improve for three months', con: '', fx: {}, t: 'The step that failed every week has not failed once.', bad: 'The work kept breaking in the same place, and customers started to expect it.', good: 'The work runs better than it did then. You got there without stopping everything.' },
  team: { n: 'The team', fix: 'Give the team room to breathe', pro: '', con: '', fx: { morale: 9 }, t: 'Two weeks without a deadline. People start finishing things again.', bad: 'The people who were tired are now looking around. Two have already stopped arguing in meetings.', good: 'The team recovered on its own time. They remember that you noticed late.' },
  customers: { n: 'Your key customer', fix: 'Win back your unhappiest key customer', pro: '', con: '', fx: {}, t: 'You spend a week in their office and come back with a list. They come back too.', bad: 'Your unhappiest key customer took a call from someone else.', good: 'The customer you left waiting is happier now than when you made that call.' },
  rival: { n: 'Your rival', fix: 'Answer your rival in public', pro: 'your rival gets weaker', con: '', fx: { hype: 3 }, t: 'For a month every comparison mentions you first.', bad: 'Your rival used the quiet months well. Buyers now ask you to match them.', good: 'Your rival has lost ground since. Leaving them alone was the right call.' },
  costs: { n: 'Costs', fix: 'Take costs apart, line by line', pro: 'running costs ↓', con: '', fx: { morale: -2 }, t: 'You find three contracts nobody remembers signing.', bad: 'The costs you left alone grew by themselves, the way costs do.', good: 'Cash is healthier than it was then. The costs could wait.' },
  growth: { n: 'Growth', fix: 'Put everyone on winning customers', pro: '', con: '', fx: { usersPct: 5, hype: 3 }, t: 'Engineers write to customers. Finance makes sales calls. It works better than it should.', bad: 'Another flat quarter. Investors have stopped asking when, and started asking whether.', good: 'Sales picked up again without the big push.' },
};

/** The two problems worth asking about, or null. They must both be real, and no more than one may be about the market. */
export function pair(fires: Fire[]): [Fire, Fire] | null {
  const f = fires.filter((x) => x.score >= 0.3).sort((a, b) => b.score - a.score);
  if (f.length < 2) return null;
  const market = (x: Fire) => x.id === 'rival' || x.id === 'growth';
  const b = f.slice(1).find((x) => !(market(f[0]) && market(x)));
  return b ? [f[0], b] : null;
}
/** The way out that solves both, at a price a founder does not like to pay. */
function root(a: Id, b: Id): { l: string; fx: Record<string, number>; t: string } {
  const has = (...ids: Id[]) => ids.some((i) => i === a || i === b);
  if (has('costs') && has('growth')) return { l: 'Ask whether you are selling to the wrong customers', fx: { usersPct: -6, hype: -2 }, t: 'You stop serving the customers who cost more than they pay. The numbers look worse for a month, then better than before.' };
  if (has('support', 'ops', 'team')) return { l: 'Serve fewer customers, and serve them well', fx: { usersPct: -5, hype: -3 }, t: 'You turn some customers away. Both problems shrink with the load, and so does the company.' };
  return { l: 'Drop your weakest product line', fx: { usersPct: -5, morale: -3 }, t: 'The people on it move to what matters. It hurts, and it works.' };
}
export function card(a: Fire, b: Fire) {
  const A = FIRES[a.id], B = FIRES[b.id], r = root(a.id, b.id);
  const one = (x: Fire, y: Fire, X: Def, Y: Def) => ({ l: X.fix, fx: { ...X.fx }, pro: X.pro ? [X.pro] : [], con: [`leaves ${Y.n.toLowerCase()} for three more months`], mind: { a: 'fire', fix: [x.id], leave: [y.id] }, t: X.t });
  return {
    title: `${A.n} or ${B.n.charAt(0).toLowerCase() + B.n.slice(1)}: you can fix one`,
    why: 'Why now: these are the two weakest points in the company today.',
    text: `${a.fact} ${b.fact} There are enough good people to fix one of these properly this quarter. The other will have to wait.`,
    learn: 'Doing two things halfway usually costs more than doing one and apologising for the other. The skill is knowing which one can wait.',
    c: [
      one(a, b, A, B),
      one(b, a, B, A),
      { l: 'Split the team and do half of each', fx: { morale: -5 }, pro: ['a little of both'], con: ['both come back if they are still bad'], mind: { a: 'fire', half: [a.id, b.id] }, t: 'Two half-finished projects, and everyone is in both meetings.' },
      { l: r.l, fx: r.fx, pro: ['eases both problems'], mind: { a: 'fire', half: [a.id, b.id], root: 1 }, t: r.t },
    ],
  };
}
/** What leaving a problem alone costs when it is still there. */
export function toll(l: Left): { fx: Record<string, number>; sat?: number; rival?: number; board?: number; costs?: number } {
  const h = l.half ? 0.5 : 1, r = (v: number) => Math.sign(v) * Math.max(1, Math.round(Math.abs(v) * h));
  switch (l.id) {
    case 'support': return { fx: { usersPct: r(-4), hype: r(-3) } };
    case 'ops': return { fx: { usersPct: r(-3), hype: r(-4) } };
    case 'team': return { fx: { morale: r(-7) } };
    case 'customers': return { fx: {}, sat: r(-25) };
    case 'rival': return { fx: { usersPct: r(-2) }, rival: 0.08 * h };
    case 'costs': return { fx: { morale: -1 }, costs: 5 * h };
    case 'growth': return { fx: { hype: r(-5) }, board: r(-5) };
  }
}
