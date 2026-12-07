// People you can hire. Salaries are monthly cost to company in a metro (Bengaluru, 2026), rupees.
export type RoleId = 'eng' | 'growth' | 'support' | 'ops' | 'sec';
export type Role = { id: RoleId; name: string; pay: number; hireFee: number; what: string };

export const ROLES: Record<RoleId, Role> = {
  eng: { id: 'eng', name: 'Engineer', pay: 150_000, hireFee: 120_000, what: 'Builds the product and keeps it running as it grows.' },
  growth: { id: 'growth', name: 'Growth marketer', pay: 110_000, hireFee: 80_000, what: 'Makes every marketing rupee bring in more customers.' },
  support: { id: 'support', name: 'Support', pay: 40_000, hireFee: 20_000, what: 'Answers customers, so fewer of them leave.' },
  ops: { id: 'ops', name: 'Operations', pay: 80_000, hireFee: 50_000, what: 'Cuts the cost of serving each customer.' },
  sec: { id: 'sec', name: 'Security and compliance', pay: 180_000, hireFee: 150_000, what: 'Keeps regulators and attackers away.' },
};
export const ROLE_IDS = Object.keys(ROLES) as RoleId[];
/** Office rent per person per month once you leave home (more than 3 people). */
export const SEAT_RENT = 12_000;
/** What the founder needs to live on each month, from savings, until the company pays a salary. */
export const FOUNDER_LIVING = 40_000;
/** Cost of registering a private limited company (fees and a CA). */
export const REGISTER_COST = 15_000;
/** Corporate tax on profit (India, new regime, with surcharge, rounded). */
export const TAX = 0.25;
