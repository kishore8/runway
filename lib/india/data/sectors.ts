/*
 * The six businesses you can start, and the chain each one runs on.
 *
 * Revenue is counted per active customer per month (ARPU). Gross margin before the chain is what is left after the
 * product itself; every chain stage then takes its cut (a share of revenue), adds a fixed monthly cost, and may cap
 * how many customers you can serve. Figures are 2025-26 Indian ranges from public filings, founder interviews and
 * industry reports, rounded; each line says where it comes from.
 */
import type { BuildingId } from './buildings.ts';
import type { FilingId } from './filings.ts';

export type SectorId = 'qcom' | 'saas' | 'coffee' | 'upi' | 'edtech' | 'kitchen' | 'defence' | 'space' | 'ai' | 'diag' | 'lend' | 'ev' | 'agri' | 'skin' | 'chip';

export type ChainOption = {
  id: string;
  name: string;
  /** Share of revenue this option costs (commission, delivery fee, contract price above raw cost). */
  cut: number;
  /** Active customers this option can serve. Omitted: more than the game will ever need. */
  capacity?: number;
  /** In-house options take their capacity from buildings of this type instead. */
  building?: BuildingId;
  /** Fixed rupees a month: minimum order commitments, retainers. */
  fixed: number;
  setupWeeks: number;
  /** Multiplier on how many new customers find you (a marketplace or aggregator brings its own traffic). */
  reach?: number;
  needs?: FilingId[];
  note: string;
};

export type ChainStage = { id: string; name: string; what: string; options: ChainOption[] };

export type Sector = {
  id: SectorId;
  name: string;
  pitch: string;
  b2b: boolean;
  unit: [string, string]; // one, many
  arpu: number; // rupees a month per active customer at list price
  margin: number; // gross margin before chain costs
  churn: number; // monthly share of customers who leave, at product 60
  cac: number; // rupees per customer from paid marketing, at product 60 and brand 30
  founderSale: number; // customers a founder closes with 8 hours of selling, early on
  repWeek: number; // customers one sales executive closes a week
  organic: number; // monthly referrals per customer, at product 70
  market: number; // customers you can reach in one city
  launchProduct: number; // product score needed before customers will pay
  supportPer: number; // customers one operations associate can look after
  gst: number; // GST rate on what you sell
  needs: FilingId[]; // filings that must be approved before you can sell
  stages: ChainStage[];
  /** R&D that never stops once the chain is running: training runs, test ranges, launch campaigns. Rupees a month. */
  trainingMonthly?: number;
};

const RAZORPAY: ChainOption = { id: 'razorpay', name: 'A payment gateway', cut: 0.02, fixed: 0, setupWeeks: 1, note: 'Standard payment gateway fee: 2% per transaction.' };

export const SECTORS: Record<SectorId, Sector> = {
  qcom: {
    id: 'qcom', name: 'Quick commerce', pitch: 'Groceries at the door in ten minutes', b2b: false, unit: ['customer', 'customers'],
    arpu: 2000, // about 4 orders a month at ₹450-550 (Blinkit and Zepto average order values, 2024-25)
    margin: 0.22, // category margin on groceries and FMCG, 18-25%
    churn: 0.12, cac: 650, founderSale: 30, repWeek: 0, organic: 0.06, market: 400000, // CAC: quick-commerce apps spend ₹500-900 to win a repeat customer
    launchProduct: 30, supportPer: 1500, gst: 0.05, needs: ['inc', 'gst', 'fssai'],
    stages: [
      { id: 'stock', name: 'Stock', what: 'Who supplies the groceries', options: [
        { id: 'distributor', name: 'Sri Balaji Distributors', cut: 0.02, fixed: 0, setupWeeks: 1, note: 'Local FMCG distributor: 15 days of credit, keeps 2% for itself.' },
        { id: 'brands', name: 'Brand-direct deals', cut: 0, fixed: 1500000, setupWeeks: 4, note: 'Buy straight from the brands: no middleman, but you commit to ₹15 lakh a month.' },
      ] },
      { id: 'store', name: 'Dark stores', what: 'Where orders are packed', options: [
        { id: '3pl', name: 'Shared micro-warehouse', cut: 0.05, capacity: 3000, fixed: 50000, setupWeeks: 2, note: 'Rent racks in a shared warehouse: quick to start, but slow pickers and a cap of about 3,000 customers.' },
        { id: 'own', name: 'Your own dark stores', cut: 0.01, building: 'darkstore', fixed: 0, setupWeeks: 0, note: 'Build dark stores on the campus map. Each serves about 8,000 customers.' },
      ] },
      { id: 'riders', name: 'Delivery', what: 'Who rides the last mile', options: [
        { id: 'gig', name: 'Gig delivery fleet', cut: 0.08, fixed: 0, setupWeeks: 1, note: 'Pay per drop: about ₹40 on a ₹500 order.' },
        { id: 'fleet', name: 'Your own riders', cut: 0.05, fixed: 400000, setupWeeks: 3, note: 'Salaried riders with EV rentals: cheaper per order once you have volume.' },
      ] },
    ],
  },
  saas: {
    id: 'saas', name: 'B2B SaaS', pitch: 'Billing and GST software for small businesses', b2b: true, unit: ['business', 'businesses'],
    arpu: 12000, // Indian SMB software plans run ₹5,000-25,000 a month
    margin: 0.9, // software gross margin before hosting
    churn: 0.03, cac: 120000, founderSale: 0.5, repWeek: 0.4, organic: 0.01, market: 25000, // CAC: Indian SMB SaaS pays back in 12-18 months
    launchProduct: 45, supportPer: 60, gst: 0.18, needs: ['inc', 'gst'],
    stages: [
      { id: 'cloud', name: 'Hosting', what: 'Where the software runs', options: [
        { id: 'aws', name: 'A big cloud provider, Mumbai region', cut: 0.07, fixed: 30000, setupWeeks: 1, note: 'Reliable and scales without limit; the bill grows with you.' },
        { id: 'e2e', name: 'E2E Networks', cut: 0.04, capacity: 1500, fixed: 15000, setupWeeks: 2, note: 'Indian cloud, cheaper, data stays in India; tops out around 1,500 businesses on one setup.' },
      ] },
      { id: 'pay', name: 'Payments', what: 'How customers pay you', options: [RAZORPAY] },
    ],
  },
  coffee: {
    id: 'coffee', name: 'D2C coffee', pitch: 'Specialty coffee from Chikmagalur estates', b2b: false, unit: ['subscriber', 'subscribers'],
    arpu: 750, // one or two 250 g packs a month at ₹450-650 (Blue Tokai, Sleepy Owl price points)
    margin: 0.78,
    churn: 0.09, cac: 900, founderSale: 25, repWeek: 0, organic: 0.05, market: 300000, // CAC: D2C brands report ₹700-1,200 per first order
    launchProduct: 35, supportPer: 2500, gst: 0.05, needs: ['inc', 'gst', 'fssai'],
    stages: [
      { id: 'beans', name: 'Green beans', what: 'Where the coffee is grown', options: [
        { id: 'trader', name: 'Coffee trader, Hassan', cut: 0.24, fixed: 0, setupWeeks: 1, note: 'Buy any quantity; mixed lots.' },
        { id: 'estate', name: 'Ratnagiri Estate, Chikmagalur', cut: 0.17, fixed: 200000, setupWeeks: 4, note: 'Single-estate beans, better margin, minimum ₹2 lakh a month.' },
      ] },
      { id: 'roast', name: 'Roasting', what: 'Who roasts it', options: [
        { id: 'contract', name: 'Contract roaster', cut: 0.12, capacity: 3000, fixed: 0, setupWeeks: 2, note: 'A roaster in Bengaluru roasts to your profile; about 3,000 subscribers a month at most.' },
        { id: 'own', name: 'Your own roastery', cut: 0.04, building: 'roastery', fixed: 0, setupWeeks: 0, note: 'Build a roastery on the campus map: about 12,000 subscribers per level.' },
      ] },
      { id: 'channel', name: 'Where you sell', what: 'How customers buy', options: [
        { id: 'site', name: 'Your own website', cut: 0.12, fixed: 20000, setupWeeks: 1, reach: 1, note: 'Shopify plus courier shipping: you keep the customer and their data.' },
        { id: 'qcom', name: 'Quick commerce listing', cut: 0.3, fixed: 0, setupWeeks: 3, reach: 1.7, note: 'Quick-commerce apps take about 30%, but shoppers find you there.' },
        { id: 'mt', name: 'Modern trade', cut: 0.35, fixed: 100000, setupWeeks: 6, reach: 1.5, note: 'Supermarket shelves: slotting fees and 60 days to get paid.' },
      ] },
    ],
  },
  upi: {
    id: 'upi', name: 'UPI payments', pitch: 'Soundboxes and payments for kirana stores', b2b: true, unit: ['merchant', 'merchants'],
    arpu: 350, // soundbox rental about ₹125 a month plus card fees and small-loan referrals
    margin: 0.75,
    churn: 0.03, cac: 1500, founderSale: 6, repWeek: 12, organic: 0.02, market: 600000,
    launchProduct: 40, supportPer: 4000, gst: 0.18, needs: ['inc', 'gst', 'npci'],
    stages: [
      { id: 'bank', name: 'Sponsor bank', what: 'The bank you run UPI through', options: [
        { id: 'yes', name: 'A startup-friendly private bank', cut: 0.06, fixed: 100000, setupWeeks: 8, note: 'Quick to onboard startups, higher revenue share.' },
        { id: 'axis', name: 'A large private bank', cut: 0.04, fixed: 200000, setupWeeks: 14, note: 'Slower, stricter, cheaper.' },
      ] },
      { id: 'device', name: 'Soundboxes', what: 'Who makes the speaker', options: [
        { id: 'import', name: 'Imported soundbox', cut: 0.14, fixed: 0, setupWeeks: 6, note: 'Cheapest unit, 6-week shipping.' },
        { id: 'local', name: 'Noida contract maker', cut: 0.17, fixed: 0, setupWeeks: 3, note: 'Made in India, faster, a little dearer.' },
      ] },
      { id: 'field', name: 'Field sales', what: 'Who signs up shops', options: [
        { id: 'agency', name: 'Field agency', cut: 0.08, fixed: 50000, setupWeeks: 2, reach: 1.3, note: 'Agents paid per shop signed.' },
      ] },
    ],
  },
  edtech: {
    id: 'edtech', name: 'Edtech', pitch: 'Live NEET and JEE classes in Hindi and Telugu', b2b: false, unit: ['student', 'students'],
    arpu: 1500, // a ₹18,000 yearly course, paid monthly or by EMI
    margin: 0.85,
    churn: 0.09, cac: 6000, founderSale: 6, repWeek: 4, organic: 0.02, market: 300000, // CAC: paid courses cost ₹4,000-10,000 per enrolment
    launchProduct: 40, supportPer: 1200, gst: 0.18, needs: ['inc', 'gst'],
    stages: [
      { id: 'faculty', name: 'Teachers', what: 'Who teaches', options: [
        { id: 'freelance', name: 'Freelance faculty', cut: 0.15, fixed: 100000, setupWeeks: 2, note: 'Good teachers paid per hour.' },
        { id: 'star', name: 'A star teacher from Kota', cut: 0.25, fixed: 300000, setupWeeks: 6, reach: 1.6, note: 'Students follow famous teachers. So do rival offers.' },
      ] },
      { id: 'video', name: 'Streaming', what: 'How classes reach phones', options: [
        { id: 'vdo', name: 'Video platform', cut: 0.04, fixed: 20000, setupWeeks: 1, note: 'Live and recorded classes that work on 4G.' },
      ] },
      { id: 'pay', name: 'Payments', what: 'How families pay', options: [{ ...RAZORPAY, cut: 0.03, note: 'A payment gateway with EMI options: 3% on average.' }] },
    ],
  },
  kitchen: {
    id: 'kitchen', name: 'Cloud kitchen', pitch: 'Home-style biryani, delivered', b2b: false, unit: ['regular', 'regulars'],
    arpu: 1100, // about 3 orders a month at ₹350-400
    margin: 0.68, // food cost about 30-32%
    churn: 0.14, cac: 500, founderSale: 20, repWeek: 0, organic: 0.05, market: 150000, // CAC: aggregator ads and discounts, ₹300-700 per regular
    launchProduct: 30, supportPer: 3000, gst: 0.05, needs: ['inc', 'gst', 'fssai'],
    stages: [
      { id: 'kitchen', name: 'Kitchen', what: 'Where food is cooked', options: [
        { id: 'shared', name: 'Shared kitchen space', cut: 0.08, capacity: 2500, fixed: 60000, setupWeeks: 2, note: 'Rent a station in a shared kitchen; about 2,500 regulars at most.' },
        { id: 'own', name: 'Your own kitchens', cut: 0.02, building: 'kitchen', fixed: 0, setupWeeks: 0, note: 'Build kitchens on the campus map: about 4,000 regulars each.' },
      ] },
      { id: 'supply', name: 'Ingredients', what: 'Where rice, meat and vegetables come from', options: [
        { id: 'mandi', name: 'Local mandi', cut: 0.03, fixed: 0, setupWeeks: 0, note: 'Daily trips; prices move with the season.' },
        { id: 'b2b', name: 'B2B food supplier', cut: 0, fixed: 100000, setupWeeks: 2, note: 'Steady quality and price, minimum ₹1 lakh a month.' },
      ] },
      { id: 'orders', name: 'Orders', what: 'Where customers order', options: [
        { id: 'apps', name: 'Food delivery apps', cut: 0.25, fixed: 0, setupWeeks: 2, reach: 1.8, note: 'Food delivery apps: 22-28% commission, and their customers.' },
        { id: 'ondc', name: 'Own app plus ONDC', cut: 0.08, fixed: 30000, setupWeeks: 3, reach: 0.6, note: 'Lower commission; you bring your own customers.' },
      ] },
    ],
  },
  defence: {
    id: 'defence', name: 'Defence drones', pitch: 'Surveillance drones for the armed forces and police', b2b: true, unit: ['contract', 'contracts'],
    arpu: 2500000, // an active order worth about ₹3 crore a year (iDEX and emergency-procurement orders, 2023-26)
    margin: 0.5,
    churn: 0.015, // orders run for years, with repeat orders
    cac: 9000000, // trials, demos and bid preparation per order won; advertising barely matters
    founderSale: 0.04, repWeek: 0.02, organic: 0.004, market: 400,
    launchProduct: 60, supportPer: 8, gst: 0.18, needs: ['inc', 'gst', 'dgca'],
    trainingMonthly: 800000, // test ranges, trials with the forces and the next prototype
    stages: [
      { id: 'parts', name: 'Components', what: 'Motors, cameras and flight controllers', options: [
        { id: 'imported', name: 'Imported components', cut: 0.18, fixed: 0, setupWeeks: 3, reach: 0.25, note: 'Cheap, but the Army bars drones with Chinese parts since 2024: most tenders are closed to you.' },
        { id: 'indian', name: 'Indian suppliers', cut: 0.27, fixed: 300000, setupWeeks: 8, note: 'Indigenous parts meet the 60% local content rule for defence orders.' },
      ] },
      { id: 'make', name: 'Manufacturing', what: 'Who builds the drones', options: [
        { id: 'ems', name: 'Contract manufacturer, Bengaluru', cut: 0.1, capacity: 6, fixed: 200000, setupWeeks: 6, note: 'Builds to your design; enough for about 6 active orders.' },
        { id: 'own', name: 'Your own drone factory', cut: 0.03, building: 'factory', fixed: 0, setupWeeks: 0, note: 'Build a factory on the campus map: about 20 orders per level.' },
      ] },
      { id: 'trials', name: 'Trials', what: 'Proving it works for the forces', options: [
        { id: 'army', name: 'Army field trials', cut: 0.02, fixed: 500000, setupWeeks: 16, note: 'Months of trials in the field, from Ladakh to Rajasthan. No orders without them.' },
      ] },
    ],
  },
  space: {
    id: 'space', name: 'Space tech', pitch: 'Earth-observation satellites for farms, insurers and governments', b2b: true, unit: ['data client', 'data clients'],
    arpu: 800000, // satellite imagery and analytics subscriptions: ₹50 lakh to ₹2 crore a year
    margin: 0.85,
    churn: 0.02, cac: 1500000, founderSale: 0.08, repWeek: 0.06, organic: 0.01, market: 2500,
    launchProduct: 55, supportPer: 30, gst: 0.18, needs: ['inc', 'gst', 'inspace'],
    trainingMonthly: 1200000, // ground-station passes, payload tests and the next satellite's design
    stages: [
      { id: 'sats', name: 'Satellites', what: 'What takes the pictures', options: [
        { id: 'own', name: 'Your satellites', cut: 0, building: 'satellite', fixed: 0, setupWeeks: 0, note: 'Build and launch satellites from the campus: each one serves about 120 data clients.' },
      ] },
      { id: 'launch', name: 'Launch', what: 'Who puts them in orbit', options: [
        { id: 'nsil', name: 'ISRO PSLV rideshare (NSIL)', cut: 0.04, fixed: 0, setupWeeks: 30, note: 'An Indian launch: cheaper, and the wait is long.' },
        { id: 'spacex', name: 'SpaceX Transporter rideshare', cut: 0.06, fixed: 0, setupWeeks: 16, note: 'Flies sooner, costs more, needs export paperwork.' },
      ] },
      { id: 'ground', name: 'Ground stations', what: 'Where the data comes down', options: [
        { id: 'leased', name: 'Leased ground station time', cut: 0.05, fixed: 400000, setupWeeks: 4, note: 'Pay per pass over Indian and partner stations.' },
      ] },
    ],
  },
  ai: {
    id: 'ai', name: 'AI lab', pitch: 'AI models that speak 22 Indian languages, for government and business', b2b: true, unit: ['enterprise client', 'enterprise clients'],
    arpu: 600000, // enterprise and government API contracts: ₹30 lakh to ₹1.5 crore a year
    margin: 0.75,
    churn: 0.03, cac: 900000, founderSale: 0.12, repWeek: 0.1, organic: 0.015, market: 4000,
    launchProduct: 60, supportPer: 25, gst: 0.18, needs: ['inc', 'gst', 'dpdp'],
    trainingMonthly: 2500000, // new training runs and evaluation every month to stay ahead of open models
    stages: [
      { id: 'gpu', name: 'Compute', what: 'Where the models train and run', options: [
        { id: 'indiaai', name: 'IndiaAI Mission GPUs', cut: 0.12, capacity: 60, fixed: 500000, setupWeeks: 10, needs: ['dpiit'], note: 'Government-subsidised GPUs from empanelled Indian providers, at well under market rates. Limited allocation.' },
        { id: 'cloud', name: 'Cloud GPUs', cut: 0.32, fixed: 200000, setupWeeks: 1, note: 'Rent H100s by the hour. No limits, a very large bill.' },
        { id: 'own', name: 'Your own GPU cluster', cut: 0.06, building: 'gpu', fixed: 0, setupWeeks: 0, note: 'Build a cluster on the campus map: about 80 clients per level. Power and cooling are on you.' },
      ] },
      { id: 'data', name: 'Training data', what: 'What the models learn from', options: [
        { id: 'licensed', name: 'Licensed Indian-language data', cut: 0.03, fixed: 1000000, setupWeeks: 6, note: 'News archives, books and speech in 22 languages, licensed properly.' },
        { id: 'bhashini', name: 'Bhashini open datasets', cut: 0, fixed: 0, setupWeeks: 2, reach: 0.8, note: 'Free government datasets: a good start, thinner in some languages.' },
      ] },
    ],
  },
  diag: {
    id: 'diag', name: 'Home diagnostics', pitch: 'Blood tests collected at home, reports on WhatsApp by evening', b2b: false, unit: ['patient', 'patients'],
    arpu: 1100, // a ₹1,500-2,500 package every two months or so (Healthians, Redcliffe price points)
    margin: 0.62, churn: 0.2, cac: 550, founderSale: 20, repWeek: 0, organic: 0.06, market: 500000,
    launchProduct: 30, supportPer: 2000, gst: 0, needs: ['inc'], // health services are GST-exempt
    stages: [
      { id: 'collect', name: 'Sample collection', what: 'Who visits patients', options: [
        { id: 'freelance', name: 'Freelance phlebotomists', cut: 0.1, capacity: 4000, fixed: 0, setupWeeks: 1, note: 'Paid per visit. Quick to start; no-shows hurt trust.' },
        { id: 'staff', name: 'Your own phlebotomist team', cut: 0.05, fixed: 400000, setupWeeks: 4, note: 'Salaried and trained by you: reliable, a fixed cost every month.' },
      ] },
      { id: 'lab', name: 'Lab', what: 'Who runs the tests', options: [
        { id: 'partner', name: 'Partner lab, B2B rates', cut: 0.3, capacity: 6000, fixed: 0, setupWeeks: 2, note: 'A NABL lab tests your samples at wholesale rates. You depend on their turnaround.' },
        { id: 'own', name: 'Your own lab', cut: 0.08, building: 'lab', fixed: 0, setupWeeks: 0, needs: ['nabl'], note: 'Build a lab on the map and get it accredited: about 15,000 patients per level.' },
      ] },
    ],
  },
  lend: {
    id: 'lend', name: 'Digital lending', pitch: 'Small business loans approved from GST and UPI data', b2b: false, unit: ['borrower', 'borrowers'],
    arpu: 2200, // interest on a ₹1-1.5 lakh working-capital loan at about 22% a year
    margin: 0.45, // after the cost of the money you lend, before defaults and partners
    churn: 0.1, // loans are repaid; some borrow again
    cac: 1800, founderSale: 6, repWeek: 5, organic: 0.03, market: 300000,
    launchProduct: 40, supportPer: 1500, gst: 0, needs: ['inc', 'gst', 'dpdp'],
    stages: [
      { id: 'capital', name: 'Money to lend', what: 'Whose balance sheet the loans sit on', options: [
        { id: 'colend', name: 'Co-lending with a partner NBFC', cut: 0.25, capacity: 5000, fixed: 0, setupWeeks: 6, note: 'You are the lending service provider under RBI rules; the NBFC lends and keeps most of the interest.' },
        { id: 'own', name: 'Your own NBFC book', cut: 0.08, fixed: 300000, setupWeeks: 4, needs: ['nbfc'], note: 'Lend from your own licence: you keep the interest and carry the defaults. Needs ₹10 crore of your own funds.' },
      ] },
      { id: 'credit', name: 'Credit checks', what: 'How you decide who to lend to', options: [
        { id: 'bureau', name: 'CIBIL and account aggregator', cut: 0.03, fixed: 50000, setupWeeks: 2, note: 'Bureau scores plus bank data shared with consent.' },
        { id: 'model', name: 'Your own GST and UPI model', cut: 0.01, fixed: 400000, setupWeeks: 8, note: 'Underwrite from cash flows: fewer defaults if your data team is good.' },
      ] },
      { id: 'collect', name: 'Collections', what: 'Who follows up on missed payments', options: [
        { id: 'agency', name: 'Collection agency', cut: 0.05, fixed: 0, setupWeeks: 1, note: 'Paid on recovery. Aggressive agencies bring RBI complaints.' },
        { id: 'inhouse', name: 'In-house team with UPI autopay', cut: 0.02, fixed: 250000, setupWeeks: 4, note: 'eNACH and UPI autopay mandates, with your own calling team.' },
      ] },
    ],
  },
  ev: {
    id: 'ev', name: 'EV charging', pitch: 'Fast charging hubs for delivery and cab fleets', b2b: true, unit: ['fleet vehicle', 'fleet vehicles'],
    arpu: 9000, // about ₹300 a day of charging per commercial EV
    margin: 0.75, churn: 0.04, cac: 3500, founderSale: 15, repWeek: 20, organic: 0.02, market: 60000,
    launchProduct: 25, supportPer: 600, gst: 0.18, needs: ['inc', 'gst', 'discom'],
    stages: [
      { id: 'site', name: 'Sites', what: 'Where the chargers stand', options: [
        { id: 'pump', name: 'Petrol pump forecourts', cut: 0.08, capacity: 300, fixed: 100000, setupWeeks: 6, note: 'Share revenue with fuel stations: good locations, cramped and capped.' },
        { id: 'hub', name: 'Your own charging hubs', cut: 0.02, building: 'charger', fixed: 0, setupWeeks: 0, note: 'Lease land and build hubs on the map: about 150 vehicles each.' },
      ] },
      { id: 'power', name: 'Electricity', what: 'Where the power comes from', options: [
        { id: 'grid', name: 'Grid, EV tariff', cut: 0.42, fixed: 0, setupWeeks: 1, note: 'BESCOM\'s EV tariff: cheap at night, dear at peak hours.' },
        { id: 'solar', name: 'Open-access solar contract', cut: 0.3, fixed: 300000, setupWeeks: 12, note: 'Buy solar power from a park: lower cost per unit, a monthly minimum.' },
      ] },
    ],
  },
  agri: {
    id: 'agri', name: 'Agritech', pitch: 'Fresh vegetables from farmer groups straight to restaurants and kiranas', b2b: true, unit: ['buyer', 'buyers'],
    arpu: 55000, // a restaurant or kirana buying ₹1,500-2,000 of produce a day
    margin: 0.2, churn: 0.06, cac: 6000, founderSale: 4, repWeek: 3, organic: 0.02, market: 60000,
    launchProduct: 25, supportPer: 120, gst: 0, needs: ['inc', 'fssai'], // fresh vegetables carry no GST
    stages: [
      { id: 'source', name: 'Sourcing', what: 'Where the produce comes from', options: [
        { id: 'mandi', name: 'Mandi commission agents', cut: 0.08, fixed: 0, setupWeeks: 1, needs: ['apmc'], note: 'Buy at the regulated market through agents: any quantity, mixed quality.' },
        { id: 'fpo', name: 'Farmer producer organisations', cut: 0.04, fixed: 200000, setupWeeks: 6, note: 'Contracts with FPOs in Kolar and Chikkaballapur: better quality, you guarantee offtake.' },
      ] },
      { id: 'cold', name: 'Cold chain', what: 'How it stays fresh', options: [
        { id: '3pl', name: 'Shared cold storage', cut: 0.06, capacity: 300, fixed: 50000, setupWeeks: 2, note: 'Rent space in a cold store: easy start, about 300 buyers at most.' },
        { id: 'own', name: 'Your own packhouse', cut: 0.02, building: 'packhouse', fixed: 0, setupWeeks: 0, note: 'Build a packhouse on the map: grading and chilling in your control.' },
      ] },
      { id: 'deliver', name: 'Delivery', what: 'How it reaches buyers by 7 am', options: [
        { id: 'tempo', name: 'Hired tempos', cut: 0.05, fixed: 0, setupWeeks: 1, note: 'Pay per trip. Drivers sometimes do not show up.' },
        { id: 'ev', name: 'Leased electric trucks', cut: 0.03, fixed: 250000, setupWeeks: 4, note: 'Cheaper per trip, a fixed lease each month.' },
      ] },
    ],
  },
  skin: {
    id: 'skin', name: 'D2C skincare', pitch: 'Sunscreens and serums made for Indian skin and Indian summers', b2b: false, unit: ['customer', 'customers'],
    arpu: 600, // a ₹500-900 product every month or so (Minimalist, Dot & Key price points)
    margin: 0.72, churn: 0.14, cac: 1000, founderSale: 20, repWeek: 0, organic: 0.03, market: 500000,
    launchProduct: 35, supportPer: 3000, gst: 0.18, needs: ['inc', 'gst', 'cosmetics'],
    stages: [
      { id: 'make', name: 'Manufacturing', what: 'Who makes it', options: [
        { id: 'contract', name: 'Contract manufacturer', cut: 0.18, capacity: 15000, fixed: 0, setupWeeks: 4, note: 'A licensed third-party plant: minimum batches, your formula.' },
        { id: 'own', name: 'Your own plant', cut: 0.08, building: 'plant', fixed: 0, setupWeeks: 0, note: 'Build a formulation plant on the map: lower cost per unit, full control of quality.' },
      ] },
      { id: 'channel', name: 'Where you sell', what: 'How customers buy', options: [
        { id: 'site', name: 'Your own website', cut: 0.12, fixed: 30000, setupWeeks: 1, reach: 1, note: 'You keep the customer and their data.' },
        { id: 'nykaa', name: 'Beauty and general marketplaces', cut: 0.3, fixed: 0, setupWeeks: 3, reach: 1.8, note: 'Marketplaces take about 30%, and bring most of the shoppers.' },
      ] },
    ],
  },
  chip: {
    id: 'chip', name: 'Chip design', pitch: 'Power-management chips for Indian EVs and phones, designed in Bengaluru', b2b: true, unit: ['design win', 'design wins'],
    arpu: 2500000, // a customer buying about ₹3 crore of chips a year
    margin: 0.55, churn: 0.01, cac: 2500000, founderSale: 0.05, repWeek: 0.04, organic: 0.01, market: 1500,
    launchProduct: 70, supportPer: 20, gst: 0.18, needs: ['inc', 'gst'],
    trainingMonthly: 1500000, // the next chip's design and verification never stops
    stages: [
      { id: 'eda', name: 'Design tools', what: 'The software chips are designed in', options: [
        { id: 'licence', name: 'Full EDA licences', cut: 0, fixed: 2500000, setupWeeks: 2, note: 'Cadence and Synopsys seats: about ₹3 crore a year.' },
        { id: 'chipin', name: 'Government ChipIN centre', cut: 0, fixed: 200000, setupWeeks: 6, needs: ['dpiit'], note: 'Shared EDA access for startups under the India Semiconductor Mission. Queues at busy times.' },
      ] },
      { id: 'fab', name: 'Foundry', what: 'Who makes the wafers', options: [
        { id: 'mpw', name: 'TSMC through an aggregator', cut: 0.3, capacity: 40, fixed: 0, setupWeeks: 20, note: 'Shared wafer runs, then volume orders: world-class, months of lead time.' },
        { id: 'scl', name: 'SCL Mohali', cut: 0.22, capacity: 12, fixed: 0, setupWeeks: 16, note: 'India\'s government fab: older nodes, priority for strategic customers.' },
      ] },
      { id: 'osat', name: 'Packaging and test', what: 'Who packages and tests the chips', options: [
        { id: 'india', name: 'Indian OSAT', cut: 0.06, fixed: 100000, setupWeeks: 8, note: 'A new assembly and test plant in Gujarat or Assam: closer, still ramping up.' },
        { id: 'abroad', name: 'OSAT in Malaysia', cut: 0.08, fixed: 0, setupWeeks: 3, note: 'Proven lines, longer shipping and customs.' },
      ] },
    ],
  },
};

export const SECTOR_IDS = Object.keys(SECTORS) as SectorId[];
export const optionOf = (sec: Sector, stage: string, option: string) => sec.stages.find((x) => x.id === stage)?.options.find((o) => o.id === option);
