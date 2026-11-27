/* What a company looks like inside, by business type.

   The game's mechanics stay the same for every company: a building key (lab, farm, wh…) and a
   role key (eng, rep, ops…) always do the same thing, so balance and old saves keep working.
   What changes per business type is what those things are called, what they are for, and
   which roles a founder should hire first.

   To add a business type: add it to Arch, give it a SKIN, and map sectors to it in
   ARCH_BY_SECTOR (or rely on ARCH_BY_BASE). Anything a skin leaves out falls back to the
   generic names in core.ts. */

export type Arch = 'software' | 'fintech' | 'marketplace' | 'brand' | 'food' | 'hardware' | 'health' | 'edu' | 'property';
export type BKey = 'hq' | 'lab' | 'sales' | 'mkt' | 'farm' | 'cafe' | 'shield' | 'ai' | 'wh' | 'hub' | 'acad' | 'gym' | 'studio';
export type RKey = 'eng' | 'rep' | 'mkt' | 'sup' | 'law' | 'cfo' | 'pm' | 'des' | 'ops' | 'hr' | 'fin' | 'sec';
type Label = { n: string; g?: string; d?: string };
type Skin = { label: string; b: Partial<Record<BKey, Label>>; r: Partial<Record<RKey, { n: string; d?: string }>>; first: RKey[]; unit: 'users' | 'customers' };

/* The ten original sectors are the mechanical bases every newer sector borrows from. */
export const ARCH_BY_BASE: Record<string, Arch> = {
  qcom: 'marketplace', upi: 'fintech', saas: 'software', edtech: 'edu', food: 'food',
  razor: 'brand', chips: 'food', skincare: 'brand', coffee: 'food', shoes: 'brand',
};

/* Newer sectors that are a different kind of business from their mechanical base. */
export const ARCH_BY_SECTOR: Record<string, Arch> = {
  health: 'health', ev: 'hardware', solar: 'hardware', prop: 'property', logistics: 'marketplace',
  mobility: 'marketplace', b2b: 'marketplace', agri: 'food', pet: 'food', bev: 'food', altprotein: 'food',
  dates: 'food', scent: 'brand', modest: 'brand', active: 'brand', aiapp: 'software', cyber: 'software',
  climate: 'software', regtech: 'software', fintech: 'fintech', bnpl: 'fintech', remit: 'fintech',
};

export function archFor(sectorId: string, baseId?: string): Arch {
  return ARCH_BY_SECTOR[sectorId] || ARCH_BY_BASE[baseId || sectorId] || ARCH_BY_BASE[sectorId] || 'software';
}

export const SKIN: Record<Arch, Skin> = {
  software: {
    label: 'Software company', unit: 'users', first: ['eng', 'pm', 'rep', 'sup'],
    b: {
      lab: { n: 'Dev Lab', g: '</>', d: '+10% revenue per user for each level.' },
      sales: { n: 'Sales Office', d: 'Account executives close deals over time. Tap to collect.' },
      farm: { n: 'Server Farm', g: 'DB', d: '+8,000 user capacity for each level.' },
      wh: { n: 'Ops Centre', g: 'OPS', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Customer Success', g: 'CS', d: 'Each level keeps about 2,500 more users from cancelling.' },
      ai: { n: 'AI Lab', g: 'AI' },
    },
    r: {
      rep: { n: 'Account executive' }, mkt: { n: 'Growth marketer' }, sup: { n: 'Customer success manager' },
      ops: { n: 'DevOps lead', d: 'Cuts cloud and running costs by 3% each. Up to 4' }, des: { n: 'Product designer' },
    },
  },
  fintech: {
    label: 'Fintech', unit: 'users', first: ['eng', 'law', 'rep', 'sup'],
    b: {
      lab: { n: 'Payments Lab', g: '</>', d: '+10% revenue per user for each level.' },
      sales: { n: 'Merchant Sales', d: 'Signs up merchants and partners over time. Tap to collect.' },
      farm: { n: 'Data Centre', g: 'DB', d: '+8,000 account capacity for each level.' },
      shield: { n: 'Compliance Office', g: '§', d: 'Licences, audits and fraud controls. Defends against rival raids.' },
      ai: { n: 'Risk AI Lab', g: 'AI', d: '+14% revenue per user for each level: smarter credit and fraud models. Needs HQ level 3.' },
      wh: { n: 'Operations Centre', g: 'OPS', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Support Centre', g: '24x7', d: 'Each level keeps about 2,500 more customers from leaving.' },
    },
    r: {
      rep: { n: 'Merchant sales' }, law: { n: 'Compliance officer', d: '+12 defence each. Regulators like them' }, sup: { n: 'Support agent' },
      ops: { n: 'Risk and operations lead', d: 'Cuts fraud losses and running costs by 3% each. Up to 4' }, sec: { n: 'Fraud and security engineer' },
    },
  },
  marketplace: {
    label: 'Delivery and marketplace', unit: 'customers', first: ['ops', 'eng', 'sup', 'mkt'],
    b: {
      lab: { n: 'Tech Hub', g: '</>', d: '+10% revenue per order for each level.' },
      sales: { n: 'City Launch Office', d: 'Signs up sellers and partners city by city. Tap to collect.' },
      farm: { n: 'Dark Store', g: 'STORE', d: '+8,000 order capacity for each level.' },
      wh: { n: 'Fulfilment Centre', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Rider and Support Hub', g: '24x7', d: 'Each level keeps about 2,500 more customers from leaving.' },
      ai: { n: 'Routing AI Lab', g: 'AI', d: '+14% revenue per order for each level: faster routes, smarter stock. Needs HQ level 3.' },
    },
    r: {
      rep: { n: 'Seller partnerships' }, mkt: { n: 'Growth marketer' }, sup: { n: 'Customer and rider support' },
      ops: { n: 'Fleet and store operations lead', d: 'Cuts delivery and running costs by 3% each. Up to 4' }, pm: { n: 'Product manager' },
    },
  },
  brand: {
    label: 'Consumer brand', unit: 'customers', first: ['des', 'mkt', 'ops', 'rep'],
    b: {
      lab: { n: 'Design Studio', g: 'R&D', d: '+10% revenue per customer for each level: better products, better reviews.' },
      sales: { n: 'Retail Sales Office', d: 'Wins shelf space in stores over time. Tap to collect.' },
      farm: { n: 'Factory', g: 'MAKE', d: '+8,000 units of monthly capacity for each level.' },
      wh: { n: 'Warehouse', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      shield: { n: 'Brand Protection', g: '§', d: 'Trademarks and anti-counterfeit work. Defends against rival raids.' },
      ai: { n: 'Insights Lab', g: 'DATA', d: '+14% revenue per customer for each level: demand forecasting and trend spotting. Needs HQ level 3.' },
      hub: { n: 'Customer Care', g: 'CARE', d: 'Each level keeps about 2,500 more customers buying again.' },
    },
    r: {
      eng: { n: 'Product developer', d: '+8% revenue per customer each, +2 defence' }, rep: { n: 'Retail sales' }, mkt: { n: 'Brand marketer' },
      sup: { n: 'Customer care agent' }, des: { n: 'Product designer' }, pm: { n: 'Category manager' },
      ops: { n: 'Supply chain manager', d: 'Cuts sourcing and running costs by 3% each. Up to 4' }, sec: { n: 'Quality inspector', d: '+10 defence each: fewer recalls and fakes. Up to 3' },
    },
  },
  food: {
    label: 'Food and drink', unit: 'customers', first: ['eng', 'ops', 'rep', 'mkt'],
    b: {
      lab: { n: 'Test Kitchen', g: 'R&D', d: '+10% revenue per customer for each level: better recipes.' },
      sales: { n: 'Distribution Office', d: 'Gets you into more shops and cafés over time. Tap to collect.' },
      farm: { n: 'Production Kitchen', g: 'MAKE', d: '+8,000 units of monthly capacity for each level.' },
      wh: { n: 'Cold Store', g: 'COLD', d: '+5,000 capacity and about 2% lower running costs and waste for each level.' },
      shield: { n: 'Food Safety Lab', g: 'QA', d: 'Testing and certifications. Defends against rival raids.' },
      ai: { n: 'Demand Forecasting Lab', g: 'DATA', d: '+14% revenue per customer for each level: less waste, fewer stock-outs. Needs HQ level 3.' },
      hub: { n: 'Customer Care', g: 'CARE', d: 'Each level keeps about 2,500 more customers coming back.' },
    },
    r: {
      eng: { n: 'Food technologist', d: '+8% revenue per customer each, +2 defence' }, rep: { n: 'Distribution sales' }, mkt: { n: 'Brand marketer' },
      sup: { n: 'Customer care agent' }, des: { n: 'Packaging designer' }, pm: { n: 'Category manager' },
      ops: { n: 'Production manager', d: 'Cuts ingredient and running costs by 3% each. Up to 4' }, sec: { n: 'Food safety officer', d: '+10 defence each. Up to 3' },
    },
  },
  hardware: {
    label: 'Hardware and energy', unit: 'customers', first: ['eng', 'ops', 'sup', 'rep'],
    b: {
      lab: { n: 'R&D Lab', g: 'R&D', d: '+10% revenue per customer for each level.' },
      sales: { n: 'Sales and Dealers', d: 'Dealers and installers sell for you over time. Tap to collect.' },
      farm: { n: 'Assembly Plant', g: 'MAKE', d: '+8,000 units of capacity for each level.' },
      wh: { n: 'Parts Warehouse', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Service Centre', g: 'FIX', d: 'Each level keeps about 2,500 more customers happy after they buy.' },
      ai: { n: 'Battery and Software Lab', g: 'AI', d: '+14% revenue per customer for each level. Needs HQ level 3.' },
      shield: { n: 'Certification Office', g: '§', d: 'Safety approvals and patents. Defends against rival raids.' },
    },
    r: {
      eng: { n: 'Hardware engineer' }, rep: { n: 'Dealer sales' }, sup: { n: 'Field service technician' }, des: { n: 'Industrial designer' },
      ops: { n: 'Manufacturing lead', d: 'Cuts parts and running costs by 3% each. Up to 4' }, sec: { n: 'Safety and compliance engineer' },
    },
  },
  health: {
    label: 'Healthcare', unit: 'users', first: ['eng', 'law', 'sup', 'rep'],
    b: {
      lab: { n: 'Product Lab', g: '</>', d: '+10% revenue per patient for each level.' },
      sales: { n: 'Partnerships Office', d: 'Signs clinics, insurers and employers over time. Tap to collect.' },
      farm: { n: 'Secure Servers', g: 'DB', d: '+8,000 patient capacity for each level.' },
      wh: { n: 'Pharmacy Store', g: 'Rx', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Care Centre', g: 'CARE', d: 'Each level keeps about 2,500 more patients with you.' },
      shield: { n: 'Clinical Compliance', g: '§', d: 'Medical rules and data protection. Defends against rival raids.' },
      ai: { n: 'Diagnostics AI Lab', g: 'AI', d: '+14% revenue per patient for each level. Needs HQ level 3.' },
    },
    r: {
      rep: { n: 'Partnerships manager' }, sup: { n: 'Care coordinator' }, law: { n: 'Medical-legal counsel' },
      ops: { n: 'Clinical operations lead', d: 'Cuts running costs by 3% each. Up to 4' }, sec: { n: 'Data security engineer' },
    },
  },
  edu: {
    label: 'Education', unit: 'users', first: ['des', 'eng', 'rep', 'sup'],
    b: {
      lab: { n: 'Content Studio', g: 'EDU', d: '+10% revenue per learner for each level: better courses.' },
      sales: { n: 'Admissions Office', d: 'Enrols learners and schools over time. Tap to collect.' },
      farm: { n: 'Server Farm', g: 'DB', d: '+8,000 learner capacity for each level.' },
      hub: { n: 'Student Help Desk', g: 'HELP', d: 'Each level keeps about 2,500 more learners from dropping out.' },
      ai: { n: 'AI Tutor Lab', g: 'AI', d: '+14% revenue per learner for each level. Needs HQ level 3.' },
      wh: { n: 'Learning Centre', g: 'LC', d: '+5,000 capacity and about 2% lower running costs for each level.' },
    },
    r: {
      rep: { n: 'Admissions counsellor' }, sup: { n: 'Student success' }, des: { n: 'Learning designer' }, pm: { n: 'Course product manager' },
    },
  },
  property: {
    label: 'Property', unit: 'users', first: ['rep', 'eng', 'law', 'sup'],
    b: {
      lab: { n: 'Product Lab', g: '</>', d: '+10% revenue per user for each level.' },
      sales: { n: 'Property Advisors', d: 'Lists homes and closes deals over time. Tap to collect.' },
      farm: { n: 'Listings Platform', g: 'DB', d: '+8,000 user capacity for each level.' },
      shield: { n: 'Legal and Title Desk', g: '§', d: 'Contracts and checks. Defends against rival raids.' },
      hub: { n: 'Tenant Support', g: 'HELP', d: 'Each level keeps about 2,500 more customers with you.' },
      wh: { n: 'Field Office', g: 'OPS', d: '+5,000 capacity and about 2% lower running costs for each level.' },
    },
    r: { rep: { n: 'Property advisor' }, sup: { n: 'Tenant support' }, ops: { n: 'Field operations lead' } },
  },
};

/* The staff break room, named for where you are. */
export const BREAK_ROOM: Record<string, Label> = {
  in: { n: 'Chai Corner', g: 'CHAI' }, us: { n: 'Coffee Bar', g: 'COFFEE' }, uk: { n: 'Tea Room', g: 'TEA' },
  sg: { n: 'Kopi Corner', g: 'KOPI' }, ae: { n: 'Karak Corner', g: 'KARAK' }, ng: { n: 'Suya Spot', g: 'SUYA' },
};

/* Money shape of each business type, from public benchmarks:
   gm  = gross margin, the share of each sale left after direct costs (hosting, ingredients, couriers, parts)
   rpe = yearly revenue per employee at scale, in game units (≈ ₹58 lakh, about $240k in the US scale)
   vm  = valuation factor against software: investors pay less per unit of revenue for thin-margin businesses */
export const ECON: Record<Arch, { gm: number; rpe: number; vm: number }> = {
  software: { gm: 0.8, rpe: 5_800_000, vm: 1 },
  fintech: { gm: 0.6, rpe: 7_000_000, vm: 0.85 },
  marketplace: { gm: 0.35, rpe: 9_300_000, vm: 0.55 },
  brand: { gm: 0.55, rpe: 9_300_000, vm: 0.45 },
  food: { gm: 0.4, rpe: 8_100_000, vm: 0.4 },
  hardware: { gm: 0.3, rpe: 7_000_000, vm: 0.5 },
  health: { gm: 0.55, rpe: 5_200_000, vm: 0.8 },
  edu: { gm: 0.7, rpe: 5_200_000, vm: 0.7 },
  property: { gm: 0.65, rpe: 5_800_000, vm: 0.6 },
};

/* Valuation as a multiple of yearly revenue, by round. Multiples shrink as companies grow, as in real markets. */
export const ROUND_MULT = [22, 18, 14, 11, 8];
