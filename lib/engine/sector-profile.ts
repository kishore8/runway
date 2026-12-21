/*
 * What each kind of business is, before you start it, and the money it runs on.
 *
 * The start screen shows a profile for every business type: who pays, where they are, what currency they pay in, how big
 * the market is, how much of each sale is kept, how fast it grows, how long a sale takes, and what usually goes wrong.
 * The engine uses the same numbers, so the profile is a promise, not decoration.
 *
 * Money. The books are always in rupees, as an Indian company's are. A share of revenue (usd) is invoiced in dollars and a
 * share of running costs (usdCost: AI and cloud bills, imported parts) is paid in dollars. Each month both are converted at
 * that month's rate. A weaker rupee means more rupees for the same dollar invoice: good for exporters, bad for importers.
 * What the rate really moves is the gap between dollars earned and dollars spent.
 *
 * The rate starts at the game's ₹85 a dollar and drifts each month along a path fixed by the company (so it never touches
 * the game's dice), plus any shock an event set. A founder can lock a rate for a year with a forward contract.
 * Pure: the caller passes the state it needs.
 */
export const BASE_RATE = 85;

export type Profile = {
  /** who pays you, in a few words */
  buyers: string;
  /** where they are */
  where: 'India' | 'Mostly the US and Europe' | 'India, some abroad';
  /** share of revenue invoiced in dollars (0..1) */
  usd: number;
  /** share of running costs paid in dollars (0..1): AI and cloud bills, imported parts */
  usdCost: number;
  /** what usually takes the money abroad, if anything */
  usdWhy?: string;
  /** how long a typical first sale takes */
  cycle: string;
  /** what usually goes wrong, most likely first */
  risks: string[];
};

export const PROFILE: Record<string, Profile> = {
  qcom: { buyers: 'Households ordering groceries', where: 'India', usd: 0, usdCost: 0, cycle: 'Minutes', risks: ['Burning cash on every order', 'Dark-store rent', 'Riders and safety'] },
  upi: { buyers: 'Shopkeepers and their customers', where: 'India', usd: 0, usdCost: 0, cycle: 'Days', risks: ['Tiny earnings per payment', 'Fraud', 'RBI rules'] },
  saas: { buyers: 'Small businesses filing GST', where: 'India', usd: 0, usdCost: 0.15, usdWhy: 'AI model and cloud bills', cycle: '2–8 weeks', risks: ['Slow sales', 'AI and cloud bills in dollars', 'Customers who never switch on'] },
  health: { buyers: 'Patients and their families', where: 'India', usd: 0, usdCost: 0.05, cycle: 'Days', risks: ['Trust and complaints', 'Doctor supply', 'Medical rules'] },
  edtech: { buyers: 'Students and parents', where: 'India', usd: 0, usdCost: 0.05, cycle: 'Days to weeks', risks: ['Refund demands', 'Sales calls going too far', 'Exam calendars'] },
  food: { buyers: 'Hungry people and restaurants', where: 'India', usd: 0, usdCost: 0, cycle: 'Minutes', risks: ['Delivery costs', 'Restaurant commissions', 'Food safety'] },
  ev: { buyers: 'Delivery riders and fleets', where: 'India', usd: 0, usdCost: 0.25, usdWhy: 'imported battery cells', cycle: 'Weeks to months', risks: ['Battery safety', 'Imported cells priced in dollars', 'Subsidy changes'] },
  skincare: { buyers: 'Young shoppers, mostly online', where: 'India', usd: 0, usdCost: 0.05, cycle: 'Minutes', risks: ['Ad costs', 'Copycats', 'Ingredient claims'] },
  chips: { buyers: 'Shoppers at local kirana stores', where: 'India', usd: 0, usdCost: 0, cycle: 'Minutes', risks: ['Tiny margins', 'Shelf space', 'Big brands copying you'] },
  coffee: { buyers: 'Coffee lovers and cafés', where: 'India', usd: 0, usdCost: 0, cycle: 'Minutes', risks: ['Bean prices and weather', 'Premium pricing', 'Café churn'] },
  shoes: { buyers: 'Shoppers online and in stores', where: 'India', usd: 0, usdCost: 0.05, cycle: 'Minutes', risks: ['Returns and sizing', 'Unsold stock', 'Slow repeat buying'] },
  razor: { buyers: 'Men and women buying refills', where: 'India', usd: 0, usdCost: 0.2, usdWhy: 'imported blade steel', cycle: 'Minutes', risks: ['Blade steel priced in dollars', 'Big brands', 'Refill stock'] },
  logistics: { buyers: 'Small online sellers', where: 'India', usd: 0, usdCost: 0, cycle: 'Days', risks: ['Thin margins', 'Festival peaks', 'Fuel costs'] },
  agri: { buyers: 'Shops and food processors', where: 'India', usd: 0, usdCost: 0, cycle: 'Days', risks: ['Produce that spoils', 'Weather', 'Farmer trust'] },
  prop: { buyers: 'Tenants and home owners', where: 'India', usd: 0, usdCost: 0, cycle: 'Weeks', risks: ['Slow trust', 'Fake listings', 'Big, rare tickets'] },
  solar: { buyers: 'Home owners', where: 'India', usd: 0, usdCost: 0.3, usdWhy: 'imported solar cells', cycle: 'Weeks to months', risks: ['Subsidy rules', 'Imported cells priced in dollars', 'Install crews'] },
  aiglobal: { buyers: 'Online stores in the US and Europe', where: 'Mostly the US and Europe', usd: 0.85, usdCost: 0.35, usdWhy: 'AI model, cloud and US sales costs', cycle: '1–3 months', risks: ['The rupee rising against the dollar', 'AI bills in dollars', 'Big tech shipping your feature', 'Pilots that never convert'] },
  insure: { buyers: 'First-time savers and families', where: 'India', usd: 0, usdCost: 0, cycle: 'Weeks', risks: ['IRDAI and SEBI rules', 'Slow trust', 'Mis-selling complaints'] },
  gaming: { buyers: 'Players and listeners on their phones', where: 'India, some abroad', usd: 0.1, usdCost: 0.1, usdWhy: 'app store and cloud fees', cycle: 'Minutes', risks: ['Hits are rare', 'Ad costs', 'The ban on real-money games'] },
  deeptech: { buyers: 'The army, police and disaster teams', where: 'India, some abroad', usd: 0.15, usdCost: 0.3, usdWhy: 'imported sensors and chips', cycle: '6–18 months', risks: ['Long government tenders', 'Certification', 'Imported parts priced in dollars'] },
};

export const profileOf = (sector: string, base?: string): Profile =>
  PROFILE[sector] || (base && PROFILE[base]) || { buyers: 'Customers', where: 'India', usd: 0, usdCost: 0, cycle: 'Weeks', risks: [] };

/** A whole-number hash of a string, for a company's own exchange-rate path. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export type FxState = { name?: string; co?: string; mi?: number; flags?: Record<string, any> };

/**
 * Rupees per dollar this month. A slow swing of about ±5% over a couple of years and a small monthly wobble, on a path
 * fixed by the company and starting at the base rate, plus an event's shock that fades by 15% a month. Between ₹74 and ₹96.
 */
export function rateAt(s: FxState, mi = s.mi || 0): number {
  const h = hash(`${s.name}|${s.co}|fx`), p1 = (h % 1000) / 100, p2 = ((h >>> 10) % 1000) / 100;
  const f = s.flags || {};
  const shock = typeof f.fxShock === 'number' ? f.fxShock * Math.pow(0.85, Math.max(0, mi - (f.fxShockAt ?? mi))) : 0;
  /* anchored so every company starts at the base rate in month 0 */
  const r = BASE_RATE * (1 + 0.05 * (Math.sin(mi / 9 + p1) - Math.sin(p1)) + 0.015 * (Math.sin(mi / 2.3 + p2) - Math.sin(p2)) + shock);
  return Math.round(Math.max(74, Math.min(96, r)) * 10) / 10;
}

/** The rate the company actually gets: a locked rate while a forward contract runs, else this month's. */
export function rateFor(s: FxState, mi = s.mi || 0): number {
  const f = s.flags || {};
  if (typeof f.fxLock === 'number' && mi - (f.fxLockAt ?? -99) < 12) return f.fxLock;
  return rateAt(s, mi);
}

/** Revenue in rupees for each rupee of revenue at ₹85: the dollar share moves with the rate. */
export function revenueMul(p: Profile, rate: number) {
  return 1 - p.usd + p.usd * (rate / BASE_RATE);
}
/** Running costs the same way: the dollar share of costs moves with the rate. */
export function costMul(p: Profile, rate: number) {
  return 1 - p.usdCost + p.usdCost * (rate / BASE_RATE);
}

/** The month's dollar revenue, for the report: "of which $38,000 at ₹86.2". */
export function dollarsOf(p: Profile, revenueRupees: number, rate: number) {
  if (!p.usd || revenueRupees <= 0) return 0;
  const mul = revenueMul(p, rate);
  return Math.round(((revenueRupees / mul) * p.usd) / BASE_RATE);
}

/** How exposed a company is to the rupee: dollars earned minus dollars spent, as a share of revenue. */
export const exposure = (p: Profile) => p.usd - p.usdCost * 0.5;
