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
  fashion: 'brand', logistics2: 'marketplace',
  aiglobal: 'software', insure: 'fintech', gaming: 'software', deeptech: 'hardware',
};

export function archFor(sectorId: string, baseId?: string): Arch {
  return ARCH_BY_SECTOR[sectorId] || ARCH_BY_BASE[baseId || sectorId] || ARCH_BY_BASE[sectorId] || 'software';
}

export const SKIN: Record<Arch, Skin> = {
  software: {
    label: 'Software company', unit: 'users', first: ['eng', 'pm', 'rep', 'sup'],
    b: {
      lab: { n: 'Dev Lab', g: '</>', d: 'Product strength +10% for each level.' },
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
      lab: { n: 'Payments Lab', g: '</>', d: 'Product strength +10% for each level.' },
      sales: { n: 'Merchant Sales', d: 'Signs up merchants and partners over time. Tap to collect.' },
      farm: { n: 'Data Centre', g: 'DB', d: '+8,000 account capacity for each level.' },
      shield: { n: 'Compliance Office', g: '§', d: 'Licences, audits and fraud controls. Fewer legal and compliance shocks.' },
      ai: { n: 'Risk AI Lab', g: 'AI', d: 'Product strength +14% for each level: smarter credit and fraud models. Needs HQ level 3.' },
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
      lab: { n: 'Tech Hub', g: '</>', d: 'Product strength +10% for each level.' },
      sales: { n: 'City Launch Office', d: 'Signs up sellers and partners city by city. Tap to collect.' },
      farm: { n: 'Dark Store', g: 'STORE', d: '+8,000 order capacity for each level.' },
      wh: { n: 'Fulfilment Centre', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Rider and Support Hub', g: '24x7', d: 'Each level keeps about 2,500 more customers from leaving.' },
      ai: { n: 'Routing AI Lab', g: 'AI', d: 'Product strength +14% for each level: faster routes, smarter stock. Needs HQ level 3.' },
    },
    r: {
      rep: { n: 'Seller partnerships' }, mkt: { n: 'Growth marketer' }, sup: { n: 'Customer and rider support' },
      ops: { n: 'Fleet and store operations lead', d: 'Cuts delivery and running costs by 3% each. Up to 4' }, pm: { n: 'Product manager' },
    },
  },
  brand: {
    label: 'Consumer brand', unit: 'customers', first: ['des', 'mkt', 'ops', 'rep'],
    b: {
      lab: { n: 'Design Studio', g: 'R&D', d: 'Product strength +10% for each level: better products, better reviews.' },
      sales: { n: 'Retail Sales Office', d: 'Wins shelf space in stores over time. Tap to collect.' },
      farm: { n: 'Factory', g: 'MAKE', d: '+8,000 units of monthly capacity for each level.' },
      wh: { n: 'Warehouse', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      shield: { n: 'Brand Protection', g: '§', d: 'Trademarks and anti-counterfeit work. Fewer legal and compliance shocks.' },
      ai: { n: 'Insights Lab', g: 'DATA', d: 'Product strength +14% for each level: demand forecasting and trend spotting. Needs HQ level 3.' },
      hub: { n: 'Customer Care', g: 'CARE', d: 'Each level keeps about 2,500 more customers buying again.' },
    },
    r: {
      eng: { n: 'Product developer', d: 'Product strength +8% each, +2 defence' }, rep: { n: 'Retail sales' }, mkt: { n: 'Brand marketer' },
      sup: { n: 'Customer care agent' }, des: { n: 'Product designer' }, pm: { n: 'Category manager' },
      ops: { n: 'Supply chain manager', d: 'Cuts sourcing and running costs by 3% each. Up to 4' }, sec: { n: 'Quality inspector', d: '+10 defence each: fewer recalls and fakes. Up to 3' },
    },
  },
  food: {
    label: 'Food and drink', unit: 'customers', first: ['eng', 'ops', 'rep', 'mkt'],
    b: {
      lab: { n: 'Test Kitchen', g: 'R&D', d: 'Product strength +10% for each level: better recipes.' },
      sales: { n: 'Distribution Office', d: 'Gets you into more shops and cafés over time. Tap to collect.' },
      farm: { n: 'Production Kitchen', g: 'MAKE', d: '+8,000 units of monthly capacity for each level.' },
      wh: { n: 'Cold Store', g: 'COLD', d: '+5,000 capacity and about 2% lower running costs and waste for each level.' },
      shield: { n: 'Food Safety Lab', g: 'QA', d: 'Testing and certifications. Fewer legal and compliance shocks.' },
      ai: { n: 'Demand Forecasting Lab', g: 'DATA', d: 'Product strength +14% for each level: less waste, fewer stock-outs. Needs HQ level 3.' },
      hub: { n: 'Customer Care', g: 'CARE', d: 'Each level keeps about 2,500 more customers coming back.' },
    },
    r: {
      eng: { n: 'Food technologist', d: 'Product strength +8% each, +2 defence' }, rep: { n: 'Distribution sales' }, mkt: { n: 'Brand marketer' },
      sup: { n: 'Customer care agent' }, des: { n: 'Packaging designer' }, pm: { n: 'Category manager' },
      ops: { n: 'Production manager', d: 'Cuts ingredient and running costs by 3% each. Up to 4' }, sec: { n: 'Food safety officer', d: '+10 defence each. Up to 3' },
    },
  },
  hardware: {
    label: 'Hardware and energy', unit: 'customers', first: ['eng', 'ops', 'sup', 'rep'],
    b: {
      lab: { n: 'R&D Lab', g: 'R&D', d: 'Product strength +10% for each level.' },
      sales: { n: 'Sales and Dealers', d: 'Dealers and installers sell for you over time. Tap to collect.' },
      farm: { n: 'Assembly Plant', g: 'MAKE', d: '+8,000 units of capacity for each level.' },
      wh: { n: 'Parts Warehouse', g: 'WH', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Service Centre', g: 'FIX', d: 'Each level keeps about 2,500 more customers happy after they buy.' },
      ai: { n: 'Battery and Software Lab', g: 'AI', d: 'Product strength +14% for each level. Needs HQ level 3.' },
      shield: { n: 'Certification Office', g: '§', d: 'Safety approvals and patents. Fewer legal and compliance shocks.' },
    },
    r: {
      eng: { n: 'Hardware engineer' }, rep: { n: 'Dealer sales' }, sup: { n: 'Field service technician' }, des: { n: 'Industrial designer' },
      ops: { n: 'Manufacturing lead', d: 'Cuts parts and running costs by 3% each. Up to 4' }, sec: { n: 'Safety and compliance engineer' },
    },
  },
  health: {
    label: 'Healthcare', unit: 'users', first: ['eng', 'law', 'sup', 'rep'],
    b: {
      lab: { n: 'Care Quality Unit', g: 'CARE', d: 'Product strength +10% for each level: better care pathways and follow-ups.' },
      mkt: { n: 'Health Camps', g: 'CAMP', d: 'Free check-up camps bring in patients. Tap to turn them into customers.' },
      sales: { n: 'Partnerships Office', d: 'Signs clinics, insurers and employers over time. Tap to collect.' },
      farm: { n: 'Secure Servers', g: 'DB', d: '+8,000 patient capacity for each level.' },
      wh: { n: 'Pharmacy Store', g: 'Rx', d: '+5,000 capacity and about 2% lower running costs for each level.' },
      hub: { n: 'Care Centre', g: 'CARE', d: 'Each level keeps about 2,500 more patients with you.' },
      shield: { n: 'Clinical Compliance', g: '§', d: 'Medical rules and data protection. Fewer legal and compliance shocks.' },
      ai: { n: 'Diagnostics AI Lab', g: 'AI', d: 'Product strength +14% for each level. Needs HQ level 3.' },
    },
    r: {
      rep: { n: 'Partnerships manager' }, sup: { n: 'Care coordinator' }, law: { n: 'Medical-legal counsel' },
      ops: { n: 'Clinical operations lead', d: 'Cuts running costs by 3% each. Up to 4' }, sec: { n: 'Data security engineer' },
    },
  },
  edu: {
    label: 'Education', unit: 'users', first: ['des', 'eng', 'rep', 'sup'],
    b: {
      lab: { n: 'Content Studio', g: 'EDU', d: 'Product strength +10% for each level: better courses.' },
      sales: { n: 'Admissions Office', d: 'Enrols learners and schools over time. Tap to collect.' },
      farm: { n: 'Server Farm', g: 'DB', d: '+8,000 learner capacity for each level.' },
      hub: { n: 'Student Help Desk', g: 'HELP', d: 'Each level keeps about 2,500 more learners from dropping out.' },
      ai: { n: 'AI Tutor Lab', g: 'AI', d: 'Product strength +14% for each level. Needs HQ level 3.' },
      wh: { n: 'Learning Centre', g: 'LC', d: '+5,000 capacity and about 2% lower running costs for each level.' },
    },
    r: {
      rep: { n: 'Admissions counsellor' }, sup: { n: 'Student success' }, des: { n: 'Learning designer' }, pm: { n: 'Course product manager' },
    },
  },
  property: {
    label: 'Property', unit: 'users', first: ['rep', 'eng', 'law', 'sup'],
    b: {
      lab: { n: 'Home Tour Studio', g: '360', d: 'Product strength +10% for each level: 3D tours, price checks and better listings.' },
      mkt: { n: 'Show Home', g: 'VISIT', d: 'Brings in buyer and tenant leads. Tap to turn them into customers.' },
      ai: { n: 'Pricing Data Lab', g: 'DATA', d: 'Product strength +14% for each level: valuations and rent predictions. Needs HQ level 3.' },
      sales: { n: 'Property Advisors', d: 'Lists homes and closes deals over time. Tap to collect.' },
      farm: { n: 'Listings Platform', g: 'DB', d: '+8,000 user capacity for each level.' },
      shield: { n: 'Legal and Title Desk', g: '§', d: 'Contracts and checks. Fewer legal and compliance shocks.' },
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

/* ---------------------------------------------------------------------------------------------
   How each business type actually works. The same building or role has a different weight in
   different businesses: a cold store matters far more to a food company than to a software one,
   a compliance team far more to a fintech. Weights multiply the base effect of that building or
   role (1 = the generic effect). sal scales the role's salary. why says, in one line, why it
   matters for this kind of company; the hire and build screens show it.
   --------------------------------------------------------------------------------------------- */
type Tune = { b: Partial<Record<BKey, number>>; r: Partial<Record<RKey, number>>; sal: Partial<Record<RKey, number>>; why: { b: Partial<Record<BKey, string>>; r: Partial<Record<RKey, string>> } };
export const TUNE: Record<Arch, Tune> = {
  software: {
    b: { lab: 1.4, ai: 1.3, hub: 1.2, sales: 1.2, wh: 0.6, shield: 0.8 }, r: { eng: 1.4, pm: 1.3, sec: 1.2, rep: 1.1, ops: 0.7 }, sal: { eng: 1.2, pm: 1.1, sec: 1.1 },
    why: { b: { lab: 'Software lives or dies on the product. Each level makes it worth more to customers and wins more of them.', hub: 'Software customers cancel quietly. Customer success catches them first.', ai: 'AI features are what customers now pay extra for.', wh: 'Software needs little physical space, so this does less for you.' },
      r: { eng: 'Your product is your factory. Engineers matter more here than anywhere.', pm: 'Decides what gets built. A good one stops engineers building the wrong thing.', sec: 'Big customers won\'t sign without a security review.', ops: 'Cloud bills are a small share of software costs, so the savings are smaller.' } },
  },
  fintech: {
    b: { shield: 1.6, ai: 1.4, hub: 1.2, lab: 1.1, wh: 0.7 }, r: { law: 1.6, sec: 1.5, eng: 1.2, ops: 1.2 }, sal: { law: 1.2, sec: 1.2, eng: 1.25 },
    why: { b: { shield: 'Without licences and audits, a regulator can shut you down overnight.', ai: 'Better risk models mean fewer bad loans and less fraud, which is most of your margin.', hub: 'People panic when money goes missing. Fast support keeps their trust.' },
      r: { law: 'Regulators decide whether you exist. Compliance is a product feature in finance.', sec: 'Fraudsters target payment apps first. Every breach costs money and trust.', ops: 'Watches fraud losses and payment failures, which eat fintech margins.' } },
  },
  marketplace: {
    b: { wh: 1.5, farm: 1.4, hub: 1.3, ai: 1.3, sales: 1.3, mkt: 1.2, lab: 0.8 }, r: { ops: 1.6, sup: 1.3, mkt: 1.3, rep: 1.2, eng: 0.8 }, sal: { sup: 0.8 },
    why: { b: { farm: 'Every order needs space to pick and pack. Capacity is your ceiling.', wh: 'Fulfilment is where delivery companies win or lose money on each order.', ai: 'Smarter routes and stock cut the cost of every single delivery.', hub: 'One late order can lose a customer for good. Riders need support too.' },
      r: { ops: 'Delivery is an operations business. Every minute and every bit of cost per order counts.', sup: 'Missing items and late riders happen daily. Support keeps customers coming back.', mkt: 'Marketplaces need both sides to grow. Marketing brings buyers in.', eng: 'The app matters, but operations matter more.' } },
  },
  brand: {
    b: { mkt: 1.5, studio: 1.5, lab: 1.3, farm: 1.2, wh: 1.2, shield: 1.2, ai: 0.9 }, r: { des: 1.6, mkt: 1.5, ops: 1.3, rep: 1.3, eng: 0.8 }, sal: { eng: 0.8 },
    why: { b: { mkt: 'Brands are built on attention. Marketing turns it into customers.', studio: 'The brand is the product. A studio keeps it fresh and talked about.', lab: 'Better products mean better reviews and repeat buyers.', shield: 'Copies and fakes appear as soon as you succeed.' },
      r: { des: 'In consumer brands, the look and feel is half the reason people buy.', mkt: 'Your biggest lever. Good brand marketers make the ad budget work much harder.', ops: 'Sourcing, factories and stock. Bad supply chains kill good brands.', rep: 'Shelf space in stores is hard to win and easy to lose.' } },
  },
  food: {
    b: { shield: 1.5, farm: 1.4, wh: 1.4, sales: 1.3, lab: 1.2, ai: 1.1 }, r: { ops: 1.6, sec: 1.6, rep: 1.3, mkt: 1.2, eng: 1.1, sup: 0.9 }, sal: { eng: 0.7, ops: 0.9, sup: 0.8 },
    why: { b: { farm: 'You can only sell what your kitchen can make.', wh: 'Food spoils. Cold storage cuts waste and lets you stock more.', shield: 'One food safety incident can close you. Testing protects the brand.', sales: 'Distribution gets you into shops and cafés where people buy food.' },
      r: { ops: 'Ingredient costs and waste decide whether food companies make money.', sec: 'Inspectors visit without warning. A safety officer keeps you open.', rep: 'Food is sold where people already shop. Distributors open those doors.', eng: 'Food technologists improve recipes, shelf life and cost per unit.' } },
  },
  hardware: {
    b: { farm: 1.5, lab: 1.4, shield: 1.4, wh: 1.3, hub: 1.3, ai: 1.1 }, r: { ops: 1.5, sec: 1.4, eng: 1.3, sup: 1.3, des: 1.2 }, sal: { eng: 1.1 },
    why: { b: { farm: 'Hardware is limited by how many units you can build.', lab: 'Each new version is cheaper to make and better to use.', shield: 'Products can\'t be sold without safety approvals.', hub: 'Things break. Service decides whether customers buy again.' },
      r: { ops: 'Manufacturing costs decide hardware margins.', sec: 'Safety failures mean recalls, and recalls can end a company.', eng: 'Better engineering means fewer parts and fewer failures.', sup: 'Field technicians fix things at customers\' homes and keep reviews good.' } },
  },
  health: {
    b: { shield: 1.6, hub: 1.4, ai: 1.3, lab: 1.2, sales: 1.2, farm: 0.9 }, r: { law: 1.5, sup: 1.4, sec: 1.4, rep: 1.2, eng: 1.1 }, sal: { law: 1.2, sup: 1.1 },
    why: { b: { shield: 'Medical rules and patient data laws are strict. Breaking them is not an option.', hub: 'Patients need someone to call. Good care keeps them with you.', ai: 'Better diagnostics are worth a lot to doctors and patients.', sales: 'Clinics, insurers and employers bring patients in bulk.' },
      r: { law: 'Health has the strictest rules of any industry.', sup: 'Care coordinators keep patients on track and coming back.', sec: 'Medical records are the most sensitive data there is.', rep: 'Partnerships with clinics and insurers bring patients you can\'t reach alone.' } },
  },
  edu: {
    b: { lab: 1.5, hub: 1.5, ai: 1.4, sales: 1.3, mkt: 1.2, wh: 0.8 }, r: { des: 1.5, sup: 1.4, rep: 1.3, pm: 1.2, mkt: 1.2 }, sal: { des: 0.9, sup: 0.8 },
    why: { b: { lab: 'Course quality is what parents and learners pay for.', hub: 'Most learners drop out. Help desks keep them going.', ai: 'AI tutors give every learner a personal teacher.', sales: 'Admissions and school partnerships fill your classes.' },
      r: { des: 'Learning designers turn content into courses people actually finish.', sup: 'Learners who get help finish, and those who finish recommend you.', rep: 'Counsellors convert curious parents into enrolments.', pm: 'Decides which courses to build next.' } },
  },
  property: {
    b: { sales: 1.6, shield: 1.4, wh: 1.3, hub: 1.2, lab: 0.9 }, r: { rep: 1.6, law: 1.4, sup: 1.2, ops: 1.2, eng: 0.9 }, sal: { rep: 1.1 },
    why: { b: { sales: 'Property is sold by people. Advisors close the deals that pay the bills.', shield: 'Every deal needs clean titles and contracts.', wh: 'Field teams inspect homes and handle visits in person.', hub: 'Tenants call when things break. Fast help keeps them renewing.' },
      r: { rep: 'Advisors are your revenue. Each one closes deals every month.', law: 'One bad title or contract can cost more than a year of fees.', sup: 'Tenant support decides renewals and reviews.', ops: 'Runs inspections, visits and maintenance in the field.' } },
  },
};

/* The numbers a founder in each business watches. The first one is always what you sold:
   units × price = revenue, so it agrees with the books to the rupee. The others come from the
   same units, customers and margins. */
type KIn = { users: number; mrr: number; gm: number; churn: number; cap: number; heads: number; staff: number; units: number; price: number; u: string; us: string; per?: string; b: (k: BKey) => number; money: (v: number) => string; fmt: (v: number) => string };
const pc = (v: number) => (Math.round(v * 1000) / 10) + '%';
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const sold = (x: KIn): [string, string, string] => [cap1(x.us) + (x.per ? ' paid for' : ' sold'), x.fmt(x.units) + '/mo', `${x.fmt(x.units)} × ${x.money(x.price)}${x.per ? ' ' + x.per : ' each'} = ${x.money(x.mrr)} revenue last month`];
export const KPI: Record<Arch, (x: KIn) => [string, string, string][]> = {
  software: (x) => [sold(x),
    ['Paying companies', x.fmt(Math.max(1, Math.round(x.units / 12))), 'About 12 subscriptions per company'],
    ['Monthly churn', pc(x.churn), 'Share of customers who cancel each month. Under 2% is good'],
    ['Servers in use', pc(Math.min(1, x.users / Math.max(1, x.cap))), 'How full your capacity is']],
  fintech: (x) => [sold(x),
    ['Money moved', x.money(x.units * x.price / 0.012) + '/mo', 'You keep about 1.2% of what flows through you'],
    ['Active users', x.fmt(x.users), 'People using you this month'],
    ['Fraud losses', x.money(x.units * x.price * 0.07 / (1 + 0.25 * x.b('shield'))) + '/mo', 'Compliance and risk teams bring this down']],
  marketplace: (x) => [sold(x),
    ['Gross order value', x.money(x.units * x.price / 0.2) + '/mo', 'What customers paid. You keep about 20%'],
    ['Orders per customer', String(Math.round((x.units / Math.max(1, x.users)) * 10) / 10) + '/mo', 'How often an average customer orders'],
    ['Capacity used', pc(Math.min(1, x.users / Math.max(1, x.cap))), 'Over 90% means late orders. Build more stores']],
  brand: (x) => [sold(x),
    ['Per customer', String(Math.round((x.units / Math.max(1, x.users)) * 10) / 10) + '/mo', 'Products an average customer buys a month'],
    ['Gross margin', pc(x.gm), 'Left from each sale after making the product'],
    ['Repeat buyers', pc(Math.max(0.1, Math.min(0.8, 1 - x.churn * 8))), 'Customers who buy again. The heart of a brand']],
  food: (x) => [sold(x),
    ['Per customer', String(Math.round((x.units / Math.max(1, x.users)) * 10) / 10) + '/mo', 'How often an average customer buys'],
    ['Food cost', pc(1 - x.gm), 'Ingredients and packaging as a share of sales. Under 35% is healthy'],
    ['Waste', pc(Math.max(0.02, 0.09 - 0.01 * x.b('wh'))), 'Food thrown away. Cold storage brings it down']],
  hardware: (x) => [sold(x),
    ['Customers', x.fmt(x.users), 'People and businesses using your products'],
    ['Gross margin', pc(x.gm), 'Left after parts and assembly'],
    ['Service calls', x.fmt(Math.round(x.users * 0.02 / (1 + 0.2 * x.b('hub')))) + '/mo', 'Service centres keep this down']],
  health: (x) => [sold(x),
    ['Patients', x.fmt(x.users), 'People in your care'],
    ['Visits per patient', String(Math.round((x.units / Math.max(1, x.users)) * 10) / 10) + '/mo', 'How often a patient sees you'],
    ['Patients kept each month', pc(1 - x.churn), 'Above 97% means patients trust you']],
  edu: (x) => [sold(x),
    ['Learners', x.fmt(x.users), 'Students enrolled right now'],
    ['Course completion', pc(Math.min(0.85, 0.3 + 0.03 * x.b('hub') + 0.03 * x.b('lab'))), 'Better content and help desks raise this'],
    ['Learners lost each month', pc(x.churn), 'Dropouts. The biggest risk in education']],
  property: (x) => [sold(x),
    ['Active listings', x.fmt(Math.round(x.users * 0.15)), 'Homes and offices on your platform'],
    ['Customers', x.fmt(x.users), 'Buyers, renters and owners using you'],
    ['Advisors and staff', x.fmt(x.heads + x.staff), 'People who close and service deals']],
};

/* The first time you hire a role or open a building, a short story of what it changed. */
export const FIRSTS: Record<Arch, { r: Partial<Record<RKey, string>>; b: Partial<Record<BKey, string>> }> = {
  software: { r: { eng: 'Your first engineer rewrites the sign-up flow in a weekend. Trial sign-ups go up the next Monday.', pm: 'Your first product manager kills four features nobody used. The team ships faster without them.', sup: 'Your first customer success manager calls every account that hasn\'t logged in for two weeks. Three of them were about to cancel.', sec: 'Your first security engineer finds an open database on day two. Nobody had noticed.' },
    b: { lab: 'The Dev Lab opens. For the first time, the engineers have a room with a whiteboard and no customer calls.', farm: 'The Server Farm goes live. The site stops slowing down every Monday morning.', hub: 'Customer Success moves into its own space. Renewals become someone\'s actual job.', ai: 'The AI Lab ships its first feature: summaries of every customer\'s usage. Sales loves it.' } },
  fintech: { r: { law: 'Your first compliance officer reads every customer check from the last year and finds 200 incomplete files. You fix them before anyone asks.', sec: 'Your first fraud engineer blocks a ring of fake accounts in her first week.', eng: 'Your first payments engineer cuts failed transactions in half.', ops: 'Your risk lead finds you have been refunding the same fraudsters three times.' },
    b: { shield: 'The Compliance Office opens. Your licence application finally has a real team behind it.', ai: 'The Risk AI Lab trains its first model. Fraud losses fall the next month.', farm: 'Your own Data Centre goes live. Payments clear in seconds, not minutes.', hub: 'The Support Centre opens 24 hours a day. People with money problems don\'t wait for business hours.' } },
  marketplace: { r: { ops: 'Your first operations lead redraws every delivery route on a whiteboard. Average delivery time falls by eight minutes.', sup: 'Your first support agent answers 300 messages on day one, most of them "where is my order?".', mkt: 'Your first growth marketer runs a neighbourhood flyer test. It beats every online ad you ran.', rep: 'Your first seller partnerships manager signs twelve local shops in a week.' },
    b: { farm: 'Your first Dark Store opens. Shelves, scanners and a whiteboard of today\'s orders.', wh: 'The Fulfilment Centre opens. Orders are packed in four minutes instead of twelve.', hub: 'Riders get a hub with water, chargers and a place to sit between orders.', ai: 'The Routing AI Lab sends its first optimised routes. Riders complete more orders per shift.' } },
  brand: { r: { des: 'Your first designer redoes the packaging. People start posting photos of the box.', mkt: 'Your first brand marketer finds that customers love one product you barely advertise.', ops: 'Your supply chain manager finds a factory that makes the same thing for 20% less.', rep: 'Your first retail sales hire gets you into a chain of 40 stores.' },
    b: { mkt: 'The Marketing Tower opens. Shoots, influencer packages and ads all come from one place now.', studio: 'The Brand Studio opens. The brand finally has a look that is consistent everywhere.', farm: 'Your own Factory starts production. You control quality for the first time.', lab: 'The Design Studio opens. Samples come back in a week instead of a month.' } },
  food: { r: { ops: 'Your first production manager weighs everything that gets thrown away. Waste was 14% of sales.', sec: 'Your first food safety officer redoes the temperature logs. The next inspection takes ten minutes.', rep: 'Your first distribution hire gets you into 30 corner shops in a month.', eng: 'Your first food technologist adds three days to your shelf life without changing the taste.' },
    b: { farm: 'Your Production Kitchen opens. You can finally make more than you sell.', wh: 'The Cold Store is switched on. Nothing spoils over the weekend any more.', shield: 'The Food Safety Lab tests its first batch. You print the results on the label.', sales: 'The Distribution Office opens. Vans leave at 5 a.m. with your name on the side.' } },
  hardware: { r: { ops: 'Your first manufacturing lead cuts six parts from the design. Each unit costs less to build.', sec: 'Your safety engineer finds a battery issue before any customer does.', eng: 'Your first hardware engineer gets the prototype to survive a drop test.', sup: 'Your first field technician fixes ten units in a day and writes down every fault.' },
    b: { farm: 'The Assembly Plant starts its first shift. The first hundred units roll off the line.', lab: 'The R&D Lab opens. Prototypes take days instead of weeks.', shield: 'The Certification Office files your safety approvals. Retailers can finally stock you.', hub: 'The Service Centre opens. Broken units get fixed in two days instead of two weeks.' } },
  health: { r: { law: 'Your first medical-legal counsel rewrites your consent forms. Hospitals start returning your calls.', sup: 'Your first care coordinator calls every patient who missed a follow-up.', sec: 'Your data security engineer encrypts every patient record. You sleep better.', rep: 'Your first partnerships manager signs a clinic chain with 20 branches.' },
    b: { shield: 'Clinical Compliance opens. Your first audit passes without a single finding.', hub: 'The Care Centre opens. Patients can talk to a person, not a bot.', ai: 'The Diagnostics AI Lab flags its first early warning that a doctor confirms.', sales: 'The Partnerships Office signs its first insurer.' } },
  edu: { r: { des: 'Your first learning designer cuts every lesson to under ten minutes. Completion jumps.', sup: 'Your first student success hire calls learners who stopped logging in. Half come back.', rep: 'Your first admissions counsellor fills next month\'s batch in a week.', pm: 'Your course product manager finds which lessons learners skip, and why.' },
    b: { lab: 'The Content Studio opens: cameras, lights and a quiet room to record.', hub: 'The Student Help Desk opens. Questions get answered in minutes, not days.', ai: 'The AI Tutor Lab launches practice questions that adapt to each learner.', sales: 'The Admissions Office signs its first school partnership.' } },
  property: { r: { rep: 'Your first property advisor closes three rentals in her first week.', law: 'Your first legal hire finds a title problem that would have voided a big sale.', sup: 'Your first tenant support agent fixes a leaking tap before the tenant has to call twice.', ops: 'Your field operations lead visits every listing. A dozen photos were years old.' },
    b: { sales: 'Property Advisors move into their own office. Walk-ins start the same week.', shield: 'The Legal and Title Desk opens. Every deal is checked before signing.', wh: 'The Field Office opens. Inspections happen the same day they are booked.', hub: 'Tenant Support opens a hotline. Renewals go up.' } },
};

/* Building names inside a sentence. Most are places ("the Cold Store", "a Dev Lab"), but some are functions or teams
   ("Engineering", "Standards and Import", "Cloud Infrastructure") that read wrong with "a" or "the" in front. */
const PLACE = /(Lab|Centre|Center|Office|Desk|Studio|Store|Warehouse|Plant|Kitchen|Hub|House|Depot|Factory|Workshop|Roastery|Atelier|Stop|Farm|Tower|Academy|Unit|Platform|Shop|App|Helpline|Gym|Room|Lounge|Caf[eé]|Canteen|Fleet|Network|Planner|Team|Co-packer|Manufacturer)$/i;
export const isPlace = (name: string) => PLACE.test(name);
/** "Build an Agronomy Lab", "Set up Standards and Import". */
export const buildIt = (name: string) => (isPlace(name) ? `Build ${/^([AEIO]|R&D)/.test(name) ? 'an' : 'a'} ${name}` : `Set up ${name}`);

/* Sectors whose first-hire and first-building stories differ from their business type's. Food
   delivery borrows the packaged-food mechanics, but it signs restaurants and runs riders: it has
   no shelf life, labels or corner shops. A sector listed here uses only its own stories. */
export const FIRSTS_BY_SECTOR: Record<string, { r: Partial<Record<RKey, string>>; b: Partial<Record<BKey, string>> }> = {
  food: { r: { ops: 'Your first city operations manager redraws the delivery zones. Average delivery time falls by six minutes.', rep: 'Your first restaurant account manager signs fifteen kitchens in a month, two of them local favourites.', eng: 'Your first platform engineer fixes the checkout that froze every dinner rush. Fewer baskets are abandoned the next week.', sup: 'Your first order support agent answers 200 messages on day one, most of them "where is my food?".', sec: 'Your first fraud analyst finds one account claiming "my food never arrived" on forty orders.', law: 'Your first food compliance manager checks every partner kitchen\'s licence. Three had expired.' },
    b: { farm: 'More restaurants go live in your app. Customers scroll past more kitchens than they can try.', wh: 'Your own kitchen fires up. Your three best-selling dishes now come from a kitchen you run.', hub: 'Riders get a hub with water, chargers and a place to sit between orders.', ai: 'Delivery-time predictions go live. The times you promise start matching the times food arrives.', sales: 'Restaurant sales gets its own team. The first partner buys a spot on your home screen.', shield: 'Every partner kitchen\'s food licence and hygiene check is now on file before it goes live.', mkt: 'The growth team runs its first lunch-hour offer. Office orders double that Friday.' } },
  // solar borrows the hardware mechanics, but it puts systems on roofs: no drop tests, no shops to stock it
  solar: { r: { ops: 'Your first installation manager plans two roofs a day instead of one. Nobody waits for a missing cable any more.', eng: 'Your first solar design engineer finds that half your systems faced the wrong way for the afternoon sun. The next ones make more power.', rep: 'Your first solar sales consultant sits at kitchen tables and explains the monthly savings. One street signs up together.', sup: 'Your first service technician fixes ten systems in a week and writes down every fault.', sec: 'Your first electrical safety officer stops a job over a loose harness. Nobody falls, and nobody argues next time.', law: 'Your first approvals coordinator finds eleven applications stuck on one missing signature. They clear in a week.', pm: 'Your first project manager gives every customer an installation date, and keeps it.' },
    b: { farm: 'Your own crews start work. Homes go from signature to power in days, not weeks.', wh: 'Panels, inverters and mounting frames now sit on your own shelves. No roof waits for a part.', lab: 'Every roof now gets a proper survey and a system sized for the home under it.', shield: 'Someone now owns the paperwork and the inspections. Finished systems get approved and switched on sooner.', hub: 'Faults get fixed in two days instead of two weeks.', ai: 'You can now see every system\'s output. You call customers about a fault before they notice it.', sales: 'Site visits and quotes now have their own team. The first month fills up in a week.', acad: 'The first crew finishes its electrical and roof-safety training.' } },
  // agritech buys from farms and sells to shops and factories: no kitchen, labels or shelf life. Building stories name no building, so a country's own name for it still fits
  agri: { r: { ops: 'Your first supply chain manager weighs what spoils between the farm and the buyer. It was 18% of everything you bought.', eng: 'Your first agronomist walks the fields with your farmers. Their next harvest grades higher and sells for more.', rep: 'Your first buyer sales hire signs 30 shops and two food factories in a month.', sup: 'Your first farmer support hire calls every farmer who was paid late. Most of them sell to you again.', sec: 'Your first quality inspector grades every crate at the gate. Buyers stop sending produce back.', law: 'Your first licensing officer puts every permit in one folder. Trucks stop getting held up over paperwork.', pm: 'Your first category manager finds that two crops make most of your profit.' },
    b: { farm: 'Farmers queue at dawn to have their produce weighed, graded and paid on the spot.', wh: 'The cold room is switched on. Produce picked on Monday still sells on Friday.', lab: 'The first soil tests come back. Farmers who follow the advice grow more on the same land.', hub: 'Farmers now have someone to call about prices and payments, in their own language.', sales: 'Vans leave at 5 a.m. with your name on the side, full of produce for shops and factories.', shield: 'Your paperwork is finally in order. Trucks no longer get held up moving produce.', ai: 'The first price forecasts come in. You buy before prices rise, not after.', mkt: 'The first field day draws a crowd. Forty farmers sign up before lunch.', acad: 'The first training class fills up. Farmers learn when to plant, spray and harvest.' } },
};

/* ---------------------------------------------------------------------------------------------
   What you actually sell, and what one of it costs. Revenue is always units × price, so when a
   story says a customer bought 200 scooters, revenue goes up by exactly 200 × the scooter price.
   Prices are in game units (rupees before the country's money scale) and are the company's own
   revenue per unit: for a marketplace that is its cut of each order, not the basket value.
   --------------------------------------------------------------------------------------------- */
export type Product = { u: string; us: string; price: number; per?: string };
export const PRODUCT_BY_ARCH: Record<Arch, Product> = {
  software: { u: 'subscription', us: 'subscriptions', price: 2000, per: 'a month' },
  fintech: { u: 'active account', us: 'active accounts', price: 150, per: 'a month' },
  marketplace: { u: 'order', us: 'orders', price: 90 },
  brand: { u: 'product', us: 'products', price: 1200 },
  food: { u: 'order', us: 'orders', price: 350 },
  hardware: { u: 'device', us: 'devices', price: 15000 },
  health: { u: 'consultation', us: 'consultations', price: 600 },
  edu: { u: 'course subscription', us: 'course subscriptions', price: 1500, per: 'a month' },
  property: { u: 'deal', us: 'deals', price: 60000 },
};
export const PRODUCT_BY_SECTOR: Record<string, Product> = {
  ev: { u: 'scooter', us: 'scooters', price: 120000 }, solar: { u: 'rooftop solar system', us: 'rooftop solar systems', price: 250000 },
  qcom: { u: 'order', us: 'orders', price: 90 }, logistics: { u: 'shipment', us: 'shipments', price: 180 }, mobility: { u: 'ride', us: 'rides', price: 40 },
  b2b: { u: 'wholesale order', us: 'wholesale orders', price: 2500 },
  upi: { u: 'payment', us: 'payments', price: 2 }, bnpl: { u: 'loan', us: 'loans', price: 600 }, remit: { u: 'transfer', us: 'transfers', price: 250 },
  saas: { u: 'subscription', us: 'subscriptions', price: 2500, per: 'a month' }, aiapp: { u: 'subscription', us: 'subscriptions', price: 1500, per: 'a month' },
  cyber: { u: 'licence', us: 'licences', price: 8000, per: 'a month' }, climate: { u: 'licence', us: 'licences', price: 5000, per: 'a month' }, regtech: { u: 'licence', us: 'licences', price: 10000, per: 'a month' },
  razor: { u: 'razor kit', us: 'razor kits', price: 500 }, skincare: { u: 'bottle', us: 'bottles', price: 700 }, shoes: { u: 'pair of shoes', us: 'pairs of shoes', price: 3500 },
  scent: { u: 'bottle of perfume', us: 'bottles of perfume', price: 2500 }, modest: { u: 'outfit', us: 'outfits', price: 2800 }, active: { u: 'piece of sportswear', us: 'pieces of sportswear', price: 1800 },
  food: { u: 'meal', us: 'meals', price: 350 }, chips: { u: 'pack', us: 'packs', price: 40 }, coffee: { u: 'bag of coffee', us: 'bags of coffee', price: 600 },
  bev: { u: 'bottle', us: 'bottles', price: 60 }, dates: { u: 'box of dates', us: 'boxes of dates', price: 800 }, pet: { u: 'bag of pet food', us: 'bags of pet food', price: 900 },
  agri: { u: 'crate', us: 'crates', price: 1500 }, altprotein: { u: 'pack', us: 'packs', price: 300 },
  aiglobal: { u: 'subscription', us: 'subscriptions', price: 8500, per: 'a month' }, insure: { u: 'policy', us: 'policies', price: 900, per: 'a month' },
  gaming: { u: 'coin pack', us: 'coin packs', price: 99 }, deeptech: { u: 'drone', us: 'drones', price: 1200000 },
  health: { u: 'consultation', us: 'consultations', price: 600 }, edtech: { u: 'course subscription', us: 'course subscriptions', price: 1500, per: 'a month' },
  prop: { u: 'deal', us: 'deals', price: 60000 },
};
export function productFor(sectorId: string, arch: Arch): Product {
  return PRODUCT_BY_SECTOR[sectorId] || PRODUCT_BY_ARCH[arch];
}

/* ---------------------------------------------------------------------------------------------
   Home-market size: the most yearly revenue the category leader can reach in one country, in that
   country's own money. Set a little above today's real leaders so a great company can be the biggest,
   but not many times bigger than anything real. Growth slows as a company nears it; going abroad
   (its own market) or a second business grows past it.
   India anchors (FY25 revenue): Blinkit ₹5,206 Cr, Delhivery ₹8,932 Cr, Paytm ₹6,900–8,400 Cr,
   Eternal (Zomato) ₹20,243 Cr incl. quick commerce, Ola Electric peak ₹5,010 Cr, Mamaearth ₹2,067 Cr,
   Nykaa ₹7,950 Cr. US anchors (2024): DoorDash $10.7B, Instacart ~$3.4B, Rivian ~$5B, Sunrun ~$2B. */
export const MARKET_IN: Record<string, number> = { // ₹ crore a year
  qcom: 8000, upi: 12000, saas: 9000, health: 6000, edtech: 5000, food: 16000, ev: 7500, skincare: 4000,
  chips: 6000, coffee: 1500, shoes: 4500, razor: 2500, logistics: 12000, agri: 3500, prop: 3000, solar: 12000,
  // aiglobal: the market an Indian team can sell to abroad, in rupees; insure: retail term and savings; deeptech: drones and defence electronics
  aiglobal: 40000, insure: 15000, gaming: 4000, deeptech: 5000,
};
export const MARKET_US: Record<string, number> = { // US$ billion a year
  qcom: 5, upi: 6, saas: 8, health: 4, edtech: 1.5, food: 15, ev: 8, skincare: 2,
  chips: 1.5, coffee: 2, shoes: 3, razor: 0.8, logistics: 4, agri: 0.8, prop: 3, solar: 3,
  aiglobal: 6, insure: 10, gaming: 3, deeptech: 6,
};
/** Market size in game money (rupee units) for a sector in a country; m is the country pack's display factor. */
export function marketSize(sector: string, country: string, m: number): number {
  const inr = (MARKET_IN[sector] ?? 5000) * 1e7, usd = (MARKET_US[sector] ?? 3) * 1e9;
  if (country === 'in') return inr;
  if (country === 'ng') return inr * 0.15;                // a smaller, younger market than India
  const share: Record<string, number> = { us: 1, uk: 0.2, ae: 0.05, sg: 0.03 }; // size against the US
  const local = usd * (share[country] ?? 0.2) * ({ us: 1, uk: 0.8, ae: 3.67, sg: 1.35 } as any)[country] || usd * 0.2;
  return local / (m || 1);                                // display money back to game units
}
