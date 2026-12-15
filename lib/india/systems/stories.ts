/*
 * Stories as data. A story is plain JSON (no code), so thousands can live in the database and be added without
 * a release. This file reads them: checks when one may arrive, fills in names and amounts, and turns its choices
 * into the engine's choices.
 *
 * A story:
 *   key, every (weeks before it may come again), weight, about (brain signals it answers)
 *   when: conditions, all must hold, e.g. { launched: true, b2b: false, customers: [200], roles: { eng: 2 },
 *         signals: { support_load: 0.3 }, sectors: ['qcom'], week: [8], tags: { people: 2 }, filed: ['gst'], notFiled: ['shops'] }
 *         [a] means at least a; [a, b] means between a and b.
 *   bind:  who and what it is about: { person: { role?: 'eng' } }, { partner: true }
 *   amounts: named rupee amounts, e.g. { fee: { of: 'revenue', x: 0.15, min: 50000, round: 10000 } }
 *            of: revenue (last month), arpu, payroll, cash, fixed; or a plain number with { value }
 *   from, title, text: with {company} {founder} {city} {unit} {units} {person} {role} {partner} {stage} {fee}...
 *   choices: [{ label, hours, cash: '$fee' | number, effect, tags, lasting, later, result }]
 *            effect.raise: ['$person', 0.15], effect.leave: '$person', effect.cut: ['$stage', 0.01]
 */
import { SECTORS } from '../data/sectors.ts';
import { ROLES, type RoleId } from '../data/roles.ts';
import type { FilingId } from '../data/filings.ts';
import { type GameState, type Choice, type Effect, type Lasting, type Tag, active, countRole, isDone } from '../state.ts';
import * as eco from './economy.ts';
import type { Signal } from './brain.ts';

type Range = [number] | [number, number];
export type StoryWhen = {
  launched?: boolean; b2b?: boolean; sectors?: string[]; week?: Range; customers?: Range; cash?: Range; team?: Range;
  roles?: Partial<Record<RoleId, number>>; signals?: Record<string, number>; tags?: Partial<Record<Tag, number>>;
  filed?: FilingId[]; notFiled?: FilingId[]; hasPartner?: boolean; energy?: Range; lateMonths?: Range;
};
export type Amount = { of?: 'revenue' | 'arpu' | 'payroll' | 'cash' | 'fixed'; x?: number; value?: number; min?: number; max?: number; round?: number };
export type StoryChoice = {
  label: string; hours?: number; cash?: number | string; result: string;
  effect?: Omit<Partial<Effect>, 'raise' | 'leave' | 'cut' | 'cash'> & { cash?: number | string; raise?: [string, number]; leave?: string; cut?: [string, number] };
  tags?: Tag[]; lasting?: Lasting[]; later?: { weeks: number; effect: StoryChoice['effect']; text: string; lasting?: Lasting[] }[];
};
export type Story = {
  key: string; every: number; weight?: number; about?: string[]; days?: number;
  when: StoryWhen; bind?: { person?: { role?: RoleId }; partner?: boolean };
  amounts?: Record<string, Amount>;
  from: string; title: string; text: string; choices: StoryChoice[];
};

const inRange = (v: number, r?: Range) => !r || (v >= r[0] && (r.length < 2 || v <= r[1]!));

/** Whether a story may arrive now. */
export function storyFits(st: Story, s: GameState, sig: Signal[]): boolean {
  const w = st.when || {}, sec = SECTORS[s.company.sector];
  if (w.launched != null && s.launched !== w.launched) return false;
  if (w.b2b != null && sec.b2b !== w.b2b) return false;
  if (w.sectors && !w.sectors.includes(s.company.sector)) return false;
  if (!inRange(s.week, w.week) || !inRange(s.customers, w.customers) || !inRange(s.cash, w.cash) || !inRange(active(s).length, w.team)) return false;
  if (!inRange(s.founder.energy, w.energy) || !inRange(s.lateMonths, w.lateMonths)) return false;
  for (const [r, n] of Object.entries(w.roles || {})) if (countRole(s, r as RoleId) < (n as number)) return false;
  for (const [k, lv] of Object.entries(w.signals || {})) if ((sig.find((x) => x.key === k)?.level ?? 0) < lv) return false;
  for (const [t, n] of Object.entries(w.tags || {})) if ((s.tags[t as Tag] || 0) < (n as number)) return false;
  for (const f of w.filed || []) if (!isDone(s, f)) return false;
  for (const f of w.notFiled || []) if (s.filings[f]) return false;
  if (w.hasPartner && !eco.links(s).some((x) => x.live && x.opt && !x.opt.building && x.opt.cut > 0)) return false;
  if (st.bind?.person && !pickPerson(s, st.bind.person.role, true)) return false;
  return true;
}

function pickPerson(s: GameState, role: RoleId | undefined, test = false) {
  const L = active(s).filter((p) => !role || p.role === role);
  if (!L.length) return undefined;
  return test ? L[0] : L[(s.week * 7 + s.ids) % L.length];
}

function amount(a: Amount, s: GameState): number {
  const last = s.books[s.books.length - 1];
  const base = a.value != null ? a.value
    : a.of === 'revenue' ? (last?.revenue || 0) : a.of === 'arpu' ? SECTORS[s.company.sector].arpu * s.price
    : a.of === 'payroll' ? eco.payroll(s) : a.of === 'cash' ? Math.max(0, s.cash) : a.of === 'fixed' ? eco.fixedMonthly(s) : 0;
  let v = base * (a.x ?? 1);
  if (a.min != null) v = Math.max(a.min, v);
  if (a.max != null) v = Math.min(a.max, v);
  const r = a.round || 1000;
  return Math.max(r, Math.round(v / r) * r);
}

const money = (v: number) => (v >= 1e7 ? `₹${(v / 1e7).toFixed(1)} crore` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} lakh` : `₹${v.toLocaleString('en-IN')}`);

/** Fill a story in for this company: the message the inbox shows, with ready-to-apply choices. */
export function tell(st: Story, s: GameState) {
  const sec = SECTORS[s.company.sector];
  const vars: Record<string, string> = {
    company: s.company.name, founder: s.founder.name, city: s.company.city, unit: sec.unit[0], units: sec.unit[1], sector: sec.name.toLowerCase(),
  };
  const ids: Record<string, string> = {};
  if (st.bind?.person) {
    const p = pickPerson(s, st.bind.person.role)!;
    vars.person = p.name; vars.role = ROLES[p.role].name.toLowerCase(); ids.person = p.id;
  }
  if (st.bind?.partner) {
    const L = eco.links(s).filter((x) => x.live && x.opt && !x.opt.building && x.opt.cut > 0);
    const x = L[(s.week + s.ids) % L.length];
    vars.partner = x.opt!.name; vars.stage = x.stage.name.toLowerCase(); ids.stage = x.stage.id;
  }
  const amt: Record<string, number> = {};
  for (const [k, a] of Object.entries(st.amounts || {})) { amt[k] = amount(a, s); vars[k] = money(amt[k]); }
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  const num = (v: number | string | undefined) => (typeof v === 'string' ? amt[v.replace(/^-?\$/, '')] ?? 0 : v ?? 0);
  const fx = (e: StoryChoice['effect'] = {}): Partial<Effect> => {
    const out: Partial<Effect> = { ...e, cash: e.cash != null ? num(e.cash) * (typeof e.cash === 'string' && e.cash.startsWith('-') ? -1 : 1) : undefined } as Partial<Effect>;
    if (e.raise) out.raise = [e.raise[0] === '$person' ? ids.person : e.raise[0], e.raise[1]];
    if (e.leave) out.leave = e.leave === '$person' ? ids.person : e.leave;
    if (e.cut) out.cut = [e.cut[0] === '$stage' ? ids.stage : e.cut[0], e.cut[1]];
    if (out.cash == null) delete out.cash;
    return out;
  };
  const choices: Choice[] = st.choices.map((c) => ({
    label: fill(c.label), hours: c.hours, cash: num(c.cash) || undefined, result: fill(c.result), effect: fx(c.effect), tags: c.tags,
    lasting: c.lasting?.map((m) => ({ ...m, label: fill(m.label) })),
    later: c.later?.map((l) => ({ weeks: l.weeks, effect: fx(l.effect), text: fill(l.text), lasting: l.lasting?.map((m) => ({ ...m, label: fill(m.label) })) })),
  }));
  return { from: fill(st.from), title: fill(st.title), text: fill(st.text), choices, days: st.days };
}

/** Checks a story is well formed before it is used (for the database editor and tests). */
export function checkStory(st: Story): string[] {
  const bad: string[] = [];
  if (!st.key || !/^[a-z0-9-]+$/.test(st.key)) bad.push('key: lower-case letters, digits and dashes');
  if (!st.title || !st.text || !st.from) bad.push('from, title and text are needed');
  if (!Array.isArray(st.choices) || st.choices.length < 1 || st.choices.length > 4) bad.push('1 to 4 choices');
  for (const c of st.choices || []) {
    if (!c.label || !c.result) bad.push('every choice needs a label and a result');
    for (const v of [c.cash, c.effect?.cash]) if (typeof v === 'string' && !(st.amounts || {})[v.replace(/^-?\$/, '')]) bad.push(`unknown amount ${v}`);
    if ((c.effect?.raise?.[0] === '$person' || c.effect?.leave === '$person') && !st.bind?.person) bad.push('uses $person without bind.person');
    if (c.effect?.cut?.[0] === '$stage' && !st.bind?.partner) bad.push('uses $stage without bind.partner');
  }
  const words = JSON.stringify(st).match(/\{(\w+)\}/g) || [];
  const known = new Set(['company', 'founder', 'city', 'unit', 'units', 'sector', 'person', 'role', 'partner', 'stage', ...Object.keys(st.amounts || {})]);
  for (const w0 of words) if (!known.has(w0.slice(1, -1))) bad.push(`unknown placeholder ${w0}`);
  return bad;
}
