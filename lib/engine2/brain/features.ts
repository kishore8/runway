// The brain's view of a company: one flat set of named numbers.
// Every input the brain uses is listed here, so the same features can be logged, trained on and explained.

export const HABIT_KEYS = ['buffer', 'gamble', 'promise', 'market', 'automate', 'reply', 'care', 'capex', 'curious', 'craft'] as const;
export type HabitKey = typeof HABIT_KEYS[number];

/** Raw numbers the game hands to the brain. Missing values fall back to calm defaults. */
export type Raw = {
  hq: boolean;        // on campus (most company systems exist only there)
  mi: number;         // game months played
  runway: number;     // months of cash left; 99 means profitable
  cushion?: number;   // months of costs the cash covers (meaningful even when profitable)
  trend: number;      // months until cash runs out if the last months' trend continues (99 = never)
  tension: number;    // the story's tension 0..100 (the director keeps it playable)
  // the founder's recent decisions (the last 12 in the trail): what they did to cash, customers and the team
  dN: number;         // how many decisions that is
  dSpend: number;     // share that cost money
  dWin: number;       // share that won customers
  dLose: number;      // share that lost customers
  dTeam: number;      // total morale change from them
  dFire: number;      // people let go in the last six months
  growth: number;     // revenue growth last month (0.05 = 5%)
  supCov: number;     // share of customers support can handle
  qual?: number;      // product quality, about 0.4 (poor) to 1.4 (excellent); 1 is solid
  full: number;       // users / capacity
  nearCap: boolean;   // users above 80% of capacity
  users: number;
  noSec: boolean;     // nobody looks after security (no shield, no security staff)
  engShort: boolean;  // too few engineers and ops for the user base
  due: number;        // overdue filings
  regMiss: number;    // registrations not done
  lawGap: boolean;    // this sector needs a lawyer and there is none
  rival: number;      // rival strength 0..1 (0 when no rival)
  ops: number;        // operations health 0..100 (100 when not tracked)
  morale: number;
  hype: number;
  // desks: every office and work building has desks; empty ones are a hiring question
  deskFree: number;   // empty desks across all cities (after people serving notice)
  roleGap: number;    // empty desks in work buildings (Dev Lab, Sales Office...) with nobody in that role yet
  gapSal: number;     // monthly salary of the role the most empty work desks are for (0 when none)
  hireRw: number;     // months of cash left after hiring one person for that role (99 = still profitable)
  kitMiss: number;
  cityHealth: number; // the weakest city team's health 0..1 (1 with one city)
  building: number;   // products being built now (0..2)
  noShip: number;     // months since a product last shipped (0 when one is being built)
  watchMoney: number; // share of taps on money screens, -1 when not enough taps yet
  stress: number;     // how stressed the founder probably is, 0..100 (cash panic, bad calls, falling cash, rushed answers)    // things this kind of business cannot run without that are missing (per city where it matters)
  habits: Partial<Record<HabitKey, number>>; // 0..1, only habits seen at least twice
};

export type Features = Record<string, number>;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Normalised feature map. Names are stable: logged samples and trained weights refer to them. */
export function featuresOf(r: Partial<Raw>): Features {
  const f: Features = {
    hq: r.hq ? 1 : 0,
    mi: num(r.mi, 0),
    runway: num(r.runway, 99),
    cushion: num((r as any).cushion, 99), // months of costs covered by cash (runway reads 99 once profitable)
    trend: num(r.trend, 99),
    tension: num(r.tension, 30),
    dN: num(r.dN, 0),
    dSpend: num(r.dSpend, 0),
    dWin: num(r.dWin, 0),
    dLose: num(r.dLose, 0),
    dTeam: num(r.dTeam, 0),
    dFire: num(r.dFire, 0),
    growth: num(r.growth, 0),
    supCov: num(r.supCov, 1),
    qual: num(r.qual, 1),
    full: num(r.full, 0),
    nearCap: r.nearCap ? 1 : 0,
    users: num(r.users, 0),
    noSec: r.noSec ? 1 : 0,
    engShort: r.engShort ? 1 : 0,
    due: num(r.due, 0),
    regMiss: num(r.regMiss, 0),
    lawGap: r.lawGap ? 1 : 0,
    rival: num(r.rival, 0),
    ops: num(r.ops, 100),
    morale: num(r.morale, 70),
    hype: num(r.hype, 0),
    deskFree: num(r.deskFree, 0),
    roleGap: num(r.roleGap, 0),
    gapSal: num(r.gapSal, 0),
    hireRw: num(r.hireRw, 99),
    kitMiss: num(r.kitMiss, 0),
    stress: num(r.stress, 0),
    cityHealth: num(r.cityHealth, 1),
    building: num(r.building, 0),
    noShip: num(r.noShip, 0),
    watchMoney: num(r.watchMoney, -1),
  };
  // derived inputs the rules use
  f.secUsers = f.noSec ? f.users : 0;
  f.profitable = f.runway >= 99 ? 1 : 0;
  f.regDue = f.regMiss + f.due;
  f.weakCity = f.cityHealth < 0.4 ? 1 : 0;
  f.stale = f.building === 0 && f.noShip >= 18 ? 1 : 0;
  f.blindMoney = f.watchMoney >= 0 && f.watchMoney < 0.03 ? 1 : 0;
  for (const k of HABIT_KEYS) f['h_' + k] = num(r.habits?.[k], 0.5);
  return f;
}

/** Compact vector for logging, in a fixed order, rounded to keep rows small. */
export const VECTOR_KEYS = ['hq', 'mi', 'runway', 'trend', 'tension', 'growth', 'supCov', 'full', 'nearCap', 'users', 'noSec', 'engShort', 'due', 'regMiss', 'lawGap', 'rival', 'ops', 'morale', 'hype', 'dSpend', 'dWin', 'dLose', 'dTeam', 'dFire', ...HABIT_KEYS.map((k) => 'h_' + k), 'deskFree', 'roleGap', 'hireRw', 'kitMiss', 'stress'];
export function vectorOf(f: Features): number[] {
  return VECTOR_KEYS.map((k) => Math.round((f[k] ?? 0) * 1000) / 1000);
}
