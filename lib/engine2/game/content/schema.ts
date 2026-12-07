// The shape of all written content. Content is plain data: conditions are declarative, amounts scale
// with the company, and text uses {placeholders}. No code lives in content, so writers can add stories
// without touching the engine, and every story can be checked automatically.
import type { GameState, Fx } from '../state.ts';
import type { SectorId } from '../data/sectors.ts';
import type { RoleId } from '../data/roles.ts';
import type { OriginId } from '../data/origins.ts';
import { sectorOf, runway, growth, supportCover, load, price, headcount } from '../econ.ts';

export type Range = [number, number];
export type Cond = {
  launched?: boolean; registered?: boolean; cofounder?: boolean;
  mi?: Range; round?: Range; users?: Range; runway?: Range; morale?: Range; hype?: Range; quality?: Range; rival?: Range;
  growth?: Range; support?: Range; load?: Range; team?: Range; cash?: Range;
  role?: Partial<Record<RoleId, Range>>;
  sector?: SectorId[]; origin?: OriginId[];
  /** story memory: flag equals value; null means "never set" */
  flag?: Record<string, string | number | null>;
  /** at least n months since a flag was set */
  since?: [string, number];
};

/** Content effects: everything in Fx, plus amounts sized to the company. */
export type CFx = Fx & {
  burnM?: number;   // cash change in months of current costs (negative = spend)
  revM?: number;    // cash change in months of current revenue
};
export type CChoice = { label: string; fx?: CFx; odds?: number; fail?: CFx; after: string; failAfter?: string; hb?: Record<string, number>; flag?: Record<string, string | number> };
export type Story = {
  id: string;
  kind: 'money' | 'support' | 'outage' | 'security' | 'reg' | 'rival' | 'people' | 'media' | 'life' | 'product';
  when: Cond;
  title: string;
  text: string;
  lines?: [string, string][];   // [cast id, what they say]
  learn: string;                // the founder lesson, shown after the choice
  arc?: [string, number, number]; // [arc name, step, steps]
  repeat?: boolean;             // may happen more than once
  choices: CChoice[];
};

const inR = (x: number, r?: Range) => !r || (x >= r[0] && x <= r[1]);

export function matches(s: GameState, c: Cond): boolean {
  const f = (s as any).funding, round = f ? f.round : 0;
  if (c.launched != null && s.launched !== c.launched) return false;
  if (c.registered != null && s.registered !== c.registered) return false;
  if (c.cofounder != null && s.cofounder !== c.cofounder) return false;
  if (c.sector && !c.sector.includes(s.sector)) return false;
  if (c.origin && !c.origin.includes(s.origin)) return false;
  if (!inR(s.mi, c.mi) || !inR(round, c.round) || !inR(s.market.users, c.users) || !inR(s.team.morale, c.morale) || !inR(s.market.hype, c.hype)) return false;
  if (!inR(s.product.quality, c.quality) || !inR(s.market.rival, c.rival) || !inR(s.cash, c.cash) || !inR(headcount(s), c.team)) return false;
  if (c.runway && !inR(runway(s), c.runway)) return false;
  if (c.growth && !inR(growth(s), c.growth)) return false;
  if (c.support && !inR(supportCover(s), c.support)) return false;
  if (c.load && !inR(load(s), c.load)) return false;
  if (c.role) for (const [r, rg] of Object.entries(c.role)) if (!inR(s.team.n[r as RoleId], rg)) return false;
  if (c.flag) for (const [k, v] of Object.entries(c.flag)) { const cur = s.flags[k]?.v; if (v === null ? cur !== undefined : cur !== v) return false; }
  if (c.since) { const fl = s.flags[c.since[0]]; if (!fl || s.mi - fl.mi < c.since[1]) return false; }
  return true;
}

const RIVALS: Record<SectorId, string> = { saas: 'Ledgerly', fintech: 'PaySetu', market: 'FixKaro', d2c: 'Glowtribe', edtech: 'Padhai.ai', health: 'DocNow' };
export const rivalName = (s: GameState) => RIVALS[s.sector];
const money = (n: number) => { const a = Math.abs(n); const t = a >= 1e7 ? `₹${(a / 1e7).toFixed(a >= 1e8 ? 0 : 1)} crore` : a >= 1e5 ? `₹${(a / 1e5).toFixed(a >= 1e6 ? 0 : 1)} lakh` : `₹${Math.round(a).toLocaleString('en-IN')}`; return (n < 0 ? '−' : '') + t; };
export { money };

/** Fill {placeholders} in content text. */
export function fill(s: GameState, t: string): string {
  const S = sectorOf(s);
  const v: Record<string, string> = {
    co: s.founder.co, name: s.founder.name, city: s.founder.city, unit: S.unit, units: S.units, users: s.market.users.toLocaleString('en-IN'),
    rival: rivalName(s), cash: money(s.cash), runway: String(Math.max(0, Math.round(Math.min(99, runway(s))))), price: money(price(s)),
  };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}

/** Resolve company-sized amounts into plain effects. */
export function resolveFx(s: GameState, fx: CFx | undefined, costs: number, revenue: number): Fx {
  if (!fx) return {};
  const { burnM, revM, ...rest } = fx;
  const cash = (rest.cash || 0) + (burnM ? Math.round(burnM * Math.max(60_000, costs)) : 0) + (revM ? Math.round(revM * revenue) : 0);
  return { ...rest, ...(cash ? { cash } : {}) };
}
