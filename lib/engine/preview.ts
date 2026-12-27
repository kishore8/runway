/*
 * What a choice shows before it is taken.
 *
 * A founder should be able to say why an outcome happened. That starts before the choice: what it spends,
 * what is left after the bills, the one thing it is for, and the one thing that could go wrong and how to
 * head it off. Reasons used to arrive only with the result.
 *
 * Pure: the caller passes the effect as it would land today (already read against the company) and the words.
 */
export type Fx = Record<string, number>;
export type Words = { money: (n: number) => string; users: string };
export type Reading = { kind?: string; factors: { id: string; m: number; why: string }[]; echoes: { id: string }[] } | null;
export type Preview = {
  /** cash the choice takes; for a bet, the most it can take */
  spend: number; upTo: boolean;
  /** cash left after it and after overdue bills; null when the choice takes no cash */
  after: number | null;
  /** months of cash left afterwards, when under six; otherwise null */
  months: number | null;
  /** what the spend costs in weeks of runway, when the company burns cash; otherwise null */
  weeks: number | null;
  /** the one thing it is for, and the one thing that could go wrong */
  up: string; down: string;
  /** every effect, good and bad, in the order a founder would name them (for a bet: what winning brings, what losing takes) */
  ups: string[]; downs: string[];
  /** true for a bet: ups are "if it works", downs are "if not" */
  bet: boolean;
  /** why the upside is bigger than usual today, when it is */
  because: string;
  /** why it works less well than usual today, when that is so: for the result, not for the card */
  drag: string;
  /** true when the downside can be headed off before choosing */
  preventable: boolean;
};

const pos = (v: any): v is number => typeof v === 'number' && v > 0;
const neg = (v: any): v is number => typeof v === 'number' && v < 0;
const sg = (v: number) => (v > 0 ? '+' : '') + v;
const cost = (fx: Fx | null | undefined, cash: number) => (!fx ? 0 : Math.max(0, neg(fx.cash) ? -fx.cash : 0) + (neg(fx.cashPct) ? (-fx.cashPct / 100) * Math.max(0, cash) : 0));

/*
 * Direction, not size. An exact number before the choice turns every card into arithmetic, so the preview says
 * which way a thing moves and roughly how hard (one to three arrows). The exact numbers arrive with the result.
 * Money coming in and equity given up stay exact: those are the terms of a deal, and a founder knows them.
 */
const STEPS: Record<string, [number, number]> = {
  usersPct: [4, 10], mrrPct: [4, 10], cashPct: [5, 15], budgetPct: [10, 30], users: [50, 500], morale: [6, 12], hype: [6, 12],
};
export function arrows(k: string, v: number): string {
  const [a, b] = STEPS[k] || [Infinity, Infinity], m = Math.abs(v), n = m >= b ? 3 : m >= a ? 2 : 1;
  return (v > 0 ? '↑' : '↓').repeat(n);
}
const mv = (k: string, name: string) => (v: number) => `${name} ${arrows(k, v)}`;

/** The effect a founder would name first, in each direction. Order is importance, not size. */
const UPS: [string, (v: number, w: Words) => string][] = [
  ['fund', (v, w) => `${w.money(v)} comes in`], ['cash', (v, w) => `${w.money(v)} comes in`], ['cashPct', mv('cashPct', 'cash')],
  ['mrrPct', mv('mrrPct', 'revenue')], ['usersPct', (v, w) => mv('usersPct', w.users)(v)], ['users', (v, w) => mv('users', w.users)(v)],
  ['sale', (v) => `${v} sold`], ['morale', mv('morale', 'morale')], ['hype', mv('hype', 'hype')], ['boardConf', () => 'the board trusts you more'],
  ['budgetPct', mv('budgetPct', 'marketing budget')],
];
const DOWNS: [string, (v: number, w: Words) => string][] = [
  ['own', (v) => `you give up ${-v}% of your stake`], ['layoff', () => 'people lose their jobs'], ['usersPct', (v, w) => mv('usersPct', w.users)(v)], ['users', (v, w) => mv('users', w.users)(v)],
  ['mrrPct', mv('mrrPct', 'revenue')], ['salPct', () => 'a pay cut for six months'], ['morale', mv('morale', 'morale')], ['hype', mv('hype', 'hype')],
  ['budgetPct', mv('budgetPct', 'marketing budget')], ['boardConf', () => 'the board trusts you less'],
];
export function best(fx: Fx | null | undefined, w: Words): string {
  if (!fx) return '';
  for (const [k, say] of UPS) if (pos(fx[k])) return say(fx[k], w);
  if (neg(fx.opsPct)) return 'running costs ↓';
  return '';
}
/** Every effect of a choice, split into what it helps and what it hurts, most important first. */
export function effects(fx: Fx | null | undefined, w: Words): { ups: string[]; downs: string[] } {
  const ups: string[] = [], downs: string[] = [];
  if (!fx) return { ups, downs };
  for (const [k, say] of UPS) if (pos(fx[k])) ups.push(say(fx[k], w));
  if (neg(fx.opsPct)) ups.push('running costs ↓');
  for (const [k, say] of DOWNS) if (k === 'layoff' ? !!fx[k] : neg(fx[k])) downs.push(say(fx[k], w));
  if (pos(fx.opsPct)) downs.push('running costs ↑');
  if (pos(fx.salPct)) downs.push('you pay more in salaries for six months');
  return { ups, downs };
}
export function worst(fx: Fx | null | undefined, w: Words): string {
  if (!fx) return '';
  for (const [k, say] of DOWNS) if (k === 'layoff' ? !!fx[k] : neg(fx[k])) return say(fx[k], w);
  if (pos(fx.opsPct)) return 'running costs ↑';
  if (pos(fx.salPct)) return 'you pay more in salaries for six months';
  return '';
}

/** What a delayed consequence looks like from here, and what would head it off. */
const PREVENT: Record<string, string> = {
  refunds: 'refunds later, unless the product is fixed first',
  strain: 'delays and a tired team, unless support catches up first',
  thin: 'a vendor paid late, unless you keep more cash back',
  attrition: 'people leaving, unless morale is higher first',
};

export function preview(x: { fx?: Fx | null; win?: Fx | null; lose?: Fx | null; cashNow: number; burn?: number; read?: Reading }, w: Words): Preview {
  const bet = !!(x.win || x.lose);
  const a = cost(bet ? x.win : x.fx, x.cashNow), b = bet ? cost(x.lose, x.cashNow) : a;
  const spend = Math.round(Math.max(a, b)), upTo = bet && Math.round(a) !== Math.round(b);
  const after = spend > 0 ? Math.round(x.cashNow - spend) : null;
  const burn = x.burn || 0, m = after != null && burn > 0 ? Math.max(0, after) / burn : null;
  const months = m != null && m < 6 ? Math.round(m * 10) / 10 : null;
  const weeks = spend > 0 && burn > 0 ? Math.max(1, Math.round((spend / burn) * 4.33)) : null;
  const up = best(bet ? x.win : x.fx, w);
  let down = '', preventable = false, slow = '';
  if (bet) down = worst(x.lose, w);
  else {
    const echo = x.read?.echoes.map((e) => PREVENT[e.id]).find(Boolean);
    if (echo) { down = echo; preventable = true; }
    else {
      /* for a cut, a factor under 1 softens the blow, so the one that hurts is over 1 (context.ts) */
      const cut = x.read?.kind === 'cut';
      const drag = (x.read?.factors || []).filter((f) => (cut ? f.m > 1 : f.m < 1)).sort((p, q) => (cut ? q.m - p.m : p.m - q.m))[0];
      down = drag ? drag.why : worst(x.fx, w);
      slow = drag ? drag.why : '';
    }
  }
  const lift = bet || x.read?.kind === 'cut' ? undefined : (x.read?.factors || []).filter((f) => f.m > 1).sort((p, q) => q.m - p.m)[0];
  const e = bet ? { ups: effects(x.win, w).ups, downs: effects(x.lose, w).downs } : effects(x.fx, w);
  /* cash spent is the spend line, not a downside; a drag or a delayed risk read from the company leads the downsides */
  const ups = e.ups, downs = [...e.downs];
  if (down && !downs.includes(down)) downs.unshift(down);
  return { spend, upTo, after, months, weeks, up, down, ups, downs, bet, preventable, because: up && lift ? lift.why : '', drag: slow };
}

/** One line of plain words, for screens without room for labels and for tests. */
export function line(p: Preview, w: Words): string {
  const out: string[] = [];
  if (p.spend > 0) out.push(`${p.upTo ? 'Up to ' : 'Spend '}${w.money(p.spend)}${p.weeks != null ? ` (${p.weeks} ${p.weeks === 1 ? 'week' : 'weeks'} of runway)` : ''}`);
  if (p.after != null) out.push(p.after < 0 ? `${w.money(-p.after)} more than you have after bills` : `${w.money(p.after)} left${p.months != null ? ` (${p.months} months)` : ''}`);
  if (p.up) out.push(`For: ${p.up}${p.because ? ` (${p.because})` : ''}`);
  if (p.down) out.push(`Risk: ${p.down}`);
  return out.join(' · ');
}
