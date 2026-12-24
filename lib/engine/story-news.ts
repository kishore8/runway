/*
 * A scenario written on the admin page: a story, two or three choices, and what each one does.
 *
 * Money is written in months of the company's own costs, so one scenario is fair to a garage and to a listed company.
 * Pure rules: checked on the server before it is sent, and turned into a decision when a company meets it.
 */
export type Effects = { /** months of the company's costs; minus is spending */ cash?: number; usersPct?: number; morale?: number; hype?: number; /** running costs, percent, for `months` */ costs?: number; months?: number };
export type StoryChoice = { l: string; t: string; fx: Effects; /** a gamble: the chance it works, and what happens if it does not */ odds?: number; bad?: { t: string; fx: Effects } };
export type StoryCard = { c: StoryChoice[] };
export type Every = 'once' | 'week' | 'month';

export const RANGE = { cash: [-6, 6], usersPct: [-20, 20], morale: [-25, 25], hype: [-20, 20], costs: [-30, 40], months: [1, 12] } as const;
const GOOD: (keyof Effects)[] = ['cash', 'usersPct', 'morale', 'hype'];
const score = (fx: Effects) => [...GOOD.map((k) => fx[k] || 0), -(fx.costs || 0)];

/** What is wrong with a scenario, in plain words; empty when it can be sent. */
export function problems(card: StoryCard): string[] {
  const out: string[] = [], c = card?.c || [];
  if (c.length < 2 || c.length > 3) out.push('Give the player two or three choices.');
  c.forEach((x, i) => {
    const n = `Choice ${i + 1}`;
    if (!x.l?.trim()) out.push(`${n} needs a label.`);
    if (!x.t?.trim()) out.push(`${n} needs to say what happens.`);
    if (x.odds != null && !x.bad?.t?.trim()) out.push(`${n} is a gamble: say what happens when it fails.`);
    if (!x.odds && score(x.fx).every((v) => v === 0)) out.push(`${n} changes nothing.`);
  });
  if (out.length) return out;
  /* no free lunch: an option at least as good as another on everything makes the other pointless */
  for (const [i, a] of c.entries())
    for (const [j, b] of c.entries()) {
      if (i === j || a.odds != null || b.odds != null) continue;
      const x = score(a.fx), y = score(b.fx);
      if (x.every((v, k) => v >= y[k])) { out.push(`“${a.l}” is at least as good as “${b.l}” in every way, so nobody would pick “${b.l}”. Give “${a.l}” a cost.`); return out; }
    }
  return out;
}

const cl = (v: unknown, [a, b]: readonly [number, number]) => { const n = Number(v) || 0; return Math.max(a, Math.min(b, n)); };
function land(fx: Effects, costs: number) {
  const o: any = {}, cash = cl(fx.cash, RANGE.cash);
  if (cash) o.cash = Math.round((cash * costs) / 1000) * 1000;
  for (const k of ['usersPct', 'morale', 'hype'] as const) { const v = Math.round(cl(fx[k], RANGE[k])); if (v) o[k] = v; }
  const pct = Math.round(cl(fx.costs, RANGE.costs));
  return { fx: o, ...(pct ? { shock: { pct, months: Math.round(cl(fx.months || 3, RANGE.months)) } } : {}) };
}
/** The decision as this company meets it. `costs` is one month of its costs. */
export function storyChoices(card: StoryCard, costs: number): any[] {
  return card.c.slice(0, 3).map((x) =>
    x.odds != null && x.bad
      ? { l: x.l, odds: Math.max(0.1, Math.min(0.9, x.odds)), win: { ...land(x.fx, costs), t: x.t }, lose: { ...land(x.bad.fx, costs), t: x.bad.t } }
      : { l: x.l, ...land(x.fx, costs), t: x.t },
  );
}

/** The week or month a repeating scenario belongs to, in India time: a company meets it once in each. */
export function turn(id: string, every: Every, now: number): string {
  if (every === 'once') return id;
  const d = new Date(now + 19800000);
  if (every === 'month') return `${id}:${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
  const day = Math.floor(d.getTime() / 864e5);
  return `${id}:w${Math.floor((day + 3) / 7)}`; // weeks start on Monday
}
