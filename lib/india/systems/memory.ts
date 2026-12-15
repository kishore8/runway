/*
 * The company's memory. Every decision is recorded with what it changed; lasting changes (mods) and consequences
 * that land later are kept here, and every number the screens show can be explained by pointing back to the
 * decisions behind it.
 */
import { type GameState, type GameEvent, type Decision, type Effect, type Lasting, type Mod, type Tag, type Choice, clamp, newId, note } from '../state.ts';

const rs = (n: number) => `₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;

/** A short description of an effect, for the decision history and the choice buttons. */
export function describe(e: Partial<Effect>, cash = 0, hours = 0): string[] {
  const out: string[] = [];
  if (hours) out.push(`${hours} hours of your week`);
  if (cash) out.push(`${rs(cash)} paid`);
  if (e.cash) out.push(`${e.cash > 0 ? '+' : '−'}${rs(e.cash)}`);
  if (e.customers) out.push(Math.abs(e.customers) < 1 ? `${pct(e.customers)} customers` : `${e.customers > 0 ? '+' : ''}${e.customers} customers`);
  if (e.product) out.push(`product ${e.product > 0 ? '+' : ''}${e.product}`);
  if (e.brand) out.push(`brand ${e.brand > 0 ? '+' : ''}${e.brand}`);
  if (e.morale) out.push(`team morale ${e.morale > 0 ? '+' : ''}${e.morale}`);
  if (e.energy) out.push(`your energy ${e.energy > 0 ? '+' : ''}${e.energy}`);
  if (e.raise) out.push(`a ${Math.round(e.raise[1] * 100)}% pay rise`);
  if (e.leave) out.push('someone leaves');
  if (e.equity) out.push(`sell ${e.equity.pct}% for ${rs(e.equity.amount)}`);
  if (e.sell) out.push(`sell the company for ${rs(e.sell)}`);
  if (e.cut) out.push(`partner cost ${e.cut[1] > 0 ? '+' : ''}${(e.cut[1] * 100).toFixed(1)}% of revenue`);
  return out;
}
export function describeMod(m: Lasting): string {
  const w = `for ${m.weeks} weeks`;
  switch (m.kind) {
    case 'churn': return `${m.value > 1 ? 'more' : 'fewer'} customers leave (${pct(m.value - 1)}) ${w}`;
    case 'cac': return `marketing costs ${pct(m.value - 1)} per customer ${w}`;
    case 'margin': return `margin ${m.value > 0 ? '+' : ''}${(m.value * 100).toFixed(1)}% of revenue ${w}`;
    case 'product': return `product ${m.value > 0 ? '+' : ''}${m.value} a week ${w}`;
    case 'morale': return `team morale ${m.value > 0 ? '+' : ''}${m.value} a week ${w}`;
    case 'brand': return `brand ${m.value > 0 ? '+' : ''}${m.value} a week ${w}`;
    case 'hours': return `${m.value > 0 ? '+' : ''}${m.value} hours a week for you ${w}`;
  }
}

/** Record a decision and set up everything it leads to. Returns its id. */
export function remember(s: GameState, ev: GameEvent[], d: Omit<Decision, 'id' | 'week' | 'effects' | 'tags'> & { tags?: Tag[]; effects?: string[] }, choice?: Choice): string {
  const id = newId(s, 'd');
  const effects = [...(d.effects || [])];
  if (choice) {
    effects.push(...describe(choice.effect, choice.cash || 0, choice.hours || 0));
    for (const m of choice.lasting || []) { addMod(s, m, id); effects.push(describeMod(m)); }
    for (const l of choice.later || []) {
      s.later.push({ week: s.week + l.weeks, source: id, title: d.title, effect: l.effect, text: l.text, lasting: l.lasting });
      effects.push(`in about ${l.weeks} weeks: ${l.text.charAt(0).toLowerCase()}${l.text.slice(1)}`);
    }
  }
  const tags = d.tags || choice?.tags || [];
  for (const t of tags) s.tags[t] = (s.tags[t] || 0) + 1;
  s.decisions.push({ id, week: s.week, kind: d.kind, title: d.title, choice: d.choice, result: d.result, from: d.from, cash: Math.round(d.cash), tags, effects });
  if (s.decisions.length > 400) s.decisions.splice(0, s.decisions.length - 400);
  return id;
}

export function addMod(s: GameState, m: Lasting, source: string) {
  s.mods.push({ ...m, until: s.week + m.weeks, source });
}

/** The combined effect of active mods of one kind, and the list of where it comes from. */
export function modOf(s: GameState, kind: Mod['kind']): { value: number; why: { label: string; value: number; source: string }[] } {
  const live = s.mods.filter((m) => m.kind === kind && m.until > s.week);
  const mult = kind === 'churn' || kind === 'cac';
  let value = mult ? 1 : 0;
  for (const m of live) value = mult ? value * m.value : value + m.value;
  return { value, why: live.map((m) => ({ label: m.label, value: m.value, source: m.source })) };
}

/** Consequences whose time has come, and mods that end. Called once a week. */
export function weekMemory(s: GameState, ev: GameEvent[], apply: (e: Partial<Effect>, from?: string) => void) {
  const due = s.later.filter((l) => l.week <= s.week);
  s.later = s.later.filter((l) => l.week > s.week);
  for (const l of due) {
    apply(l.effect);
    for (const m of l.lasting || []) addMod(s, m, l.source);
    note(s, ev, l.effect.cash && l.effect.cash < 0 || (l.effect.customers || 0) < 0 || (l.effect.morale || 0) < 0 ? 'bad' : 'good', `${l.text} (because of "${l.title}")`);
    const d = s.decisions.find((x) => x.id === l.source);
    if (d) d.effects.push(`week ${s.week}: ${l.text.charAt(0).toLowerCase()}${l.text.slice(1)}`);
  }
  // mods that stop: say so when they mattered
  for (const m of s.mods) if (m.until === s.week) note(s, ev, 'info', `No longer in effect: ${m.label}.`);
  s.mods = s.mods.filter((m) => m.until > s.week);
  // product, morale, brand and hours mods act every week
  const p = modOf(s, 'product').value, mo = modOf(s, 'morale').value, b = modOf(s, 'brand').value;
  if (p) s.product = clamp(s.product + p);
  if (b) s.brand = clamp(s.brand + b);
  if (mo) for (const x of s.team) x.morale = clamp(x.morale + mo);
}

/** The founder's reputation: the two or three things they are known for, from their choices. */
export function reputation(s: GameState): { tag: Tag; n: number; label: string }[] {
  const L: Record<Tag, string> = {
    people: 'Looks after the team', frugal: 'Careful with money', customer: 'Customer first', growth: 'Grows at any cost', risk: 'Takes big bets',
    careful: 'Plays it safe', fair: 'Fair to partners', hard: 'Drives a hard bargain', honest: 'Straight with people', shortcut: 'Cuts corners',
  };
  return (Object.entries(s.tags) as [Tag, number][]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tag, n]) => ({ tag, n, label: L[tag] }));
}
export const tagCount = (s: GameState, t: Tag) => s.tags[t] || 0;
