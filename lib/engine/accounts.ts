/*
 * Key customers and product launches.
 *
 * KEY CUSTOMERS: every company has up to five named accounts that matter more than the rest:
 * a client company for software, a supermarket chain for a consumer brand, a hospital for a
 * health company. Each one has a share of revenue and a satisfaction score (0-100). Satisfaction
 * moves every month toward what the company actually delivers: product quality, support cover,
 * operations health, price, outages. Happy accounts renew, grow and refer others; unhappy ones
 * warn you, then leave. Nothing here is random luck: the hash only picks names.
 *
 * LAUNCHES: what a company can build next depends on its business type. A launch costs months of
 * running costs, takes months to build (fewer with more engineers), and lands or flops depending on
 * product quality, the team, buzz, the season and whether a key customer asked for it.
 *
 * The engine passes an api object, so this file holds no game state of its own.
 */

/* ---------- names ---------- */
const FIRST: Record<string, any> = {
  in: ['Sharma', 'Reddy', 'Iyer', 'Mehta', 'Bansal', 'Kapoor', 'Nair', 'Desai', 'Agarwal', 'Rao', 'Malhotra', 'Pillai'],
  us: ['Hudson', 'Summit', 'Pioneer', 'Redwood', 'Lakeside', 'Granite', 'Harbor', 'Cedar', 'Liberty', 'Prairie', 'Bayview', 'Keystone'],
  uk: ['Thames', 'Albion', 'Kingsway', 'Harrow', 'Pennine', 'Severn', 'Mercia', 'Whitehall', 'Avon', 'Cotswold', 'Northgate', 'Clyde'],
  sg: ['Merlion', 'Tanjong', 'Orchard', 'Raffles', 'Kallang', 'Bukit', 'Marina', 'Jurong', 'Changi', 'Serangoon', 'Tampines', 'Bedok'],
  ae: ['Al Noor', 'Gulf', 'Falcon', 'Oasis', 'Al Safa', 'Emirates', 'Al Waha', 'Pearl', 'Dune', 'Al Reem', 'Corniche', 'Saadiyat'],
  ng: ['Eko', 'Zenith', 'Adebayo', 'Okafor', 'Lagoon', 'Unity', 'Ikoyi', 'Chukwu', 'Bello', 'Sterling', 'Ibeto', 'Niger Delta'],
};
/* what a key customer is, by business type */
const KIND: Record<string, any> = {
  software: { w: 'client', sfx: ['Logistics', 'Retail', 'Finance', 'Healthcare', 'Foods', 'Motors', 'Insurance', 'Textiles'] },
  fintech: { w: 'partner', sfx: ['Bank', 'Retail', 'Merchants', 'Credit Co-op', 'Traders', 'Wholesale', 'Pharmacies', 'Fuel Stations'] },
  marketplace: { w: 'partner', sfx: ['Supermarkets', 'Distributors', 'Farms', 'Traders', 'Wholesale', 'Kirana Network', 'Dairy', 'Fresh'] },
  brand: { w: 'retailer', sfx: ['Supermarkets', 'Stores', 'Pharmacies', 'Mart', 'Department Stores', 'Online Store', 'Hypermarket', 'Salons'] },
  food: { w: 'account', sfx: ['Corporate Canteens', 'Hotels', 'Cafés', 'Caterers', 'Supermarkets', 'Schools', 'Hospitals', 'Airlines'] },
  hardware: { w: 'dealer', sfx: ['Motors', 'Fleet', 'Dealers', 'Logistics', 'Rentals', 'Distributors', 'Electricals', 'Couriers'] },
  health: { w: 'partner', sfx: ['Hospital', 'Clinics', 'Diagnostics', 'Pharmacies', 'Insurance', 'Medical College', 'Care Homes', 'Labs'] },
  edu: { w: 'partner', sfx: ['School', 'College', 'Institute', 'Coaching Centre', 'University', 'Academy', 'Skills Council', 'Corporate Training'] },
  // sectors that share a business type but not its customers
  aiglobal: { w: 'client', sfx: ['Outfitters', 'Supply Co.', 'Home Goods', 'Candle Co.', 'Coffee Roasters', 'Pet Supply', 'Skincare Co.', 'Bike Shop'] },
  insure: { w: 'partner', sfx: ['Life Insurance', 'General Insurance', 'Mutual Fund', 'Bank', 'Health Insurance', 'Co-operative Bank', 'Payroll Services', 'Employers'] },
  gaming: { w: 'partner', sfx: ['Studios', 'Media', 'Telecom', 'Brands', 'Audio', 'Entertainment', 'Records', 'Publishing'] },
  deeptech: { w: 'buyer', sfx: ['Police', 'Disaster Response Force', 'Army Command', 'Forest Department', 'Border Force', 'Coast Guard', 'Power Grid', 'Mining Corporation'] },
  agri: { w: 'buyer', sfx: ['Food Processors', 'Supermarkets', 'Wholesale Traders', 'Hotels', 'Flour Mills', 'Exporters', 'Restaurants', 'Caterers'] },
  pet: { w: 'retailer', sfx: ['Pet Stores', 'Vets', 'Kennels', 'Groomers', 'Pet Hotels', 'Pet Superstore', 'Dog Daycare', 'Rescue Centre'] },
  property: { w: 'developer', sfx: ['Developers', 'Builders', 'Realty', 'Estates', 'Homes', 'Housing', 'Infra', 'Properties'] },
};
const kindOf = (api: any) => KIND[api.sector] || KIND[api.arch] || KIND.software;
const W = (api: any) => kindOf(api).w;
/** what this business calls a key customer: a client, a partner, a retailer, a dealer */
export const accountWord = (arch: any, sector?: any) => W({ arch, sector });
const poss = (n: any) => (/s$/i.test(n) ? `${n}'` : `${n}'s`);
/* every account cares most about one thing */
const CARES = ['quality', 'support', 'price', 'ops'];

/* ---------- launches by business type ---------- */
/* m: months to build with 2 engineers, cost: months of running costs, up: customers % if it lands,
   vpu: revenue per customer % if it lands, ask: what a key customer asks for (ties requests to launches) */
export const LAUNCHES: Record<string, any> = {
  software: [
    { id: 'mobile', n: 'Mobile app', m: 3, cost: 1.5, up: 12, vpu: 0, ask: 'a mobile app for their field teams' },
    { id: 'sso', n: 'Enterprise security (SSO, audit logs)', m: 2, cost: 1, up: 4, vpu: 12, ask: 'single sign-on and audit logs before they renew' },
    { id: 'aiassist', n: 'AI assistant inside the product', m: 4, cost: 2.5, up: 10, vpu: 10, ask: 'an AI assistant like the one their CEO saw at a conference' },
    { id: 'integ', n: 'Integrations marketplace', m: 3, cost: 1.5, up: 8, vpu: 5, ask: 'an integration with the tools they already use' },
    { id: 'analytics', n: 'Analytics and reports', m: 2, cost: 1, up: 3, vpu: 8, ask: 'reports they can show their board' },
  ],
  fintech: [
    { id: 'credit', n: 'Small credit lines', m: 4, cost: 2.5, up: 6, vpu: 18, ask: 'short-term credit for their customers' },
    { id: 'qr', n: 'Merchant QR and soundbox', m: 2, cost: 1.2, up: 14, vpu: 0, ask: 'QR payments at every counter' },
    { id: 'insure', n: 'Insurance add-ons', m: 3, cost: 1.5, up: 3, vpu: 10, ask: 'insurance they can offer at checkout' },
    { id: 'payouts', n: 'Bulk payouts API', m: 2, cost: 1, up: 5, vpu: 6, ask: 'bulk payouts to their suppliers' },
  ],
  marketplace: [
    { id: 'sub', n: 'Membership plan', m: 2, cost: 1, up: 4, vpu: 10, ask: 'a membership with free delivery for their staff' },
    { id: 'sameday', n: 'Same-day delivery', m: 3, cost: 2, up: 12, vpu: 0, ask: 'same-day delivery to their stores' },
    { id: 'sellerfin', n: 'Seller financing', m: 4, cost: 2.5, up: 6, vpu: 12, ask: 'working capital against their sales' },
    { id: 'privlabel', n: 'Own label products', m: 3, cost: 2, up: 3, vpu: 14, ask: 'a cheaper own-label range' },
  ],
  brand: [
    { id: 'variant', n: 'A new variant', m: 2, cost: 1, up: 8, vpu: 0, ask: 'a new variant for the season' },
    { id: 'premium', n: 'A premium range', m: 3, cost: 1.8, up: 3, vpu: 15, ask: 'a premium range for their best shelves' },
    { id: 'minis', n: 'Small packs at a low price', m: 2, cost: 1, up: 14, vpu: -6, ask: 'small packs for smaller towns' },
    { id: 'd2capp', n: 'Your own online store', m: 3, cost: 1.5, up: 6, vpu: 6, ask: 'faster restocking through an online order portal' },
  ],
  food: [
    { id: 'menu', n: 'A new menu', m: 1, cost: .8, up: 7, vpu: 3, ask: 'a new menu for their staff' },
    { id: 'packaged', n: 'Packaged range for shops', m: 3, cost: 2, up: 10, vpu: 0, ask: 'a packaged range for their shelves' },
    { id: 'kitchen2', n: 'A second kitchen across town', m: 3, cost: 2.5, up: 12, vpu: 0, ask: 'delivery to their other office' },
    { id: 'healthy', n: 'A healthy range', m: 2, cost: 1, up: 5, vpu: 6, ask: 'healthier options for their people' },
  ],
  // agritech: the food launches' numbers and ids (so saved games keep working), with farm-business names
  agri: [
    { id: 'menu', n: 'Graded premium produce', m: 1, cost: .8, up: 7, vpu: 3, ask: 'graded produce they can sell at a premium' },
    { id: 'packaged', n: 'Packaged range for shops', m: 3, cost: 2, up: 10, vpu: 0, ask: 'a packaged range for their shelves' },
    { id: 'kitchen2', n: 'A second growing region', m: 3, cost: 2.5, up: 12, vpu: 0, ask: 'supply from a second growing region' },
    { id: 'healthy', n: 'An organic range', m: 2, cost: 1, up: 5, vpu: 6, ask: 'certified organic produce' },
  ],
  // a roaster and a snack brand cook for nobody: the food launches' numbers and ids again, with what they would really launch
  coffee: [
    { id: 'menu', n: 'A new blend', m: 1, cost: .8, up: 7, vpu: 3, ask: 'a house blend of their own' },
    { id: 'packaged', n: 'Capsules and drip bags', m: 3, cost: 2, up: 10, vpu: 0, ask: 'capsules and drip bags for their shelves' },
    { id: 'kitchen2', n: 'A second roastery', m: 3, cost: 2.5, up: 12, vpu: 0, ask: 'fresh roasts for their outlets in another city' },
    { id: 'healthy', n: 'A decaf range', m: 2, cost: 1, up: 5, vpu: 6, ask: 'a decaf their customers keep asking for' },
  ],
  chips: [
    { id: 'menu', n: 'A new flavour', m: 1, cost: .8, up: 7, vpu: 3, ask: 'a new flavour for the season' },
    { id: 'packaged', n: 'Multipacks for supermarkets', m: 3, cost: 2, up: 10, vpu: 0, ask: 'multipacks for their shelves' },
    { id: 'kitchen2', n: 'A second factory line', m: 3, cost: 2.5, up: 12, vpu: 0, ask: 'enough stock for their stores in another region' },
    { id: 'healthy', n: 'A baked range', m: 2, cost: 1, up: 5, vpu: 6, ask: 'a baked range with less oil' },
  ],
  pet: [
    { id: 'recipe', n: 'A new recipe', m: 1, cost: .8, up: 7, vpu: 3, ask: 'a grain-free recipe for their customers' },
    { id: 'treats', n: 'A treats range', m: 2, cost: 1, up: 6, vpu: 5, ask: 'treats to sell at the till' },
    { id: 'subs', n: 'Monthly food subscription', m: 2, cost: 1.5, up: 8, vpu: 4, ask: 'regular deliveries so owners never run out' },
    { id: 'vetdiet', n: 'A vet-approved diet range', m: 3, cost: 2, up: 5, vpu: 8, ask: 'special diets they can recommend' },
  ],
  hardware: [
    { id: 'model2', n: 'A new model', m: 6, cost: 4, up: 12, vpu: 4, ask: 'a model built for heavier daily use' },
    { id: 'service', n: 'Service plans', m: 2, cost: 1, up: 2, vpu: 12, ask: 'a service plan with guaranteed repair times' },
    { id: 'swap', n: 'Battery swap or refill network', m: 5, cost: 3.5, up: 10, vpu: 6, ask: 'a way to keep vehicles running without waiting' },
    { id: 'fleetapp', n: 'Fleet tracking app', m: 2, cost: 1, up: 5, vpu: 5, ask: 'live tracking for their fleet' },
  ],
  health: [
    { id: 'tele', n: 'Video consultations', m: 2, cost: 1.2, up: 10, vpu: 0, ask: 'video consultations for follow-ups' },
    { id: 'labs', n: 'Home lab tests', m: 3, cost: 2, up: 6, vpu: 10, ask: 'lab tests at home for their patients' },
    { id: 'pharm', n: 'Medicine delivery', m: 3, cost: 2, up: 8, vpu: 6, ask: 'medicines delivered after a consult' },
    { id: 'records', n: 'Digital health records', m: 2, cost: 1, up: 4, vpu: 4, ask: 'records their doctors can see in one place' },
  ],
  edu: [
    { id: 'course', n: 'A new course', m: 2, cost: 1, up: 8, vpu: 0, ask: 'a course in what their students ask for most' },
    { id: 'centres', n: 'Offline learning centres', m: 4, cost: 3, up: 10, vpu: 6, ask: 'a centre near their campus' },
    { id: 'place', n: 'Placement programme', m: 3, cost: 1.5, up: 6, vpu: 10, ask: 'help placing their students in jobs' },
    { id: 'tutor', n: 'AI tutor', m: 3, cost: 2, up: 9, vpu: 4, ask: 'a tutor students can ask at midnight' },
  ],
  property: [
    { id: 'rentals', n: 'Rental management', m: 2, cost: 1.2, up: 8, vpu: 4, ask: 'someone to manage their unsold flats as rentals' },
    { id: 'loans', n: 'Home loan desk', m: 3, cost: 1.5, up: 4, vpu: 12, ask: 'faster home loans for their buyers' },
    { id: 'interiors', n: 'Interiors service', m: 3, cost: 2, up: 3, vpu: 14, ask: 'ready-to-move interiors for their buyers' },
    { id: 'virtual', n: 'Virtual site visits', m: 2, cost: 1, up: 7, vpu: 0, ask: 'virtual tours for buyers abroad' },
  ],
};
/** A launch name inside a sentence: "A new course" -> "new course", "Placement programme" -> "placement programme", "AI tutor" stays. */
export const launchRef = (n: string) => { const x = String(n || '').replace(/^(a|an) /i, ''); return /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x; };
/** The launch as it is, mid-sentence: "A new course" -> "a new course", "AI tutor" and "(SSO)" keep their capitals. */
export const launchIn = (n: string) => (/^[A-Z](?=[a-z]| )/.test(n) ? n[0].toLowerCase() + n.slice(1) : n);
/** The launch to put after "your": "Your own online store" -> "own online store", so headlines never say "your your own". */
export const launchBare = (n: string) => launchRef(n).replace(/^your /i, '');
export const launchesFor = (arch: any, sector?: any) => (sector && LAUNCHES[sector]) || LAUNCHES[arch] || LAUNCHES.software;

/* ---------- key customers ---------- */
function newAccount(S: any, api: any, n: any) {
  const P = FIRST[api.ctry] || FIRST.in, K = kindOf(api), h = api.hh('acct', n);
  /* a customer who left (or one you already have) is never re-created under the same name */
  const taken = (x: any) => (S.accts || []).some((a: any) => a.n === x) || (S.acctGone || []).includes(x);
  /* 'Kirana' is an Indian word: abroad the same slot is a plain shops network */
  const SX = FIRST[api.ctry] && api.ctry !== 'in' ? K.sfx.map((x: any) => (x === 'Kirana Network' ? 'Shops Network' : x)) : K.sfx;
  let name = `${P[h % P.length]} ${SX[(h >>> 5) % SX.length]}`;
  for (let j = 1; j <= 12 && taken(name); j++) { const g = api.hh('acct', n * 31 + j); name = `${P[g % P.length]} ${SX[(g >>> 7) % SX.length]}`; }
  return { id: 'a' + n, n: name, share: 0.04 + ((h >>> 3) % 5) / 100, sat: 62, since: S.mi || 0, asked: -99, warn: 0, want: null, care: CARES[(h >>> 7) % CARES.length] };
}

/* One key customer as the founder can look at them: what they are worth, how they feel and why, what they care about
   most, what they have asked for, and where their contract stands. Read only. */
export function accountsView(S: any, arch: any, sector: any, mrr: number) {
  const mi = S.mi || 0;
  return (S.accts || []).map((a: any) => {
    const wanted = a.want && launchesFor(arch, sector).find((x: any) => x.id === a.want), with_ = Math.max(0, mi - (a.since ?? mi));
    // the contract comes up on its anniversary, unless a longer term was signed and is still running (accountsStep)
    let due = 12 - (with_ % 12);
    while ((a.until || 0) > mi + due) due += 12;
    return {
      id: a.id, n: a.n, kind: accountWord(arch, sector), sat: a.sat, rev: Math.round(mrr * a.share), share: Math.round(a.share * 100),
      why: a.why || '', want: a.want || '', asks: wanted ? wanted.ask : '', care: a.care || '', months: with_, due, fixed: (a.until || 0) > mi && !!a.px,
      deals: a.deals || 0, last: a.last || '', notices: a.notices || 0,
    };
  });
}

/* what the company delivers, 0-100: the level satisfaction drifts toward */
function delivered(api: any, care: any, held?: number) {
  // an account inside a signed term pays the price it signed at: a later change to the list price is not its price
  const q = Math.max(0.5, Math.min(1.5, api.quality())), sup = Math.max(0, Math.min(1.2, api.supCov())), ops = api.opsHealth(), price = held ?? api.price();
  const w = { quality: care === 'quality' ? 1.6 : 1, support: care === 'support' ? 1.6 : 1, ops: care === 'ops' ? 1.6 : 1, price: care === 'price' ? 1.8 : 1 };
  let v = 50 + (q - 0.8) * 60 * w.quality + (sup - 0.6) * 35 * w.support + (ops - 60) * 0.25 * w.ops - (price - 1) * 40 * w.price;
  if (api.outage()) v -= 15;
  return Math.max(5, Math.min(98, Math.round(v)));
}

/** Monthly: add accounts as the company grows, move satisfaction, and raise a message when one needs you. */
export function accountsStep(S: any, api: any) {
  if (!S.clim || S.phase !== 'hq' || api.mrr() <= 0) return;
  /* a rival copies what worked */
  if (S.rivalCopy && (S.mi || 0) >= S.rivalCopy.at && api.rival()) {
    const n = S.rivalCopy.n; S.rivalCopy = null;
    api.inboxAdd({ from: 'Market news', title: `${api.rival()} launched their own ${launchBare(n).replace(/^own /, '')}`, exp: (S.mi || 0) + 2,
      learn: 'Anything that works gets copied. Founders stay ahead by shipping the next thing and by owning the customer relationship, not by suing or sulking.',
      text: `${api.rival()} copied your ${launchBare(n)} feature for feature and is pitching it to your customers at a lower price.`,
      c: [
        { l: 'Ship the next improvement fast and tell customers first', fx: { morale: -3, hype: 4 }, t: 'Your customers hear about your next step before they hear the rival\'s pitch.' },
        { l: 'Call your key customers personally this week', fx: { morale: -1 }, acctAll: 8, t: 'Every key customer gets a call from you. They notice.' },
        { l: 'Ignore it: customers know who was first', fx: { usersPct: -3 }, t: 'Some customers do not know, and switch.' },
      ] });
  }
  const A = (S.accts = S.accts || []);
  const want = Math.min(5, 1 + Math.floor(Math.log10(Math.max(10, api.mrr() / 50000)) * 1.3));
  /* a new key account takes time to win: at most one every four months */
  if (A.length < want && (S.mi || 0) - (S.acctAddAt ?? -99) >= 4) { const a = newAccount(S, api, (S.acctN = (S.acctN || 0) + 1)); A.push(a); S.acctAddAt = S.mi || 0; api.log(`${a.n} signed on as a key ${W(api)}.`, 'good'); }
  const mi = S.mi || 0;
  for (const a of A) {
    if (!a.care) a.care = CARES[api.hh('care', a.id.length + mi) % CARES.length];
    const target = delivered(api, a.care, a.until > mi && a.px ? a.px : undefined);
    a.sat = Math.max(0, Math.min(100, Math.round(a.sat + (target - a.sat) * 0.25)));
    a.why = target < 45 ? whyLow(api, a.care) : target > 75 ? whyHigh(a.care) : '';
  }
  if ((S.inbox || []).some((m: any) => m.acct && !m.res)) return;
  // one conversation a month at most, the most urgent first
  const unhappy = A.filter((a: any) => a.sat < 40 && mi - a.asked >= 3).sort((x: any, y: any) => x.sat - y.sat)[0];
  if (unhappy) return ask(S, api, unhappy, unhappy.warn ? 'leave' : 'warn');
  const happy = A.filter((a: any) => a.sat > 78 && mi - a.since >= 6 && mi - a.asked >= 8).sort((x: any, y: any) => y.sat - x.sat)[0];
  /* good news from customers, but not the same good news every month */
  if (happy && mi - (S.happyAt ?? -99) >= 5 && (S.happyAt = mi) >= 0) return ask(S, api, happy, (api.hh('acask', mi) % 2) && !S.launch ? 'want' : 'grow');
  /* a contract comes up on its anniversary, unless a longer term was signed and is still running (a.until) */
  const due = A.find((a: any) => mi - a.since > 0 && (mi - a.since) % 12 === 0 && mi - a.asked >= 3 && !(a.until > mi));
  if (due) return ask(S, api, due, 'renew');
}

function whyHigh(care: any) {
  return ({ quality: 'the product is better than anything else they tried', support: 'your team answers within hours', price: 'they get more for their money than anywhere else', ops: 'you deliver on time, every time' } as Record<string, any>)[care] || 'you deliver what you promised';
}
function whyLow(api: any, care: any) {
  const w = [], goods = ['brand', 'food', 'hardware'].includes(api.arch);
  // food delivery feeds a client's staff or guests; nothing sits on a shelf for shoppers to pick up
  const behind = api.sector === 'food' ? 'the meals are not what you promised' : goods ? 'shoppers are not picking it up the way you promised' : 'the product feels behind what they were promised';
  const first = ({ quality: api.quality() < 1.05, support: api.supCov() < 0.85, price: api.price() > 1.05, ops: api.opsHealth() < 65 } as Record<string, any>)[care];
  if (first) w.push(({ quality: behind, support: 'their tickets wait days for a reply', price: 'they think you charge too much for what they get', ops: goods ? 'deliveries to them keep arriving late or short' : 'things keep breaking when they need them' } as Record<string, any>)[care]);
  if (api.quality() < 0.95) w.push(behind);
  if (api.supCov() < 0.7) w.push('their tickets wait days for a reply');
  if (api.opsHealth() < 55) w.push('orders and deliveries keep slipping');
  if (api.price() > 1.15) w.push('they think you charge too much for what they get');
  if (api.outage()) w.push('the last outage hit them at a bad time');
  return w[0] || (care === 'price' ? 'a rival offered them a lower price' : 'nobody from your side has visited in months');
}

function ask(S: any, api: any, a: any, kind: any) {
  const mi = S.mi || 0, rev = api.mrr() * a.share, M = api.money;
  a.asked = mi;
  const who = `${a.n}, a key ${W(api)}`;
  if (kind === 'warn') {
    a.warn = 1;
    return api.inboxAdd({ acct: a.id, from: a.n, title: `${a.n} is unhappy`, learn: 'Visit an unhappy key customer before they ask to leave, and fix the cause they name. A discount buys time, not loyalty.', exp: mi + 2,
      text: `${who} (about ${M(rev)} a month), says ${a.why || whyLow(api, a.care)}. They want to hear what you will do about it.`,
      c: [
        { l: 'Visit them in person with your best people', fx: { morale: -2 }, acct: { id: a.id, sat: 18 }, t: 'A long meeting and a fix list. They agree to give you a quarter.' },
        { l: `Offer three months at 20% off (${M(Math.round(rev * 0.6))})`, fx: { cash: -Math.round(rev * 0.6) }, acct: { id: a.id, sat: 12 }, t: 'The discount buys patience, not love.' },
        { l: 'Reply politely and carry on', acct: { id: a.id, sat: -6 }, t: 'They read it as "nothing will change".' },
      ] });
  }
  if (kind === 'leave') {
    /* a customer you already talked out of leaving reads as a repeat, not a fresh surprise */
    const n = a.notices || 0; a.notices = n + 1;
    const again = n === 0 ? '' : n === 1 ? ' again' : ` for the ${['', '', '', 'third', 'fourth', 'fifth'][n + 1] || `${n + 1}th`} time`;
    return api.inboxAdd({ acct: a.id, from: a.n, title: n ? `${a.n} is threatening to leave${again}` : `${a.n} is leaving`, learn: 'Customers decide to leave months before they give notice. Check how your top accounts feel every month, not at renewal.', exp: mi + 1,
      text: `${who}, gave notice${again}. They were ${M(rev)} a month of your revenue, and ${a.why || whyLow(api, a.care)}.${n ? ' Last time a visit kept them, but nothing they complained about has changed.' : ''}`,
      c: [
        { l: n ? 'Fly in and ask for another chance' : 'Fly in and ask for one last chance', odds: Math.min(0.6, 0.25 + api.quality() * 0.2), win: { acct: { id: a.id, sat: 25 }, t: 'They stay, on probation. Everyone is watching.' }, lose: { acct: { id: a.id, leave: 1 }, t: 'They are polite, and they leave anyway.' } },
        { l: 'Let them go and learn from it', acct: { id: a.id, leave: 1 }, fx: { morale: -3 }, t: 'You write down what went wrong and share it with the team.' },
      ] });
  }
  if (kind === 'renew') {
    /* A renewal is a price, so it always comes to the founder. What it must not be is the same card every year for every
       customer: it remembers what was agreed last time (a.last), a signed term really runs (a.until), and a customer who has
       renewed before and is happy asks for a long agreement, which is a different decision. */
    const good = a.sat >= 60, before = a.deals || 0, last = a.last, R = (x: number) => Math.round(rev * x), id = a.id;
    const yrs = Math.max(1, Math.round((mi - a.since) / 12)), since = `for ${yrs === 1 ? 'a year' : `${yrs} years`}`;
    a.deals = before + 1;
    const then = !before ? '' : ({ up: ' They paid the higher price you asked for last time.', flat: ' The price you held for them has run its term.', cut: ' They stayed last time because you matched a rival’s price.', held: ' Last time they stayed at the old price.' } as Record<string, string>)[last] || '';
    if (good && before) {
      /* after a term at a held price they accept that it must go up once; otherwise they want today's price fixed */
      const rise = last === 'flat';
      return api.inboxAdd({ acct: id, from: a.n, title: `${a.n} wants a three-year agreement`, exp: mi + 2,
        learn: 'A long contract trades price for certainty. It is worth most when the customer is happy and your costs are steady. When costs are rising, a fixed price is a pay cut you agreed to in advance.',
        text: `${who}, has been with you ${since} and is happy (satisfaction ${a.sat}).${then} Their finance head is tired of negotiating every year and proposes three years ${rise ? 'with one rise of 8% now and none after' : 'at today’s price'}, with part of the first year paid up front.`,
        c: [
          { l: rise ? 'Sign the three years, with the one rise' : 'Sign the three years at today’s price', fx: { cash: R(0.75) }, acct: { id, sat: 6, share: rise ? 0.08 : 0, term: 36, how: rise ? 'up' : 'flat' }, t: 'Signed. Nobody on either side has to think about this again for three years.' },
          { l: 'Ask for three years with a rise every year', odds: Math.min(0.75, a.sat / 125), win: { fx: { cash: R(0.75) }, acct: { id, share: 0.12, term: 36, how: 'up' }, t: 'They take a day, then sign. Each rise is small enough to be nobody’s problem.' }, lose: { acct: { id, sat: -6, how: 'held' }, t: 'They sign for one year at the old price instead, and say they will ask again.' } },
          { l: 'Stay on a yearly contract, and ask for 10% now', odds: Math.min(0.8, a.sat / (last === 'up' ? 135 : 110)), win: { fx: { cash: R(1.2) }, acct: { id, share: 0.1, how: 'up' }, t: `Signed for a year at the higher price.${last === 'up' ? ' They point out that it is the second rise running.' : ''}` }, lose: { acct: { id, sat: -8, how: 'held' }, t: 'They refuse, sign for a year at the old price, and take the three-year offer off the table.' } },
        ] });
    }
    return api.inboxAdd({ acct: id, from: a.n, title: `${poss(a.n)} contract is up for renewal`, learn: 'Renewal is when you raise prices, if the customer clearly gets value. Ask high, expect a counter-offer, and trade price against payment terms.', exp: mi + 2,
      text: good ? `${who}, is happy (satisfaction ${a.sat}) and ready to renew. Their procurement team wants a price.` : `${who}, is up for renewal and only lukewarm (satisfaction ${a.sat}).${then} They are also talking to ${api.rival() || 'a rival'}.`,
      c: good ? [
        { l: 'Renew with a 10% increase', odds: Math.min(0.85, a.sat / 110), win: { fx: { cash: R(1.2) }, acct: { id, share: 0.1, how: 'up' }, t: 'Signed for another year, at the higher price.' }, lose: { acct: { id, sat: -4, how: 'held' }, t: 'Their procurement team pushes back with a counter-offer.',
          next: { title: `${poss(a.n)} counter-offer`, learn: 'Good negotiators trade instead of conceding: give on payment terms to hold the price, or on price to get paid sooner.', text: `${a.n} will accept 4%, not 10%, and wants payment terms stretched from 30 to 60 days.`, c: [
            { l: 'Accept 4% and 60-day terms', fx: { cash: R(0.3) }, acct: { id, share: 0.04, sat: 4, how: 'up' }, t: 'Signed. The money arrives a month later than you would like.' },
            { l: 'Hold at 10%, keep 30-day terms', odds: Math.max(0.15, a.sat / 160), win: { fx: { cash: R(1.2) }, acct: { id, share: 0.1, how: 'up' }, t: 'They blink first. Signed at your price.' }, lose: { acct: { id, sat: -18, how: 'held' }, t: 'They sign at the old price and start looking at your rival.' } },
            { l: 'Meet in the middle: 7%, 45 days', fx: { cash: R(0.6) }, acct: { id, share: 0.07, how: 'up' }, t: 'Everyone leaves the call a little unhappy, which is how good deals feel.' },
          ] } } },
        { l: 'Renew at the same price for two years', fx: { cash: R(0.5) }, acct: { id, sat: 6, term: 24, how: 'flat' }, t: 'Two quiet years with a customer who likes you.' },
      ] : [
        { l: 'Match the rival on price', fx: { cash: -R(1.5) }, acct: { id, sat: 8, share: -0.15, how: 'cut' }, t: 'They stay, paying less.' },
        { l: 'Show them the roadmap and hold the price', odds: Math.max(0.2, a.sat / 100), win: { acct: { id, sat: 10, how: 'held' }, t: 'They believe you, for one more year.' }, lose: { acct: { id, leave: 1 }, t: 'They move to the rival.' } },
      ] });
  }
  if (kind === 'want') {
    const L = launchesFor(api.arch, api.sector), x = L[api.hh('want', mi) % L.length];
    a.want = x.id;
    return api.inboxAdd({ acct: a.id, from: a.n, title: `${a.n} is asking for ${launchIn(x.n)}`, learn: "A paying customer's request is a strong signal, not an order. Build it if many other customers need the same thing.", exp: mi + 2,
      text: `${who}, loves working with you and wants ${x.ask}. If you build it, they will roll it out everywhere they operate.`,
      c: [
        { l: `Put ${launchIn(x.n)} on the roadmap`, fx: { morale: -2 }, con: ['your team drops what it planned'], acct: { id: a.id, sat: 6 }, t: `You can start building it from the Company view. ${a.n} will be the first to use it.` },
        { l: 'Not now, stay focused', fx: { morale: 1 }, acct: { id: a.id, sat: -4 }, t: 'They understand, mostly.' },
      ] });
  }
  // grow
  return api.inboxAdd({ acct: a.id, from: a.n, title: `${a.n} wants to do more with you`, learn: 'Selling more to happy customers is the cheapest growth there is. Ask them for introductions and a case study.', exp: mi + 2,
    text: `${who}, is one of your happiest customers (satisfaction ${a.sat}). They want to roll you out to more teams and can introduce you to two companies like them.`,
    c: [
      { l: 'Say yes, and move two people onto them', fx: { usersPct: 4, morale: -2 }, acct: { id: a.id, share: 0.25 }, t: 'More business from a customer who already trusts you, and two warm introductions.' },
      { l: 'Ask for a case study and the introductions', fx: { hype: 4, usersPct: 2 }, t: 'A case study with their logo on it. Sales calls get easier.' },
    ] });
}

/** Apply a key-customer effect from a message choice. */
export function accountApply(S: any, api: any, ac: any) {
  if (!ac) return;
  const A = S.accts || [], a = A.find((x: any) => x.id === ac.id);
  if (!a) return;
  if (ac.sat) a.sat = Math.max(0, Math.min(100, a.sat + ac.sat));
  if (ac.share) { const add = a.share * ac.share; a.share = Math.max(0.01, a.share + add); api.usersPct(add * 100); }
  /* what was agreed at a renewal: how long it runs from today, and what happened to the price (the next renewal says so) */
  if (ac.term) {
    a.until = (S.mi || 0) + ac.term;
    // the price level the term was signed at: what this account goes by until the term ends
    a.px = api.price();
  }
  if (ac.how) a.last = ac.how;
  if (ac.leave) { api.usersPct(-a.share * 100); S.accts = A.filter((x: any) => x !== a); (S.acctGone = S.acctGone || []).push(a.n); api.log(`${a.n} left. They were about ${Math.round(a.share * 100)}% of revenue.`, 'bad'); S.acctLost = (S.acctLost || 0) + 1; }
}

/* ---------- launches ---------- */
export function launchInfo(S: any, api: any) {
  if (!S.clim || S.phase !== 'hq') return null;
  const L = launchesFor(api.arch, api.sector), done = S.launched || [], cur = S.launch, building = [S.launch, S.launchB].filter(Boolean);
  const slots = api.slots ? api.slots() : 1, fast = api.fast ? api.fast() : 1;
  const eng = Math.max(1, api.eng()), burn = Math.max(api.burn(), 50000), A = S.accts || [];
  const list = L.filter((x: any) => (x.again || !done.some((d: any) => d.id === x.id)) && !building.some((b) => b.id === x.id)).map((x: any) => {
    const months = Math.max(1, Math.round(((x.m * 2) / Math.min(6, eng + 1)) * fast)), cost = Math.round((x.cost * burn) / 1000) * 1000;
    const asker = A.find((a: any) => a.want === x.id);
    return { ...x, months, cost, odds: Math.round(launchOdds(S, api, x, !!asker) * 100), asker: asker ? asker.n : '' };
  });
  const left = (b: any) => ({ ...b, left: Math.max(0, b.at - (S.mi || 0)), of: Math.max(1, b.at - (b.start ?? b.at)) });
  return { cur: cur ? left(cur) : null, building: building.map(left), slots, free: Math.max(0, slots - building.length), eng: api.eng(), list, done };
}

function launchOdds(S: any, api: any, x: any, asked: any) {
  const q = api.quality(), season = api.season() || 1;
  // Longer projects need more delivery capacity. A specific customer's request offsets that burden.
  const complexity = Math.max(0, x.m - 2) * 0.045;
  let o = (api.rnd ? api.rnd() : 0) + 0.35 - complexity + (q - 0.9) * 0.8 + Math.min(0.12, api.eng() * 0.02) + (S.hype - 50) / 400 + (season - 1) * 0.3 + (asked ? 0.12 : 0) - (api.supCov() < 0.6 ? 0.08 : 0);
  return Math.max(0.15, Math.min(0.85, o));
}

/** Start building a launch: pay the cost now, results arrive when it ships. */
export function launchStart(S: any, api: any, id: any) {
  if (S.phase !== 'hq') return 'not now';
  const slots = api.slots ? api.slots() : 1, key = !S.launch ? 'launch' : slots > 1 && !S.launchB ? 'launchB' : null;
  if (!key) return 'busy';
  const info = launchInfo(S, api), x = info && info.list.find((y: any) => y.id === id);
  if (!x) return 'bad launch';
  if (S.cash < x.cost) return 'cash';
  api.spend(x.cost, `Building ${x.n}`);
  S[key] = { id: x.id, n: x.n, at: (S.mi || 0) + x.months, start: S.mi || 0, cost: x.cost, asker: x.asker };
  api.log(`Started building ${x.n}. It ships in about ${x.months} month${x.months === 1 ? '' : 's'}.`);
}

/** Monthly: ship the launch when it is ready, and judge it on the company as it is that month. */
export function launchStep(S: any, api: any) { for (const k of ['launch', 'launchB']) launchShip(S, api, k); }
function launchShip(S: any, api: any, key: any) {
  const L = S[key];
  if (!L || (S.mi || 0) < L.at) return;
  const x = launchesFor(api.arch, api.sector).find((y: any) => y.id === L.id);
  S[key] = null;
  if (!x) return;
  const sponsor = (S.accts || []).find((a: any) => a.want === L.id);
  const ready = launchOdds(S, api, x, !!sponsor);
  const win = ready >= 0.5 && api.quality() >= 0.85 && api.supCov() >= 0.4;
  const evidence = [
    'Product quality ' + Math.round(api.quality() * 100) + '%',
    'support coverage ' + Math.round(api.supCov() * 100) + '%',
    api.eng() + ' engineers',
    sponsor ? sponsor.n + ' requested it' : L.asker ? L.asker + ' no longer has an open request' : 'no customer request',
  ].join(' · ') + '.';
  (S.launched = S.launched || []).push({ id: x.id, n: x.n, ok: win ? 1 : 0, mi: S.mi || 0 });
  if (win) {
    api.usersPct(x.up); if (x.vpu) api.vpuPct(x.vpu); S.hype = Math.min(100, S.hype + 6);
    const a = sponsor; if (a) { a.sat = Math.min(100, a.sat + 15); a.want = null; }
    api.inboxAdd({ from: 'Your product team', learn: 'Launches land when the core product is already good and customers asked for them. Ship to the customers who asked first, then tell everyone else.', title: `${x.n} launched, and it landed`, text: `${x.n} is live. ${x.up ? `Customers up about ${x.up}%` : 'Customers like it'}${x.vpu > 0 ? `, and each one is worth about ${x.vpu}% more` : ''}.${a ? ` ${a.n} rolled it out first.` : ''} ${evidence}` });
    api.trail(`Launched ${x.n}: it landed`, 'launch');
    if (api.rival()) S.rivalCopy = { n: x.n, at: (S.mi || 0) + 3 + (api.hh('copy', S.mi || 0) % 3) };
  } else {
    S.morale = Math.max(0, S.morale - 6); S.hype = Math.max(0, S.hype - 3);
    api.inboxAdd({ from: 'Your product team', learn: 'Most new products flop. Founders cut the cost of finding out: talk to customers first, ship a small version, and only then build it properly.', title: `${x.n} launched to silence`, text: `${x.n} shipped, but few customers use it. ${evidence} The money spent is gone; the team is deflated.` });
    api.trail(`Launched ${x.n}: it flopped`, 'launch');
  }
}
