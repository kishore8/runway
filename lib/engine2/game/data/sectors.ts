// What each kind of business earns and costs, per customer, in India (rupees, per month).
// Sources and reasoning are on each line; the sim checks the mix gives about 10% wins.

export type SectorId = 'saas' | 'fintech' | 'market' | 'd2c' | 'edtech' | 'health';
export type Sector = {
  id: SectorId; name: string; unit: string; units: string;
  price: number;   // revenue per customer per month
  cac: number;     // cost to win one customer with paid marketing, early on
  churn: number;   // share of customers who leave each month at average quality
  gm: number;      // gross margin: share of revenue left after serving the customer
  market: number;  // customers you could ever reach in India
  perSupport: number; // customers one support person can look after
  perEng: number;  // customers one engineer can keep the product running for
  viral: number;   // new customers each existing one brings per month, at full quality
};

export const SECTORS: Record<SectorId, Sector> = {
  // SMB SaaS: ₹1,000–2,500/month plans; CAC of a few months' revenue; 3–5% monthly SMB churn
  saas: { id: 'saas', name: 'Software for small businesses', unit: 'business', units: 'businesses', price: 1500, cac: 12000, churn: 0.04, gm: 0.8, market: 400_000, perSupport: 300, perEng: 4000, viral: 0.015 },
  // payments and lending apps: thin revenue per user, cheap installs, high regulatory load
  fintech: { id: 'fintech', name: 'Payments app', unit: 'user', units: 'users', price: 40, cac: 260, churn: 0.06, gm: 0.55, market: 20_000_000, perSupport: 9000, perEng: 120_000, viral: 0.03 },
  // services marketplace: the take rate on bookings, both sides to win
  market: { id: 'market', name: 'Home services marketplace', unit: 'customer', units: 'customers', price: 120, cac: 400, churn: 0.08, gm: 0.35, market: 5_000_000, perSupport: 4000, perEng: 80_000, viral: 0.025 },
  // D2C brand: repeat buyers, Meta/Google ads, returns eat margin
  d2c: { id: 'd2c', name: 'Direct-to-consumer brand', unit: 'buyer', units: 'buyers', price: 600, cac: 1500, churn: 0.12, gm: 0.55, market: 3_000_000, perSupport: 3000, perEng: 150_000, viral: 0.02 },
  // edtech: course subscriptions, expensive counselling-led sales
  edtech: { id: 'edtech', name: 'Online courses', unit: 'learner', units: 'learners', price: 900, cac: 2500, churn: 0.09, gm: 0.7, market: 2_000_000, perSupport: 1500, perEng: 60_000, viral: 0.02 },
  // healthtech: consults and medicine orders
  health: { id: 'health', name: 'Online doctor consults', unit: 'patient', units: 'patients', price: 350, cac: 1200, churn: 0.07, gm: 0.55, market: 4_000_000, perSupport: 2500, perEng: 90_000, viral: 0.02 },
};
