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
export type Reading = { factors: { id: string; m: number; why: string }[]; echoes: { id: string }[] } | null;
export type Preview = {
  /** cash the choice takes; for a bet, the most it can take */
  spend: number; upTo: boolean;
  /** cash left after it and after overdue bills; null when the choice takes no cash */
  after: number | null;
  /** months of cash left afterwards, when under six; otherwise null */
  months: number | null;
  /** the one thing it is for, and the one thing that could go wrong */
  up: string; down: string;
  /** why the upside is bigger than usual today, when it is */
  because: string;
  /** true when the downside can be headed off before choosing */
  preventable: boolean;
};

const pos = (v: any): v is number => typeof v === 'number' && v > 0;
const neg = (v: any): v is number => typeof v === 'number' && v < 0;
const sg = (v: number) => (v > 0 ? '+' : '') + v;
const cost = (fx: Fx | null | undefined, cash: number) => (!fx ? 0 : Math.max(0, neg(fx.cash) ? -fx.cash : 0) + (neg(fx.cashPct) ? (-fx.cashPct / 100) * Math.max(0, cash) : 0));

/** The effect a founder would name first, in each direction. Order is importance, not size. */
const UPS: [string, (v: number, w: Words) => string][] = [
  ['fund', (v, w) => `${w.money(v)} comes in`], ['cash', (v, w) => `${w.money(v)} comes in`], ['cashPct', (v) => `${sg(v)}% cash`],
  ['mrrPct', (v) => `${sg(v)}% revenue`], ['usersPct', (v, w) => `${sg(v)}% ${w.users}`], ['users', (v, w) => `${sg(Math.round(v))} ${w.users}`],
  ['sale', (v) => `${v} sold`], ['morale', (v) => `${sg(v)} morale`], ['hype', (v) => `${sg(v)} hype`], ['boardConf', () => 'the board trusts you more'],
  ['budgetPct', (v) => `marketing budget ${sg(v)}%`],
];
const DOWNS: [string, (v: number, w: Words) => string][] = [
  ['own', (v) => `you give up ${-v}% of your stake`], ['layoff', () => 'people lose their jobs'], ['usersPct', (v, w) => `${v}% ${w.users}`], ['users', (v, w) => `${Math.round(v)} ${w.users}`],
  ['mrrPct', (v) => `${v}% revenue`], ['salPct', (v) => `pay cut ${-v}% for six months`], ['morale', (v) => `${v} morale`], ['hype', (v) => `${v} hype`],
  ['budgetPct', (v) => `marketing budget ${v}%`], ['boardConf', () => 'the board trusts you less'],
];
export function best(fx: Fx | null | undefined, w: Words): string {
  if (!fx) return '';
  for (const [k, say] of UPS) if (pos(fx[k])) return say(fx[k], w);
  if (neg(fx.opsPct)) return `running costs ${fx.opsPct}%`;
  return '';
}
export function worst(fx: Fx | null | undefined, w: Words): string {
  if (!fx) return '';
  for (const [k, say] of DOWNS) if (k === 'layoff' ? !!fx[k] : neg(fx[k])) return say(fx[k], w);
  if (pos(fx.opsPct)) return `running costs +${fx.opsPct}%`;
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
  const up = best(bet ? x.win : x.fx, w);
  let down = '', preventable = false;
  if (bet) down = worst(x.lose, w);
  else {
    const echo = x.read?.echoes.map((e) => PREVENT[e.id]).find(Boolean);
    if (echo) { down = echo; preventable = true; }
    else {
      const drag = (x.read?.factors || []).filter((f) => f.m < 1).sort((p, q) => p.m - q.m)[0];
      down = drag ? drag.why : worst(x.fx, w);
    }
  }
  const lift = bet ? undefined : (x.read?.factors || []).filter((f) => f.m > 1).sort((p, q) => q.m - p.m)[0];
  return { spend, upTo, after, months, up, down, preventable, because: up && lift ? lift.why : '' };
}

/** One line of plain words, for screens without room for labels and for tests. */
export function line(p: Preview, w: Words): string {
  const out: string[] = [];
  if (p.spend > 0) out.push(`${p.upTo ? 'Up to ' : 'Spend '}${w.money(p.spend)}`);
  if (p.after != null) out.push(p.after < 0 ? `${w.money(-p.after)} more than you have after bills` : `${w.money(p.after)} left after bills${p.months != null ? ` (${p.months} months)` : ''}`);
  if (p.up) out.push(`For: ${p.up}${p.because ? ` (${p.because})` : ''}`);
  if (p.down) out.push(`Risk: ${p.down}`);
  return out.join(' · ');
}
