// Moments that only happen in one kind of business.
import type { Story } from './schema.ts';

export const SECTOR_STORIES: Story[] = [
  // software for small businesses
  {
    id: 's_saas_annual', kind: 'money', when: { sector: ['saas'], launched: true, users: [80, 1e9] },
    title: 'Offer annual plans?',
    text: 'Paying for a year up front, at a discount, would bring cash in now and keep {units} longer.',
    learn: 'Annual plans are the cheapest money a software company can raise: no dilution, and customers who commit churn less.',
    choices: [
      { label: 'Two months free for paying a year up front', fx: { revM: 2.5, churn: -0.01 }, after: 'A third of {units} switch. Your bank balance jumps and your churn drops.', hb: { buffer: 0.8, curious: 0.7 } },
      { label: 'Keep monthly only', fx: {}, after: 'Simpler billing, thinner bank account.' },
    ],
  },
  {
    id: 's_saas_ca', kind: 'support', when: { sector: ['saas'], launched: true, users: [300, 1e9] },
    title: 'Accountants want to resell you',
    lines: [['kulkarni', 'Half my clients would use this if I set it up for them. What is in it for me?']],
    text: 'Accountants serve thousands of small businesses and are trusted by all of them.',
    learn: 'In Indian SMB software, the accountant is the channel. Partners who already have trust sell faster than ads.',
    choices: [
      { label: 'Give partners 20% of revenue for a year', fx: { cacPct: -0.25, priceMul: 0.95 }, after: 'Within two months, partners bring a quarter of new {units}.', hb: { curious: 1, market: 0.7 } },
      { label: 'Sell direct only', fx: {}, after: 'You keep the margin and the slower growth.' },
    ],
  },
  // payments
  {
    id: 's_fin_rbi', kind: 'reg', when: { sector: ['fintech'], launched: true, users: [10_000, 1e9] },
    title: 'The central bank tightens rules for payment apps',
    text: 'New rules on data storage and customer checks take effect in 90 days. Two smaller apps have already been told to stop new sign-ups.',
    learn: 'In fintech, compliance is the product. Regulators can switch you off overnight.',
    choices: [
      { label: 'Hire compliance people and pause features', fx: { burnM: -0.8, quality: -3 }, after: 'You pass the audit. A rival does not, and its customers come to you.', hb: { buffer: 0.8 } },
      { label: 'Ship features and comply at the last minute', fx: {}, odds: 0.55, fail: { usersPct: -0.25, hype: -15 }, after: 'You scrape through, barely.', failAfter: 'You are told to stop onboarding for two months. Growth stops dead.', hb: { gamble: 1 } },
    ],
  },
  {
    id: 's_fin_fraud', kind: 'security', when: { sector: ['fintech'], launched: true, users: [5000, 1e9] },
    title: 'A fraud ring is using your app',
    text: 'Dozens of new accounts are moving stolen money through you.',
    learn: 'Fraud grows with you. Risk teams and limits on new accounts cost growth and save the company.',
    choices: [
      { label: 'Freeze suspicious accounts and add limits for new users', fx: { usersPct: -0.03, hype: 2 }, after: 'Sign-ups slow. The police thank you. Your bank partner stops worrying.', hb: { buffer: 0.8, promise: 0.7 } },
      { label: 'Report it and keep growing', fx: {}, odds: 0.5, fail: { cash: -2_000_000, hype: -12 }, after: 'The ring moves on to another app.', failAfter: 'Your bank partner fines you for weak checks.', hb: { gamble: 1 } },
    ],
  },
  // marketplace
  {
    id: 's_mkt_supply', kind: 'support', when: { sector: ['market'], launched: true, users: [500, 1e9] },
    title: 'Your best service pros are going direct',
    text: 'Customers meet a good electrician through you, then call him directly next time.',
    learn: 'Marketplaces leak when they add nothing after the first match. Insurance, guarantees and payments give both sides a reason to stay.',
    choices: [
      { label: 'Add a service guarantee and pay pros faster', fx: { churn: -0.02, burnM: -0.3 }, after: 'Pros prefer getting paid in a day. Customers like the guarantee. Both stay.', hb: { craft: 0.8, care: 0.7 } },
      { label: 'Ban sharing phone numbers', fx: { churn: 0.01 }, after: 'They share them anyway, on paper.' },
    ],
  },
  {
    id: 's_mkt_city', kind: 'money', when: { sector: ['market'], launched: true, users: [3000, 1e9], round: [1, 9] },
    title: 'Open a second city?',
    text: 'Investors love the idea. Your first city is profitable only in three neighbourhoods.',
    learn: 'Expanding before the first city works multiplies your losses. Density first, then geography.',
    choices: [
      { label: 'Open Hyderabad now', fx: { burnM: -2, hype: 10, usersPct: 0.1 }, odds: 0.5, fail: { burnM: -1 }, after: 'It works faster than the first city did.', failAfter: 'It takes twice the money and half the users you planned.', hb: { gamble: 1, capex: 0.8 } },
      { label: 'Fill your first city first', fx: { quality: 3, churn: -0.01 }, after: 'Slower headlines, better unit economics.', hb: { buffer: 0.8 } },
    ],
  },
  // D2C brand
  {
    id: 's_d2c_returns', kind: 'money', when: { sector: ['d2c'], launched: true, users: [300, 1e9] },
    title: 'Cash on delivery returns are eating you',
    text: 'One in four cash-on-delivery orders is refused at the door. You pay shipping both ways.',
    learn: 'In Indian e-commerce, COD returns can wipe out margin. Small prepaid nudges change behaviour.',
    choices: [
      { label: 'Give a small discount for paying online', fx: { revM: 0.2, churn: 0.005 }, after: 'Prepaid orders jump. Refusals at the door halve.', hb: { curious: 0.8 } },
      { label: 'Keep COD free; it brings customers', fx: { revM: -0.3 }, after: 'Customers love it. Your margin does not.' },
    ],
  },
  {
    id: 's_d2c_qcom', kind: 'rival', when: { sector: ['d2c'], launched: true, users: [2000, 1e9] },
    title: 'A quick-commerce app wants to stock you',
    text: 'Ten-minute delivery across six cities. They want a 35% margin and 60 days to pay.',
    learn: 'New channels bring volume and squeeze margin and cash. Check payment terms before celebrating.',
    choices: [
      { label: 'Sign up', fx: { usersPct: 0.2, revM: -0.6, hype: 6 }, after: 'Sales jump. Cash arrives two months later.', hb: { market: 1, gamble: 0.5 } },
      { label: 'Stay on your own site', fx: {}, after: 'Fewer sales, better margin, and you own every customer.', hb: { craft: 0.7 } },
    ],
  },
  // online courses
  {
    id: 's_edu_sales', kind: 'money', when: { sector: ['edtech'], launched: true, users: [300, 1e9] },
    title: 'Hire a phone sales team?',
    text: 'Phone counsellors close three times more parents than the website. Some competitors pushed them too hard and made the news.',
    learn: 'High-pressure sales grows fast and poisons reviews. In education, trust is the product.',
    choices: [
      { label: 'Hire counsellors, with refund-friendly rules', fx: { cacPct: -0.25, burnM: -0.3 }, after: 'More parents sign up. Refund rates stay low because the rules are fair.', hb: { market: 0.8, care: 0.7 } },
      { label: 'Stay self-serve', fx: { quality: 2 }, after: 'Slower growth, five-star reviews.', hb: { craft: 0.8 } },
    ],
  },
  {
    id: 's_edu_exam', kind: 'media', when: { sector: ['edtech'], launched: true, mi: [6, 999] },
    title: 'Your students topped a national exam',
    text: 'Three of your learners are in the top 100.',
    learn: 'Results are the only marketing that compounds in education. Celebrate the students, not yourself.',
    choices: [
      { label: 'Feature the students, with their permission', fx: { hype: 15 }, after: 'Parents share the posts in every school group.', hb: { care: 0.8, promise: 0.8 } },
      { label: 'Run ads with their faces', fx: { hype: 20 }, odds: 0.7, fail: { hype: -10 }, after: 'The ads work.', failAfter: 'One family says they never agreed. It goes viral for the wrong reasons.', hb: { gamble: 0.8, market: 1 } },
    ],
  },
  // online doctor consults
  {
    id: 's_health_doctor', kind: 'reg', when: { sector: ['health'], launched: true, users: [1000, 1e9] },
    title: 'A doctor on your platform prescribed carelessly',
    text: 'A patient complained to the medical council. The doctor saw 80 patients that day.',
    learn: 'In healthcare, growth targets on doctors are dangerous. Quality checks are the business, not overhead.',
    choices: [
      { label: 'Cap consults per doctor and audit prescriptions', fx: { usersPct: -0.05, quality: 5 }, after: 'Fewer consults, fewer complaints. Hospitals start sending you referrals.', hb: { craft: 1, care: 0.8 } },
      { label: 'Remove that doctor and move on', fx: {}, odds: 0.6, fail: { hype: -15, churn: 0.03 }, after: 'It does not happen again.', failAfter: 'It happens again with another doctor, and a TV channel picks it up.', hb: { gamble: 0.7 } },
    ],
  },
  {
    id: 's_health_insurer', kind: 'money', when: { sector: ['health'], launched: true, users: [5000, 1e9] },
    title: 'An insurer wants to bundle you',
    text: 'They would offer your consults free to two million policyholders and pay you per member.',
    learn: 'B2B2C deals bring scale and a powerful customer who can renegotiate every year.',
    choices: [
      { label: 'Sign a one-year deal', fx: { usersPct: 0.3, priceMul: 0.85, hype: 6 }, after: 'Users surge. So does your dependence on one partner.', hb: { gamble: 0.6, market: 0.8 } },
      { label: 'Stay direct to patients', fx: {}, after: 'Slower, and yours.' },
    ],
  },
];
