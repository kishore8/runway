/* Founder skill model (inspired by Duolingo's Birdbrain): how good you are at six kinds of founder work,
   learned from how your decisions turn out.

   Every judged decision (the company review's brilliant-to-blunder marks) and every skill game result
   nudges one area's estimate up or down. Surprising results move it more than expected ones, and early
   evidence moves it more than late evidence, so a few games give a rough picture and many give a steady one.

   The game uses it two ways: the brain gives your weakest area a little more practice (its events come a
   bit more often, never when the story is already tense), and the next skill game trains that area. */

export type Area = 'cash' | 'hiring' | 'sales' | 'product' | 'fundraising' | 'people';
export const AREAS: { k: Area; n: string; d: string }[] = [
  { k: 'cash', n: 'Cash', d: 'Runway, spending and surviving the bad months' },
  { k: 'hiring', n: 'Hiring', d: 'Who you bring in, and when' },
  { k: 'sales', n: 'Sales and marketing', d: 'Price, ads, rivals and winning customers' },
  { k: 'product', n: 'Product and operations', d: 'What you build and keeping it running' },
  { k: 'fundraising', n: 'Fundraising', d: 'Investors, rounds and terms' },
  { k: 'people', n: 'Leading people', d: 'Trust, promises and the team\'s mood' },
];

/** how good a mark is, 0..1 */
export const MARK_SCORE: Record<string, number> = { brilliant: 1, great: 0.9, good: 0.7, inaccuracy: 0.4, mistake: 0.2, blunder: 0 };

/** which area a decision trained, from its kind and its words */
export function areaOf(k: string, t: string, evKind?: string): Area | null {
  if (k === 'hire' || k === 'fire') return 'hiring';
  if (k === 'term' || k === 'bootstrap') return 'fundraising';
  if (k === 'build' || k === 'upgrade' || k === 'launch') return 'product';
  if (k === 'expand') return 'sales';
  if (k === 'levers') return /marketing|price|discount/i.test(t) ? 'sales' : 'cash';
  const s = t.toLowerCase();
  if (/investor|round|valuation|term sheet|board|raise|vc\b|angel/.test(s)) return 'fundraising';
  if (/hire|hiring|candidate|recruit|offer letter|interview/.test(s)) return 'hiring';
  if (/team|morale|resign|raise for|promise|burnout|co-founder|cofounder|culture/.test(s)) return 'people';
  if (/cash|runway|payroll|loan|bill|supplier|tax|fine|cost/.test(s)) return 'cash';
  if (/outage|bug|product|feature|server|capacity|launch|quality|ops|support/.test(s)) return 'product';
  /* "went bust": the biggest customer under the name its business uses (a partner, a retailer), still a lesson about customers */
  if (/customer|went bust|price|marketing|ad\b|ads\b|rival|campaign|sales|deal/.test(s)) return 'sales';
  const byKind: Record<string, Area> = { money: 'cash', support: 'product', outage: 'product', security: 'product', reg: 'cash', rival: 'sales', people: 'people', media: 'sales' };
  return evKind ? byKind[evKind] || null : null;
}

export type Skill = { v: number; n: number };
export type Skills = Partial<Record<Area, Skill>>;

/** one piece of evidence: `score` 0..1 for how well it went. Moves more when surprising and when evidence is thin. */
export function learn(sk: Skills, a: Area, score: number): Skills {
  const cur = sk[a] || { v: 50, n: 0 };
  const expect = cur.v / 100, k = Math.max(4, 16 / Math.sqrt(1 + cur.n));
  const v = Math.max(0, Math.min(100, Math.round((cur.v + k * (score - expect)) * 10) / 10));
  return { ...sk, [a]: { v, n: cur.n + 1 } };
}

/** weakest and strongest areas with enough evidence (at least 3) */
export function extremes(sk: Skills): { weak: Area | null; strong: Area | null } {
  const xs = AREAS.map((x) => ({ k: x.k, s: sk[x.k] })).filter((x) => x.s && x.s.n >= 3) as { k: Area; s: Skill }[];
  if (xs.length < 2) return { weak: null, strong: null };
  xs.sort((a, b) => a.s.v - b.s.v);
  const weak = xs[0].s.v < 50 ? xs[0].k : null, strong = xs[xs.length - 1].s.v > 60 ? xs[xs.length - 1].k : null;
  return { weak, strong: strong === weak ? null : strong };
}

/** the skill game that trains an area */
export const GAME_FOR: Partial<Record<Area, 'pitch' | 'sales' | 'hire' | 'outage'>> = { fundraising: 'pitch', sales: 'sales', hiring: 'hire', product: 'outage', cash: 'pitch', people: 'hire' };
/** which area a skill game trains */
export const AREA_OF_GAME: Record<string, Area> = { pitch: 'fundraising', sales: 'sales', hire: 'hiring', outage: 'product' };
/** which event kinds train an area (for the brain's practice weighting) */
export const KINDS_OF: Record<Area, string[]> = { cash: ['money', 'reg'], hiring: [], sales: ['rival', 'media'], product: ['outage', 'support', 'security'], fundraising: [], people: ['people'] };
