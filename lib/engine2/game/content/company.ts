// After launch: customers, cash, people, rivals, regulators and the press.
import type { Story } from './schema.ts';

export const COMPANY: Story[] = [
  // ---------- customers and product ----------
  {
    id: 'c_big_client', kind: 'money', when: { launched: true, users: [50, 1e9] },
    title: 'A big customer wants a custom version',
    text: 'They would pay well, but your engineers would spend two months building only for them instead of for your other {units}.',
    learn: 'Custom work is revenue today and a slower product tomorrow. Take it only if what you build can be sold to everyone else too.',
    choices: [
      { label: 'Take the money', fx: { revM: 0.5, quality: -6 }, after: 'The money is real. So is the backlog it creates.', hb: { craft: 0, gamble: 0.6 } },
      { label: 'Offer to build it as a feature for everyone, a bit slower', fx: { revM: 0.2, quality: 2 }, odds: 0.6, fail: { quality: 2 }, after: 'They agree. Six other {units} start using it within a month.', failAfter: 'They walk. Your roadmap stays yours.', hb: { craft: 1, curious: 0.6 } },
      { label: 'Say no', fx: { quality: 3 }, after: 'They are disappointed. Your engineers are relieved.', hb: { craft: 1 } },
    ],
  },
  {
    id: 'c_outage', kind: 'outage', repeat: true, when: { launched: true, load: [0.75, 99] },
    title: 'The product went down for six hours',
    text: 'Too many {units} for too few engineers. Support is flooded and people are posting screenshots.',
    learn: 'Outages are forgiven when you are fast and honest. They are remembered when you go quiet.',
    choices: [
      { label: 'Apologise publicly and give everyone a free week', fx: { revM: -0.25, churn: 0.01, hype: 2 }, after: 'The replies turn from angry to "respect". A few {units} even tag you in praise.', hb: { reply: 1, care: 0.8 } },
      { label: 'Fix it quietly and move on', fx: { churn: 0.04, hype: -6 }, after: 'The screenshots stay up. Nobody hears your side.', hb: { reply: 0 } },
    ],
  },
  {
    id: 'c_support_flood', kind: 'support', repeat: true, when: { launched: true, support: [0, 0.8] },
    title: '{users} {units}, and replies take days',
    text: 'Support is far behind. The angry ones are leaving; the patient ones are getting less patient.',
    learn: 'Support is the cheapest retention you will ever buy. When replies slow down, churn follows a month later.',
    choices: [
      { label: 'Everyone, including you, answers tickets this week', fx: { churn: -0.01, morale: -5, quality: -2 }, after: 'You learn more about your product in five days of tickets than in five months of meetings.', hb: { reply: 1 } },
      { label: 'Write a help page and hope', fx: { churn: 0.02 }, after: 'A few people read it. Most just leave.', hb: { reply: 0, automate: 0.8 } },
    ],
  },
  {
    id: 'c_feature_ask', kind: 'product', when: { launched: true, users: [30, 1e9] },
    title: 'Customers keep asking for the same thing',
    text: 'It would take a month to build. It is not on your roadmap.',
    learn: 'When many customers ask for the same thing, the roadmap is usually what is wrong.',
    choices: [
      { label: 'Build it', fx: { churn: -0.01, quality: 2 }, after: 'You ship it and email everyone who asked. Three of them reply with thank-you notes.', hb: { reply: 1, curious: 0.7 } },
      { label: 'Stick to the roadmap', fx: { quality: 3 }, after: 'The roadmap ships on time. The requests keep coming.', hb: { reply: 0.3 } },
    ],
  },
  {
    id: 'c_pricing', kind: 'money', when: { launched: true, users: [100, 1e9], mi: [6, 999] },
    title: 'Are you too cheap?',
    lines: [['zoya', 'Nobody has complained about your price. That means it is too low.']],
    text: 'You set your price at {price} in a hurry before launch and never looked again.',
    learn: 'Founders almost always underprice. Raise for new customers first and watch what happens.',
    choices: [
      { label: 'Raise it 20% for new customers', fx: { priceMul: 1.2 }, after: 'Sign-ups dip for two weeks and recover. Revenue per customer does not dip at all.', hb: { gamble: 0.6, curious: 0.8 } },
      { label: 'Keep it low to grow faster', fx: {}, after: 'Growth is steady. Margins are thin.', hb: { gamble: 0.2 } },
    ],
  },
  {
    id: 'c_refund_abuse', kind: 'support', when: { launched: true, users: [500, 1e9] },
    title: 'Someone is gaming your refunds',
    text: 'A few accounts sign up, use everything, and ask for refunds every month. Support wants a strict policy.',
    learn: 'Policies built for the worst customers punish the best ones. Fix the hole, not the trust.',
    choices: [
      { label: 'Block the few accounts, keep the generous policy', fx: { revM: 0.03 }, after: 'The abuse stops. Your reviews still mention the easy refunds.', hb: { care: 0.8, reply: 0.8 } },
      { label: 'No more refunds for anyone', fx: { churn: 0.015, revM: 0.05 }, after: 'You save a little money and lose a lot of goodwill.', hb: { care: 0.2 } },
    ],
  },
  {
    id: 'c_ai_rebuild', kind: 'product', when: { launched: true, mi: [10, 999], role: { eng: [2, 99] } },
    title: 'AI could do half of what your product does',
    text: 'A new AI model does your core feature for free in a chat window. Your engineers say a rebuild would take three months.',
    learn: 'When a technology shift hits your category, waiting is the riskiest choice. Rebuild around what AI cannot do for your customers alone.',
    choices: [
      { label: 'Rebuild around it now', fx: { quality: 8, burnM: -1, morale: -4 }, after: 'Three hard months. What comes out is faster and stranger and better.', hb: { automate: 1, curious: 1 } },
      { label: 'Add an AI button and keep going', fx: { quality: 2 }, odds: 0.5, fail: { churn: 0.03, quality: -4 }, after: 'It is enough, for now.', failAfter: 'Customers notice the button is just a wrapper. Some leave for the free version.', hb: { automate: 0.6, gamble: 0.7 } },
    ],
  },

  // ---------- money ----------
  {
    id: 'c_cash_scare', kind: 'money', repeat: true, when: { registered: true, runway: [0, 5] },
    title: 'About {runway} months of cash left',
    lines: [['kulkarni', 'Beta, I have seen this before. Cut now, or raise now. Hoping is not a plan.']],
    text: 'At this rate the bank account is empty in {runway} months.',
    learn: 'Start raising or cutting with at least six months left. Investors smell desperation, and cuts made late cut deeper.',
    choices: [
      { label: 'Cut marketing to zero', fx: { marketingTo: 0 }, after: 'Growth slows. The clock slows more.', hb: { market: 0, buffer: 1 } },
      { label: 'Put in your own savings', fx: { cash: 300_000 }, after: 'You move your last savings into the company. It buys a few weeks.', hb: { gamble: 0.8, buffer: 0 } },
      { label: 'Tell the team the truth and ask for ideas', fx: { morale: -4, burnM: 0.3 }, after: 'Sameer suggests cheaper servers. Someone else offers to defer part of their salary. You are not alone in this.', hb: { promise: 1, care: 0.8 } },
    ],
  },
  {
    id: 'c_office', kind: 'money', when: { registered: true, cash: [2_000_000, 1e12], team: [3, 99] },
    title: 'A bigger office is available',
    text: 'Nicer space, good for hiring, three times the rent and a ten-month deposit.',
    learn: 'Offices impress candidates and drain runway. Take more space only when the cramped one is actually slowing you down.',
    choices: [
      { label: 'Sign it', fx: { burnM: -1.5, morale: 8, hype: 3 }, after: 'The team loves it. Your CA asks what the plan is if the next round is late.', hb: { capex: 1, buffer: 0.3 } },
      { label: 'Stay where you are', fx: { morale: -1 }, after: 'Cramped, cheap, and nobody leaves over it.', hb: { capex: 0, buffer: 0.8 } },
    ],
  },
  {
    id: 'c_loan', kind: 'money', when: { registered: true, runway: [3, 9], users: [100, 1e9] },
    title: 'A bank offers a working capital loan',
    lines: [['bobby', 'I can get you a loan at 14%. You have revenue now, so they like you.']],
    text: 'No dilution. Fixed repayments every month, whether you grow or not.',
    learn: 'Debt is cheap when revenue is steady and dangerous when it is not. Never borrow to cover losses you cannot see the end of.',
    choices: [
      { label: 'Take a modest loan', fx: { revM: 3 }, after: 'Cash in the bank, an EMI on the calendar.', hb: { gamble: 0.6, buffer: 0.6 }, flag: { loan: 'yes' } },
      { label: 'No debt', fx: {}, after: 'You keep the books simple.', hb: { buffer: 0.8 } },
    ],
  },

  // ---------- people ----------
  {
    id: 'c_poach', kind: 'people', when: { role: { eng: [2, 99] }, rival: [0.25, 1] },
    title: '{rival} is calling your best engineer',
    text: 'They offered 50% more. She has not said yes yet.',
    learn: 'Counter-offers keep people for months, not years. What keeps them is the work, the team, and being paid fairly before anyone else forces you to.',
    choices: [
      { label: 'Match it, and review everyone else\'s pay too', fx: { burnM: -0.6, morale: 6 }, after: 'She stays. So does everyone who would have heard about it next.', hb: { care: 1 } },
      { label: 'Match it for her only', fx: { burnM: -0.3, morale: -2 }, after: 'She stays. Word gets around that leaving pays.', hb: { care: 0.6 } },
      { label: 'Let her decide', fx: {}, odds: 0.5, fail: { quality: -8, morale: -10 }, after: 'She stays. She says it was the team.', failAfter: 'She leaves on a Friday. Her code takes months to untangle.', hb: { care: 0.2, gamble: 0.7 } },
    ],
  },
  {
    id: 'c_burnout', kind: 'people', repeat: true, when: { morale: [0, 50], mi: [6, 999], team: [2, 999] },
    title: 'The team is exhausted',
    text: 'Weekend work has become normal. Two people asked for leave in the same week.',
    learn: 'Sprints work; marathons at sprint pace break teams. Rest is cheaper than replacing people.',
    choices: [
      { label: 'A paid week off for everyone', fx: { morale: 18, quality: -3 }, after: 'The office is silent for a week. They come back with ideas.', hb: { care: 1 } },
      { label: 'Push through to the next milestone', fx: { morale: -10, quality: 3 }, after: 'You hit the milestone. Two people update their LinkedIn.', hb: { care: 0, gamble: 0.6 } },
    ],
  },
  {
    id: 'c_bad_hire', kind: 'people', when: { team: [4, 999], mi: [8, 999] },
    title: 'A senior hire is not working out',
    text: 'You hired him for his CV. Three months in, the team routes around him.',
    learn: 'Hire slowly, fire fast. Every month you wait, the team learns that you do not act.',
    choices: [
      { label: 'Let him go this week, kindly and with pay', fx: { burnM: -0.2, morale: 6 }, after: 'The team does not say anything. They work faster.', hb: { care: 0.7, promise: 0.7 } },
      { label: 'Give him another quarter', fx: { morale: -6, quality: -3 }, after: 'Another quarter of the team routing around him.', hb: { care: 0.4 } },
    ],
  },
  {
    id: 'c_ai_support', kind: 'people', when: { role: { support: [3, 99] } },
    title: 'AI could answer most support tickets now',
    text: 'A vendor demo handled 70% of last month\'s tickets correctly.',
    learn: 'Automation is a choice about people as much as cost. Teams that retrain people for harder work keep their trust and their knowledge.',
    choices: [
      { label: 'Roll it out and let two people go', fx: { burnM: -0.2, morale: -12, drop: ['support', 2] }, after: 'Costs fall. The rest of the team starts wondering who is next.', hb: { automate: 1, care: 0.2 } },
      { label: 'Roll it out and move the team to harder cases', fx: { burnM: -0.2, churn: -0.01, morale: 4 }, after: 'Tickets are answered in minutes. The hard ones get real attention.', hb: { automate: 0.8, care: 1 } },
      { label: 'Not yet', fx: {}, after: 'You will look again next quarter.', hb: { automate: 0 } },
    ],
  },
  {
    id: 'c_esop_ask', kind: 'people', when: { team: [3, 999], round: [1, 9] },
    title: 'The team asks about stock options',
    text: 'Your early people took lower salaries. Now they want to know what they own.',
    learn: 'Stock options only motivate people who understand them. Explain the pool, the vesting and what it could be worth, plainly.',
    choices: [
      { label: 'Grant options and hold a session explaining them', fx: { own: -0.03, morale: 12 }, after: 'Sameer does the maths on a whiteboard and goes very quiet.', hb: { care: 1, promise: 1 }, flag: { esop: 'granted' } },
      { label: 'Promise them "later"', fx: { morale: -6 }, after: 'They nod. They have heard "later" before.', hb: { promise: 0.1 }, flag: { esop: 'later' } },
    ],
  },

  // ---------- rival ----------
  {
    id: 'c_rival_price', kind: 'rival', when: { launched: true, rival: [0.3, 1] },
    title: '{rival} cut prices by 40%',
    text: 'They raised a big round and are buying customers. Some of yours are asking for discounts.',
    learn: 'Price wars are won by whoever has the most money, not the best product. Compete on what they cannot copy quickly.',
    choices: [
      { label: 'Match their price', fx: { priceMul: 0.7 }, after: 'You keep most {units}. Your margins shrink to almost nothing.', hb: { gamble: 0.7, market: 1 } },
      { label: 'Hold price, double down on service', fx: { churn: 0.02, quality: 3 }, after: 'You lose the bargain hunters. The rest stay, and tell their friends why.', hb: { craft: 1, reply: 0.8 } },
    ],
  },
  {
    id: 'c_stall', kind: 'rival', when: { launched: true, mi: [10, 999], growth: [-1, 0.01] },
    title: 'Growth has stalled',
    text: 'Same revenue three months running. The team is asking what the plan is.',
    learn: 'Stalls are information. The fix is rarely more of the same marketing; it is a new segment, a new channel or a better product.',
    choices: [
      { label: 'Try a new customer group', fx: { cash: -200_000, hype: 6 }, odds: 0.55, fail: { cash: -200_000, morale: -6 }, after: 'The new group bites. A second engine starts turning.', failAfter: 'They were never going to buy. Lesson learned, money spent.', hb: { curious: 1 } },
      { label: 'Double down on what works', fx: { quality: 4 }, after: 'Steadier, slower, better.', hb: { curious: 0, craft: 0.8 } },
    ],
  },

  // ---------- rules ----------
  {
    id: 'c_gst', kind: 'reg', when: { registered: true, mi: [8, 999] },
    title: 'A GST notice for a filing your CA missed',
    text: 'Interest and a late fee. Paying is cheap now and expensive later.',
    learn: 'Compliance debt compounds like financial debt. A good CA is the cheapest insurance a startup buys.',
    choices: [
      { label: 'Pay, and hire a better CA', fx: { cash: -90_000 }, after: 'Paid. The new CA sends you a calendar of every deadline for the year.', hb: { buffer: 0.7 } },
      { label: 'Appeal it', fx: { cash: -30_000 }, odds: 0.5, fail: { cash: -180_000 }, after: 'The appeal works. The fee is waived.', failAfter: 'The appeal fails, and the interest kept running while you waited.', hb: { gamble: 0.8 } },
    ],
  },
  {
    id: 'c_data_law', kind: 'reg', when: { launched: true, users: [5000, 1e9] },
    title: 'The data protection rules now apply to you',
    text: 'You hold personal data for {users} people. The law needs consent records, a grievance officer and breach reporting within 72 hours.',
    learn: 'Privacy rules are cheaper to build in than to bolt on. Customers and investors both ask now.',
    choices: [
      { label: 'Do it properly this quarter', fx: { burnM: -0.4, hype: 2 }, after: 'Two engineers lose a month. Your next enterprise deal sails through security review.', hb: { buffer: 0.6, craft: 0.7 } },
      { label: 'Do the minimum later', fx: {}, odds: 0.75, fail: { cash: -1_000_000, hype: -10 }, after: 'Nothing happens.', failAfter: 'A customer complaint becomes a regulator\'s letter, and a fine.', hb: { gamble: 1 } },
    ],
  },
  {
    id: 'c_leak', kind: 'security', when: { launched: true, users: [2000, 1e9], role: { sec: [0, 0] } },
    title: 'A researcher found customer data exposed',
    text: 'They emailed you privately first. They will publish in 30 days.',
    learn: 'Breaches you disclose become stories about honesty. Breaches that are discovered become stories about cover-ups.',
    choices: [
      { label: 'Fix it, thank them, tell customers honestly', fx: { cash: -150_000, hype: -3 }, after: 'A few {units} leave. Most write back to say they appreciate knowing.', hb: { promise: 1 } },
      { label: 'Fix it and say nothing', fx: {}, odds: 0.6, fail: { hype: -25, churn: 0.06, burnM: -1 }, after: 'The researcher publishes a short note: fixed quickly. Nobody digs further.', failAfter: 'The researcher publishes everything, including that you never told anyone. It trends.', hb: { promise: 0, gamble: 1 } },
    ],
  },

  // ---------- press ----------
  {
    id: 'c_press', kind: 'media', when: { launched: true, users: [200, 1e9] },
    title: 'A reporter wants to write about you',
    lines: [['anjali', 'I like the story. I need one number to headline it. Users? Revenue? Growth?']],
    text: 'A friendly story in a big publication.',
    learn: 'Every number you give the press will be checked by an investor later. Round down, never up.',
    choices: [
      { label: 'Give the real number', fx: { hype: 12 }, after: 'The story runs. Two candidates and an angel reach out.', hb: { promise: 1 }, flag: { press: 'honest' } },
      { label: 'Round it up generously', fx: { hype: 22 }, odds: 0.75, fail: { hype: -20 }, after: 'The story runs with the big number. It feels great.', failAfter: 'A rival posts your real numbers next to the article. Anjali calls you, and she is not friendly.', hb: { promise: 0, gamble: 1 }, flag: { press: 'inflated' } },
    ],
  },
  {
    id: 'c_viral', kind: 'media', when: { launched: true, quality: [50, 100] },
    title: 'A creator with a million followers loves you',
    text: 'They made a video without being asked. Traffic is spiking.',
    learn: 'Viral moments fade in days. They pay off only if the product, the servers and support can catch the wave.',
    choices: [
      { label: 'Spend to ride it this month', fx: { hype: 25, burnM: -0.5 }, after: 'You double ads for a week while everyone is watching. Sign-ups triple.', hb: { market: 1, gamble: 0.7 } },
      { label: 'Enjoy it and stick to the plan', fx: { hype: 15 }, after: 'A nice bump, and a nice screenshot for the pitch deck.', hb: { buffer: 0.8 } },
    ],
  },
];
