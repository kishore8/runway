// The whole game is one plain, typed object. Systems own their slices; nothing else is global.
import type { SectorId } from './data/sectors.ts';
import type { RoleId } from './data/roles.ts';
import type { Sample } from '../brain/index.ts';
import { ORIGINS, type OriginId } from './data/origins.ts';

export const STATE_VERSION = 1;

export type Phase = 'garage' | 'company' | 'over';
export type EndKind = 'broke' | 'ipo' | 'acq' | 'shutdown' | 'long';

export type Books = { mi: number; revenue: number; cogs: number; payroll: number; marketing: number; rent: number; tax: number; other: number; net: number; cash: number; users: number };

export type Choice = { label: string; fx?: Fx; odds?: number; fail?: Fx; hb?: Record<string, number | undefined>; after?: string; failAfter?: string; flag?: Record<string, string | number> };
export type Fx = { cash?: number; cashPct?: number; users?: number; quality?: number; morale?: number; hype?: number; rival?: number; churn?: number; cacPct?: number; priceMul?: number; marketingTo?: number; drop?: [RoleId, number]; usersPct?: number; own?: number; layoff?: number; eng?: number; burnM?: number; revM?: number };
export type Pending = { id: string; kind: string; title: string; text: string; choices: Choice[]; why?: string; mi: number; lines?: [string, string][]; learn?: string; arc?: [string, number, number] };
export type Outcome = { title: string; choice: string; text: string; ok: boolean; learn?: string; mi: number };

export type GameState = {
  v: number;
  seed: number;
  meta: { rng: Record<string, number> };
  founder: { name: string; co: string; city: string; savings: number };
  origin: OriginId;
  cofounder: boolean;
  flags: Record<string, { v: string | number; mi: number }>;
  last: Outcome | null;
  sector: SectorId;
  phase: Phase;
  mi: number;               // months played
  start: { year: number; month: number };
  cash: number;             // company cash (garage: founder's savings)
  registered: boolean;
  launched: boolean;
  product: { quality: number };
  market: { users: number; fit: number; fitKnown: boolean; priceX: number; marketing: number; hype: number; rival: number; cacX: number; churnX: number; churnMo: number };
  team: { n: Record<RoleId, number>; morale: number };
  books: Books[];
  pending: Pending | null;
  nextEventAt: number;      // month when the next event may come
  seen: Record<string, number>;
  brain: { hb: Record<string, number>; hbN: Record<string, number>; samples: Sample[]; tension?: number; lastKind?: string };
  log: { t: string; k: string; mi: number }[];
  end: { kind: EndKind; mi: number; payout: number; why: string } | null;
  /** Season companies share one economy: booms and funding winters arrive for everyone at the same real time. */
  shared?: string;
};

export type NewGame = { shared?: string; name: string; co: string; city: string; sector: SectorId; seed: number; year?: number; month?: number; savings?: number; origin?: OriginId; cofounder?: boolean };

export function newState(o: NewGame): GameState {
  const origin = o.origin ?? 'laidoff', O = ORIGINS[origin], savings = o.savings ?? O.savings, cof = !!o.cofounder;
  return {
    v: STATE_VERSION, seed: o.seed | 0, meta: { rng: {} },
    founder: { name: o.name, co: o.co, city: o.city, savings }, origin, cofounder: cof,
    flags: {}, last: null,
    sector: o.sector, phase: 'garage', mi: 0, start: { year: o.year ?? 2026, month: o.month ?? 0 },
    cash: savings, registered: false, launched: false,
    product: { quality: 5 },
    market: { users: 0, fit: 0, fitKnown: false, priceX: 1, marketing: 0, hype: O.hype, rival: 0.1, cacX: 1, churnX: 1, churnMo: 0 },
    team: { n: { eng: 0, growth: 0, support: 0, ops: 0, sec: 0 }, morale: 70 },
    books: [], pending: null, nextEventAt: 3, seen: {},
    brain: { hb: {}, hbN: {}, samples: [] },
    log: [], end: null, ...(o.shared ? { shared: o.shared } : {}),
  };
}
