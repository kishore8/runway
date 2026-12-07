// The daily founder case: a short real-world situation with three questions, the same for every player
// on the same day (like a daily puzzle), so friends can compare. Passing it (2 of 3 right) earns a bonus
// month. Situations are typical of real startups; the companies are invented.
// Each question: q, options a (3), the index of the best answer c, and why (shown after answering).

export type CaseQ = { q: string; a: [string, string, string]; c: 0 | 1 | 2; why: string };
export type FounderCase = { id: string; title: string; topic: string; story: string; qs: [CaseQ, CaseQ, CaseQ] };

export const CASES: FounderCase[] = [
  {
    id: 'runway', title: 'Eight months of cash', topic: 'Runway',
    story: 'A meal-kit startup has 40 lakh in the bank. It spends 9 lakh a month and earns 4 lakh. Revenue grows about 5% a month. The founder plans to start fundraising "once revenue doubles".',
    qs: [
      { q: 'Roughly how many months of runway does the company have?', a: ['About 4', 'About 8', 'About 10'], c: 1, why: 'Runway is cash divided by net burn: 40 ÷ (9 − 4) = 8 months.' },
      { q: 'At 5% a month, revenue takes about 14 months to double. What is the problem with the plan?', a: ['None, waiting gives better numbers', 'The cash runs out before revenue doubles', 'Investors only fund companies that have doubled'], c: 1, why: 'The company runs out of money around month 8, long before month 14.' },
      { q: 'Raising usually takes 3 to 6 months. When should they start?', a: ['Now, with 8 months left', 'With 3 months left', 'Only after they are profitable'], c: 0, why: 'Start with at least 6 months of runway so you are not negotiating while desperate.' },
    ],
  },
  {
    id: 'ltvcac', title: 'Ads that look like they work', topic: 'Unit economics',
    story: 'A subscription app charges 300 a month. Each new customer costs 2,400 in ads. Customers stay 6 months on average. The marketing lead wants to double the ad budget because sign-ups jumped last month.',
    qs: [
      { q: 'How much revenue does an average customer bring in over their lifetime?', a: ['300', '1,800', '2,400'], c: 1, why: 'Lifetime value here is 300 a month × 6 months = 1,800 (before costs).' },
      { q: 'Each customer costs 2,400 to win. What happens if they double ad spend?', a: ['They lose more money faster', 'They break even at scale', 'They become profitable from volume'], c: 0, why: 'Every customer loses 600 before even counting other costs; more ads means bigger losses.' },
      { q: 'What should they fix first?', a: ['Make customers stay longer or cost less to win', 'Raise more money for ads', 'Cut the subscription price to grow faster'], c: 0, why: 'Lifetime value must comfortably beat acquisition cost (often 3× or more) before scaling ads.' },
    ],
  },
  {
    id: 'bigclient', title: 'One giant customer', topic: 'Customer concentration',
    story: 'A B2B software company gets 60% of its revenue from one large client. The client asks for a 25% discount at renewal, and hints they could build the tool themselves.',
    qs: [
      { q: 'What is the biggest risk in this business?', a: ['Too many small customers', 'Losing one client would sink the company', 'Their software is too cheap'], c: 1, why: 'When one customer is most of your revenue, their decision is your fate.' },
      { q: 'Best response to the discount request?', a: ['Refuse outright and risk losing them', 'Agree, but ask for a longer contract in return', 'Agree to everything to keep them happy'], c: 1, why: 'Trade a concession for something you value: a 2–3 year contract buys time to diversify.' },
      { q: 'What should the founder focus on over the next year?', a: ['Win more mid-sized customers', 'Build custom features for the big client', 'Hire a team just for the big client'], c: 0, why: 'Reducing dependence on one client is the real fix.' },
    ],
  },
  {
    id: 'working', title: 'Profitable and broke', topic: 'Cash vs profit',
    story: 'A furniture maker sells to retailers who pay 90 days after delivery. Orders tripled this quarter and the books show a healthy profit, but the bank balance is almost zero and suppliers want payment in 30 days.',
    qs: [
      { q: 'Why is a profitable company out of cash?', a: ['The accountant made a mistake', 'Money is stuck waiting to be collected from customers', 'Profit and cash are always the same'], c: 1, why: 'Growth ties up cash: you pay suppliers before customers pay you. This is working capital.' },
      { q: 'Which fix helps fastest?', a: ['Invoice financing or a working-capital loan', 'Hiring more salespeople', 'A big ad campaign'], c: 0, why: 'Borrowing against what customers owe turns those invoices into cash now.' },
      { q: 'What should they negotiate for future orders?', a: ['Longer payment terms with customers', 'Part payment upfront from customers', 'Paying suppliers earlier'], c: 1, why: 'An advance or shorter payment terms from customers keeps cash flowing as you grow.' },
    ],
  },
  {
    id: 'pricing', title: 'The price war', topic: 'Pricing',
    story: 'A well-funded rival cuts prices 30% in your city. Your customers like your service and few have left so far, but your sales team wants to match the cut.',
    qs: [
      { q: 'What usually happens when a small company matches a funded rival\'s price cut?', a: ['It wins the market', 'It burns cash faster than the rival can', 'Prices recover within a month'], c: 1, why: 'The rival can afford losses for longer. Matching turns your margin into their weapon.' },
      { q: 'A better first move?', a: ['Hold price and remind customers why you are better', 'Cut prices 40% to beat them', 'Stop all marketing'], c: 0, why: 'Compete on what they cannot copy quickly: service, quality, relationships.' },
      { q: 'If some price-sensitive customers do leave, what can you offer without a full price cut?', a: ['A cheaper basic plan', 'Free service for everyone', 'Nothing, let them go'], c: 0, why: 'A limited, cheaper option protects your main price while keeping cost-conscious buyers.' },
    ],
  },
  {
    id: 'dilution', title: 'The bigger cheque', topic: 'Fundraising',
    story: 'Two investors want to back a startup. One offers 2 crore for 20%. The other offers 3 crore for 35% and also wants a board seat and a veto on future fundraising.',
    qs: [
      { q: 'What valuation (after the money) does the first offer imply?', a: ['2 crore', '10 crore', '20 crore'], c: 1, why: '2 crore for 20% values the company at 10 crore after the investment.' },
      { q: 'And the second offer?', a: ['About 8.6 crore', '10.5 crore', '3 crore'], c: 0, why: '3 ÷ 0.35 ≈ 8.6 crore. More money, but a lower valuation.' },
      { q: 'Besides price, what is the biggest concern with the second offer?', a: ['A veto over future rounds limits the company\'s options', 'Board seats are always bad', 'Nothing, more money is better'], c: 0, why: 'Control terms like vetoes can matter more than the headline amount.' },
    ],
  },
  {
    id: 'firsthire', title: 'Your first hire', topic: 'Hiring',
    story: 'A two-founder startup has its first 50 paying customers. Both founders are engineers. Support emails take a day to answer and nobody is selling. They can afford one hire.',
    qs: [
      { q: 'Which hire is most likely to help right now?', a: ['A third engineer', 'Someone who sells and talks to customers', 'An office manager'], c: 1, why: 'The gap is customers and selling, not code. Hire for the biggest bottleneck.' },
      { q: 'How should they find this person?', a: ['A big recruitment agency', 'Ask their network and customers for referrals', 'Post once and hire the first applicant'], c: 1, why: 'Early hires come best through people who know you and the problem.' },
      { q: 'What should they check most carefully?', a: ['That they can work with little structure and learn fast', 'Their job titles', 'That they have worked at a big company'], c: 0, why: 'Early-stage work is messy; adaptability matters more than a polished CV.' },
    ],
  },
  {
    id: 'retention', title: 'Leaky bucket', topic: 'Retention',
    story: 'An app adds 1,000 new users every month, but 30% of all users stop using it each month. The founder is proud of the sign-up numbers.',
    qs: [
      { q: 'If this continues, what happens to the number of active users?', a: ['It grows forever', 'It levels off around 3,300', 'It drops to zero'], c: 1, why: 'It stops growing when monthly losses equal new users: 30% of about 3,300 ≈ 1,000.' },
      { q: 'Which metric should the founder watch most closely?', a: ['Downloads', 'How many users are still active after 1 and 3 months', 'Social media followers'], c: 1, why: 'Cohort retention shows whether people get lasting value.' },
      { q: 'What usually improves retention most?', a: ['More advertising', 'Fixing why users leave, found by talking to them', 'Daily push notifications'], c: 1, why: 'Ask the people who left. The reasons are usually specific and fixable.' },
    ],
  },
  {
    id: 'cofounder', title: 'The co-founder split', topic: 'Founders',
    story: 'Two friends start a company and split the shares 50/50 on day one, with no vesting. Six months later one of them takes a job elsewhere but keeps the shares.',
    qs: [
      { q: 'What should they have set up on day one?', a: ['Vesting, so shares are earned over time', 'A 90/10 split', 'Nothing, trust is enough'], c: 0, why: 'Vesting (often 4 years with a 1-year cliff) means a founder who leaves early keeps only what they earned.' },
      { q: 'Why does this worry future investors?', a: ['A large stake owned by someone who no longer works there', 'Investors do not like friends', 'It does not matter to them'], c: 0, why: 'Dead equity leaves less to motivate the people actually building the company.' },
      { q: 'What is a fair way to fix it now?', a: ['Agree a buyback or that unvested shares return to the company', 'Ignore it', 'Sue immediately'], c: 0, why: 'A negotiated fix is cheaper and faster than a fight. Do it before the next funding round.' },
    ],
  },
  {
    id: 'seasonal', title: 'The festive rush', topic: 'Seasonality',
    story: 'An online gifting store makes 40% of its yearly sales in the six weeks before the festive season. Last year it ran out of stock in week three and turned away orders.',
    qs: [
      { q: 'When should they order extra stock?', a: ['The week the rush starts', '6 to 10 weeks before, based on last year\'s numbers', 'After it sells out'], c: 1, why: 'Suppliers need lead time. Plan from last year\'s sales plus expected growth.' },
      { q: 'What is the risk of ordering too much?', a: ['Cash tied up in stock that may need discounting', 'No risk at all', 'Customers will complain'], c: 0, why: 'Unsold stock eats cash. Spread risk with suppliers who can top you up quickly.' },
      { q: 'When should the extra marketing spend go out?', a: ['Just before and during the rush, when people are buying', 'Evenly through the year', 'After the season ends'], c: 0, why: 'Spend when buying intent is highest, and only if you have the stock and cash.' },
    ],
  },
  {
    id: 'layoff', title: 'Cutting costs well', topic: 'Leadership',
    story: 'A startup has 4 months of cash and no investor interest. To survive, it must cut costs by 40%, and most of its costs are salaries.',
    qs: [
      { q: 'What is usually better: one clear cut now, or several small cuts over months?', a: ['One clear cut now', 'Several small cuts', 'Wait and hope'], c: 0, why: 'Repeated cuts destroy trust; the remaining team keeps wondering who is next.' },
      { q: 'How should people who leave be treated?', a: ['Told personally, with the fairest notice pay and help you can afford', 'By email after hours', 'Without explanation'], c: 0, why: 'How you treat people who leave decides whether the ones who stay still trust you.' },
      { q: 'What should the founder tell the team who stay?', a: ['The honest numbers and the plan to survive', 'That everything is fine', 'Nothing'], c: 0, why: 'People commit to a plan they understand. Silence breeds rumours.' },
    ],
  },
  {
    id: 'pmf', title: 'Is it working?', topic: 'Product-market fit',
    story: 'A startup has 200 users after a year. When asked how they would feel if the product disappeared, 12% say "very disappointed". The founders keep adding features hoping it will catch on.',
    qs: [
      { q: 'What does the 12% suggest?', a: ['Strong product-market fit', 'The product is not yet a must-have for most users', 'They need more users'], c: 1, why: 'A common rule of thumb looks for around 40% "very disappointed" as a sign of fit.' },
      { q: 'What should they do with the 12% who love it?', a: ['Ignore them', 'Talk to them, learn what they value, and build for people like them', 'Charge them more immediately'], c: 1, why: 'Your happiest users show you the real market. Narrow down to them.' },
      { q: 'Is adding more features likely to fix this?', a: ['Yes, more is better', 'Rarely: focusing on one core problem works better', 'Only if features are free'], c: 1, why: 'Feature sprawl hides the problem. Fit comes from solving one painful thing very well.' },
    ],
  },
  {
    id: 'expansion', title: 'The second city', topic: 'Expansion',
    story: 'A home-services startup is profitable in its first city after two years. Investors push it to launch in five new cities at once.',
    qs: [
      { q: 'What is the main risk of five cities at once?', a: ['Cash and management stretched thin before each city works', 'Too many customers', 'Lower brand awareness'], c: 0, why: 'Each new city behaves like a new startup and needs attention and cash until it works.' },
      { q: 'A safer approach?', a: ['Open one or two cities, learn, then speed up', 'Never expand', 'Open ten to beat rivals'], c: 0, why: 'Prove the playbook can be copied before you scale it.' },
      { q: 'Which number tells you a new city is working?', a: ['Repeat customers and the city\'s own profit trend', 'Number of launch ads', 'Office size'], c: 0, why: 'Repeat use and a path to local profit show the model travels.' },
    ],
  },
  {
    id: 'bootstrap', title: 'Do we even need investors?', topic: 'Bootstrapping',
    story: 'A small software company makes a steady profit and grows 3% a month. An investor offers money to grow faster, in exchange for 25% of the company.',
    qs: [
      { q: 'When does taking the money make most sense?', a: ['When there is a clear way to turn it into much faster growth', 'Always, money is free', 'Never'], c: 0, why: 'Raise when capital clearly buys growth you cannot get otherwise; you pay for it with ownership.' },
      { q: 'What do the founders keep by bootstrapping?', a: ['Control and all future upside', 'Nothing', 'Investor connections'], c: 0, why: 'No dilution and no board pressure, at the cost of a slower pace.' },
      { q: 'What is a real risk of staying small and slow?', a: ['A funded rival could take the market first', 'None at all', 'Customers dislike profitable companies'], c: 0, why: 'In winner-takes-most markets speed matters. Elsewhere, steady profit wins.' },
    ],
  },
];

/** Today's case (the same for everyone), by the India-time day number the game already uses. */
export const caseOfDay = (day: number) => CASES[((day % CASES.length) + CASES.length) % CASES.length];
export const caseDayNumber = (day: number) => day - 20790; // a friendly running number for sharing ("case #42")
