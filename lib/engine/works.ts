/*
 * The works: the building where a company does the work its monthly operating decision is about.
 *
 * Every kind of company already has an operating decision of its own (industry.ts): a scooter maker chooses between
 * a fleet order, inspecting every battery and a service camp; a software company works an enterprise pipeline. And
 * every kind of company already names its buildings its own way: the same plot is an Assembly Plant, a Roastery or
 * Cloud Infrastructure. The two were not connected. The decision sat behind Campus projects → Operations, and the
 * Assembly Plant was a building that could be upgraded and nothing else.
 *
 * This file says which building the decision belongs to. Going into that building is where the month's work is
 * decided, and the building is where trouble shows.
 *
 * Nothing about the decision itself changes: its choices, fees, forecasts and results are industry.ts as before.
 */
export const WORKS: Record<string, string> = {
  health: 'farm', // Clinic calendar, at the Doctor Network
  ev: 'farm', // Assembly and warranty, at the Assembly Plant
  skincare: 'lab', // Product launch, at the Formulation Lab
  chips: 'wh', // Kirana distribution, at the Distribution Warehouse
  coffee: 'farm', // Roast calendar, at the Roastery
  shoes: 'hub', // Sizing and returns, at the Returns and Exchanges Centre
  razor: 'wh', // Blade subscription, at the Warehouse
  logistics: 'farm', // Dispatch routes, at the Sorting Hub
  agri: 'farm', // Harvest allocation, at the Collection Centre
  prop: 'sales', // Property pipeline, at the Property Advisors Office
  solar: 'farm', // Rooftop installations, with the Installation Crews
  qcom: 'farm', // Dark store replenishment, at the Dark Store
  food: 'sales', // Restaurant contracts, at the Restaurant Sales Office
  saas: 'sales', // Enterprise pipeline, at the Sales Office
  upi: 'sales', // Merchant onboarding, at the Merchant Onboarding Office
  aiglobal: 'sales', // Global pipeline, at the US Sales Desk
  insure: 'shield', // Policy approvals, at the Compliance Office
  gaming: 'lab', // Release calendar, at the Story and Game Studio
  deeptech: 'farm', // Production and trials, at the Assembly Line
  edtech: 'acad', // Teaching schedule, at the Teacher Academy
};

export type Building = { i: number; t: string; lvl: number; up?: number; queued?: number };
/**
 * The building the work is done in: the highest finished building of the kind's own type; until one stands, the
 * headquarters, where a young company does everything. Undefined before there is a headquarters.
 */
export function at(sector: string, buildings: Building[]): { b: Building; own: boolean; want: string } | undefined {
  const want = WORKS[sector];
  if (!want) return undefined;
  const done = (t: string) => buildings.filter((b) => b.t === t && b.lvl > 0).sort((x, y) => y.lvl - x.lvl || x.i - y.i)[0];
  const own = done(want);
  if (own) return { b: own, own: true, want };
  const hq = done('hq');
  return hq && { b: hq, own: false, want };
}

/** What the building shows from outside. */
export type Sign = 'trouble' | 'waiting' | 'booked';
/**
 * `trouble`: last month's work left the company worse off (operations debt grew, or customers were lost). This is
 * the same test the engine uses for "a troubled delivery". It stays until a month's work goes better.
 * `waiting`: nothing is decided for this month. `booked`: this month's work is decided and under way.
 */
export function sign(last: { debt?: number; users?: number } | undefined, booked: boolean): Sign {
  if (booked) return 'booked';
  if (last && ((last.debt || 0) > 0 || (last.users || 0) < 0)) return 'trouble';
  return 'waiting';
}
