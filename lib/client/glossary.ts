/*
 * Plain-language glossary for first-time founders (and people who were just laid off and are
 * starting up for the first time). Each term: m = words in the game text that link to it,
 * t = title, d = what it means, x = a small example in rupees.
 * Words in the running game are linked automatically (see linkify in game-ui.ts).
 */
export type Term = { k: string; m: string[]; t: string; d: string; x?: string };

export const GLOSS: Term[] = [
  { k: 'revenue', m: ['revenue', 'revenues', 'sales'], t: 'Revenue', d: 'All the money customers pay you. It is not profit: rent, salaries and ads still have to come out of it.', x: 'You sell 100 plans at ₹500 each: revenue is ₹50,000.' },
  { k: 'mrr', m: ['MRR'], t: 'MRR: Monthly Recurring Revenue', d: 'The money you can expect every month from customers who pay regularly (subscriptions, repeat orders). Investors like it because it is predictable.', x: '300 customers paying ₹1,000 a month = ₹3 lakh MRR.' },
  { k: 'arr', m: ['ARR'], t: 'ARR: Annual Recurring Revenue', d: 'MRR × 12. The yearly pace of your income. Investors value startups mostly as a multiple of ARR.', x: '₹3 lakh MRR = ₹36 lakh ARR. The ₹1 crore ARR milestone means ₹8.3 lakh a month.' },
  { k: 'churn', m: ['churn', 'churned'], t: 'Churn', d: 'The share of customers who leave each month. High churn is a leaky bucket: you spend to fill it, then it empties.', x: '100 customers, 5 leave this month: 5% monthly churn. At 5%, you lose about half your customers in a year.' },
  { k: 'burn', m: ['burn', 'burn rate', 'monthly burn'], t: 'Burn rate', d: 'How much cash you lose each month: costs minus revenue. If you earn more than you spend, you are not burning.', x: 'Costs ₹6 lakh, revenue ₹2 lakh: burn is ₹4 lakh a month.' },
  { k: 'runway', m: ['runway'], t: 'Runway', d: 'How many months you can survive before cash hits zero at the current burn. Fundraising takes 3–6 months, so start while you still have 6+ months. When you earn more than you spend, the game shows Profitable, or Thin if your cash is less than one month of costs: one bad month (a big customer pays late, a tax bill) could then leave you unable to pay salaries.', x: '₹24 lakh in the bank ÷ ₹4 lakh burn = 6 months of runway.' },
  { k: 'cac', m: ['CAC'], t: 'CAC: Customer Acquisition Cost', d: 'What you spend, on average, to win one new customer (ads, sales time, discounts).', x: 'You spend ₹1 lakh on ads and get 200 customers: CAC is ₹500.' },
  { k: 'ltv', m: ['LTV', 'lifetime value'], t: 'LTV: Lifetime Value', d: 'The total profit a customer brings before they leave. A healthy business earns several times its CAC back.', x: 'A customer pays ₹300 a month for 10 months: LTV ₹3,000. If CAC is ₹500, you have a 6× return.' },
  { k: 'unit', m: ['unit economics'], t: 'Unit economics', d: 'Whether you make or lose money on one customer or one order, before overheads. If every sale loses money, growing faster just loses money faster.', x: 'An order brings ₹300 and costs ₹340 to deliver and acquire: you lose ₹40 on every order.' },
  { k: 'margin', m: ['gross margin', 'contribution margin', 'margin', 'margins'], t: 'Margin', d: 'What is left from each unit of sales after the direct cost of delivering it, shown as a percentage. Higher is healthier.', x: 'You sell for ₹100 and it costs ₹70 to make and ship: margin is 30%.' },
  { k: 'ebitda', m: ['EBITDA'], t: 'EBITDA', d: 'A measure of operating profit: revenue minus running costs, before interest, tax and accounting charges like depreciation.', x: 'Revenue ₹10L, salaries and rent ₹7L: EBITDA is ₹3L.' },
  { k: 'cash', m: [], t: 'Cash', d: 'Money in your bank right now. Companies fail when cash runs out, not when profit is low. A company can be "profitable" on paper and still miss payroll.', x: 'You billed a client ₹10 lakh, but they pay in 90 days. Revenue is booked; cash is not in the bank.' },
  { k: 'netprofit', m: ['net profit'], t: 'Net profit', d: 'What is left after every cost and tax. Negative means a loss for that month.', x: '' },
  { k: 'defaultalive', m: ['default alive'], t: 'Default alive', d: 'Your company earns more than it spends, so at today\'s numbers it never runs out of cash. Runway is no longer a countdown. The opposite is "default dead": without new money, the cash runs out.', x: '' },
  { k: 'cashflow', m: ['cash flow'], t: 'Cash flow', d: 'How much your bank balance went up or down last month. It can be negative while you are profitable: buying buildings or land, repaying loans and paying tax all use cash, but profit spreads or skips them. Companies run out of cash, not profit.', x: '' },
  { k: 'valuation', m: ['valuation', 'post-money', 'pre-money'], t: 'Valuation', d: 'What investors agree your company is worth. Pre-money is before their cash goes in, post-money is after. It decides how much of the company they get.', x: 'An investor puts in ₹1 crore at a ₹4 crore post-money valuation: they get 25%.' },
  { k: 'equity', m: ['equity', 'stake'], t: 'Equity', d: 'Ownership of the company, shown as a percentage of shares. Your equity is your share of the pie.', x: 'You own 70% of a company that sells for ₹10 crore: your share is ₹7 crore (before tax).' },
  { k: 'dilution', m: ['dilution', 'diluted', 'dilute'], t: 'Dilution', d: 'Your percentage shrinks when new shares are issued to investors or employees. The pie grows, but your slice is thinner.', x: 'You own 80%. A new round issues 20% to investors: you now own 64%.' },
  { k: 'captable', m: ['cap table'], t: 'Cap table', d: 'The list of who owns how much of the company: founders, investors and the employee pool.', x: '' },
  { k: 'termsheet', m: ['term sheet', 'term sheets'], t: 'Term sheet', d: 'A short, mostly non-binding offer from an investor: price, amount and key rights. Signing it starts due diligence. Deals can still fall apart after it.', x: '' },
  { k: 'seed', m: ['seed', 'pre-seed', 'seed round'], t: 'Seed / pre-seed round', d: 'The first outside money, usually from angels or small funds, used to find customers and build the first real team.', x: 'Typical range in India: ₹50 lakh to ₹5 crore.' },
  { k: 'series', m: ['Series A', 'Series B', 'Series C', 'Series D'], t: 'Series A, B, C…', d: 'Later funding rounds. Each one comes with larger cheques, higher valuations and higher expectations: Series A is for a product that works, B is for scaling it.', x: '' },
  { k: 'esop', m: ['ESOP', 'ESOPs', 'employee pool'], t: 'ESOP: Employee Stock Option Plan', d: 'A pool of shares set aside so employees can earn ownership. It lets you hire good people when you cannot match big-company salaries.', x: '' },
  { k: 'vesting', m: ['vesting', 'vest', 'vests', 'cliff'], t: 'Vesting and cliff', d: 'Shares are earned over time, not given on day one. Standard is 4 years, with a 1-year cliff: nothing for the first year, then monthly. It protects the company if someone leaves early.', x: '' },
  { k: 'liqpref', m: ['liquidation preference'], t: 'Liquidation preference', d: 'In a sale, some investors get their money back first before everyone else shares what is left. A 1× preference means they get 1× their investment first.', x: 'Investor put in ₹5 crore. Company sells for ₹6 crore. Investor takes ₹5 crore first; the rest is shared.' },
  { k: 'convertible', m: ['convertible note', 'convertible debenture', 'CCD', 'SAFE'], t: 'Convertible note / debenture / SAFE', d: 'Money that is not priced as shares today. It turns into shares at the next funding round, usually at a discount.', x: '' },
  { k: 'bridge', m: ['bridge round', 'bridge'], t: 'Bridge round', d: 'A smaller top-up from existing investors to carry you until the next full round. It buys time, and shows what your investors really think.', x: '' },
  { k: 'downround', m: ['down round'], t: 'Down round', d: 'Raising money at a lower valuation than the previous round. It is painful: it dilutes you more and can trigger anti-dilution clauses.', x: '' },
  { k: 'dd', m: ['due diligence'], t: 'Due diligence', d: 'The investor\'s checking period after a term sheet: lawyers and accountants go through your books, contracts, taxes and cap table. Clean paperwork keeps the price.', x: '' },
  { k: 'pivot', m: ['pivot'], t: 'Pivot', d: 'Changing what you build or who you sell to because the current plan is not working. Many famous companies started as something else.', x: '' },
  { k: 'mvp', m: ['MVP'], t: 'MVP: Minimum Viable Product', d: 'The smallest version of your product that real customers will use and pay for. Build it fast and learn from it.', x: '' },
  { k: 'pmf', m: ['product-market fit', 'PMF'], t: 'Product-market fit', d: 'When customers want your product so much that they keep coming back and tell others. Without it, spending on growth is wasted.', x: '' },
  { k: 'traction', m: ['traction'], t: 'Traction', d: 'Proof that people want what you make: users, revenue or growth rate. Investors fund traction more than ideas.', x: '' },
  { k: 'b2b', m: ['B2B', 'B2C', 'D2C'], t: 'B2B, B2C and D2C', d: 'B2B sells to businesses, B2C sells to consumers, D2C is a brand selling directly to customers. B2B deals are slower, larger and stickier.', x: '' },
  { k: 'saas', m: ['SaaS'], t: 'SaaS: Software as a Service', d: 'Software customers rent by the month instead of buying once. Predictable revenue, but you must keep customers happy so they do not cancel.', x: '' },
  { k: 'gmv', m: ['GMV'], t: 'GMV: Gross Merchandise Value', d: 'The total value of goods sold through your platform. It is not your revenue: you earn only your cut.', x: 'GMV ₹1 crore at a 15% commission: revenue is ₹15 lakh.' },
  { k: 'arpu', m: ['ARPU'], t: 'ARPU: Average Revenue Per User', d: 'Revenue divided by users. Tells you how valuable your average customer is.', x: '' },
  { k: 'nps', m: ['NPS'], t: 'NPS: Net Promoter Score', d: 'A survey score of how likely customers are to recommend you. Positive means more fans than critics.', x: '' },
  { k: 'dau', m: ['DAU', 'MAU'], t: 'DAU / MAU', d: 'Daily and monthly active users: how many people actually use your product, not just sign up.', x: '' },
  { k: 'cagr', m: ['CAGR'], t: 'CAGR: compound annual growth rate', d: 'The steady yearly growth rate that would take you from where you started to where you are.', x: '' },
  { k: 'workingcap', m: ['working capital', 'receivables'], t: 'Working capital and receivables', d: 'Money tied up in running the business. Receivables are bills customers owe you. Big clients paying in 60–90 days can starve a growing company of cash.', x: '' },
  { k: 'factoring', m: ['factoring', 'overdraft'], t: 'Factoring and overdraft', d: 'Short-term ways to get cash fast: factoring sells your unpaid invoices at a discount; an overdraft lets you borrow against your bank account at interest.', x: '' },
  { k: 'tds', m: ['TDS'], t: 'TDS: Tax Deducted at Source', d: 'When a company pays you, it can keep a small % and deposit it with the government on your behalf. You adjust it against your tax when you file returns.', x: 'A client owes ₹1 lakh, deducts 10% TDS and pays you ₹90,000. The ₹10,000 is credited to your tax account.' },
  { k: 'gst', m: ['GST', 'GSTIN', 'input tax credit', 'ITC'], t: 'GST: Goods and Services Tax', d: 'The tax added to most sales. You collect it from customers, pay the government what you collected, and subtract GST you already paid on your own purchases (input credit).', x: 'Collected ₹18,000, paid ₹12,000 on purchases: send ₹6,000 to the government.' },
  { k: 'pf', m: ['PF', 'EPF', 'EPFO', 'ESIC', 'ESI'], t: 'PF and ESIC', d: 'Provident fund and employee insurance. Once you have a minimum number of staff, you must deduct from salaries and add your share, then deposit monthly.', x: '' },
  { k: 'mca', m: ['MCA', 'ROC', 'Registrar of Companies'], t: 'MCA and ROC', d: 'The Ministry of Corporate Affairs and its Registrar of Companies. They register companies and expect yearly filings.', x: '' },
  { k: 'dpiit', m: ['DPIIT', 'Startup India'], t: 'DPIIT / Startup India recognition', d: 'Government recognition for startups. It unlocks tax benefits, easier public tenders and some simpler rules.', x: '' },
  { k: 'pvt', m: ['Pvt Ltd', 'private limited', 'LLP'], t: 'Pvt Ltd vs LLP', d: 'A Pvt Ltd company can issue shares to investors, so most startups use it. An LLP is simpler and cheaper, but harder to raise investor money into.', x: '' },
  { k: 'dsc', m: ['DSC', 'SPICe+'], t: 'DSC and SPICe+', d: 'A Digital Signature Certificate is your online signature for government forms. SPICe+ is the single form used to register a company.', x: '' },
  { k: 'ipo', m: ['IPO', 'listing', 'listed'], t: 'IPO: Initial Public Offering', d: 'Selling shares of your company to the public on the stock exchange for the first time. It raises money and lets early investors sell, but brings strict reporting rules.', x: '' },
  { k: 'drhp', m: ['DRHP', 'SEBI'], t: 'DRHP and SEBI', d: 'SEBI is the stock market regulator. Before an IPO you file a Draft Red Herring Prospectus (DRHP) describing the business and its risks, and SEBI must clear it.', x: '' },
  { k: 'mcap', m: ['market cap', 'market capitalisation'], t: 'Market cap', d: 'Share price × number of shares. What the public stock market says your company is worth right now.', x: '' },
  { k: 'acqui', m: ['acqui-hire', 'acquihire', 'acquisition'], t: 'Acquisition and acqui-hire', d: 'Another company buys yours. An acqui-hire is mostly buying the team, often with little paid for the product.', x: '' },
  { k: 'loi', m: ['LOI', 'MoU'], t: 'LOI and MoU', d: 'Letter of Intent and Memorandum of Understanding: written statements of what two sides plan to do. Usually not binding, so do not spend money on a promise.', x: '' },
  { k: 'notice', m: ['notice period'], t: 'Notice period', d: 'The time an employee must work after resigning, often 30–90 days in India. Hiring means waiting for it, or paying to buy it out.', x: '' },
  { k: 'kyc', m: ['KYC'], t: 'KYC', d: 'Know Your Customer: identity checks that banks and payment companies must run. They can freeze funds until verified.', x: '' },
  { k: 'certin', m: ['CERT-In'], t: 'CERT-In', d: 'India\'s national cyber-security agency. Serious data incidents must be reported to it within 6 hours.', x: '' },
  { k: 'posh', m: ['POSH'], t: 'POSH Act', d: 'The law against sexual harassment at work. Companies with 10+ employees must have an Internal Committee to handle complaints.', x: '' },
  { k: 'upi', m: ['UPI', 'payment gateway'], t: 'UPI and payment gateways', d: 'UPI is India\'s instant bank-to-bank payment system. A payment gateway collects customer payments for you and settles the money to your account after a delay.', x: '' },
  { k: 'hype', m: [], t: 'Hype', d: 'How much people are talking about you. High hype makes customers, hires and investors easier to win. It fades if you stay quiet or have a bad week.', x: '' },
  { k: 'morale', m: [], t: 'Morale', d: 'How motivated your team is. Low morale means mistakes and resignations. It drops with late salaries, layoffs and mixed signals.', x: '' },
  { k: 'mom', m: [], t: 'MoM growth', d: 'Month-on-month growth: how much bigger you are than last month. 10% a month doubles you in about 7 months.', x: '' },
  { k: 'users', m: [], t: 'Users / customers', d: 'People actively using or buying your product. More users is good only if they stay and pay.', x: '' },
];

const byLen = [...GLOSS.flatMap((g) => g.m.map((m) => ({ m, g })))].sort((a, b) => b.m.length - a.m.length);
const MAP = new Map(byLen.map(({ m, g }) => [m.toLowerCase(), g]));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const GLOSS_RE = new RegExp('(?<![\\w-])(' + byLen.map((x) => esc(x.m)).join('|') + ')(?![\\w-])', 'gi');
export const termFor = (word: string) => MAP.get(word.toLowerCase());
export const termByKey = (k: string) => GLOSS.find((g) => g.k === k);
