import { missChance } from './pitch-stance.ts';
/*
 * Delayed consequences and rare surprises.
 *
 * LATER: some choices leave something behind. When the player picks a choice with one of these
 * exact labels, there is a chance (p) that it comes back `in` months later. `win: true` means it
 * can only come back if a risky choice "paid off" (the hidden cost of getting away with it).
 * fx(a) gets the company's ARR so amounts scale with its size; the engine records any money in the
 * ledger under the consequence's title. Good decisions can pay off later too. `from` names who
 * sends the inbox message; without it, money matters come from your accountant or finance lead.
 *
 * RARE: big moments that only happen when the company is in the right position: when(x) must hold
 * for two months in a row (x: hype, quality, consumer, regulated, share, heads, finance lead, cash,
 * rival strength, funding winter). Each at most once per company. make(a) builds the message.
 */
const big = (a: any, pct: any, min: any) => Math.max(min, Math.round((a * pct) / 1000) * 1000);

export const LATER = {
  recordsFound: {
    p: 0.8, in: [2, 5], title: 'The inspector found the batch records', from: 'Your lawyer',
    text: 'You told the food inspector the batch records were incomplete. A former supervisor had copies. The fine is much bigger than it would have been, and it is in the news.',
    fx: (a: any) => ({ cash: -big(a, 0.02, 400000), hype: -14, usersPct: -4 }),
  },
  /* a target promised to an investor in a pitch: the chance follows the company's sales and team that day */
  pitchPromise: {
    p: (S: any) => {
      const h = S.hist || [], n = h.length;
      return missChance({ growth: n >= 2 && h[n - 2] > 0 ? h[n - 1] / h[n - 2] - 1 : null, morale: S.morale ?? 60 });
    },
    in: [5, 9], title: 'What you promised investors', from: 'Your lead investor',
    text: 'You made this promise in the pitch, and it has not been kept. The investors are polite about it, which is worse. The team knows it too.',
    fx: () => ({ morale: -4, hype: -3, boardConf: -5 }),
  },
  nameCourt: {
    p: 0.85, in: [2, 6], title: 'A court orders you to drop the name', from: 'Your lawyer',
    text: 'The owner of the trademark went to court, and you had ignored the notice. You must rebrand in thirty days and pay costs: new packaging, a new domain and a lot of explaining.',
    fx: (a: any) => ({ cash: -big(a, 0.015, 250000), hype: -9, usersPct: -2 }),
  },
  posh: {
    p: 0.85, in: [2, 6], title: 'The complaint you dismissed is in court', from: 'Your lawyer',
    text: 'The complaint you dismissed went to the district officer and then to the newspapers. The law requires an Internal Committee, and you never formed one. There is a penalty, and good people are leaving.',
    fx: (a: any) => ({ cash: -big(a, 0.01, 300000), morale: -14, hype: -12 }),
  },
  // only when the gamble paid off: if the client walked away, there is no deal to come back
  'Promise it': {
    p: 0.6, win: true, in: [3, 8], title: 'The features you promised', from: 'The retail chain',
    text: 'The big client signed because of the demo, and now they want every feature you promised. Building them eats the next two months instead of your roadmap.',
    fx: (a: any) => ({ morale: -8, cash: -big(a, 0.01, 150000) }),
  },
  'Deal with it later': {
    p: 0.7, in: [6, 12], title: 'Overdue annual filings',
    text: 'The annual filings you put off are overdue. The Registrar of Companies charges a late fee for every day, on every form.',
    fx: (a: any) => ({ cash: -big(a, 0.002, 120000), hype: -2 }),
  },
  'Ignore it for now': {
    p: 0.7, in: [3, 9], title: 'The GST notice became a demand order',
    text: 'The GST notice you ignored turned into a demand order, with interest on the unpaid tax and a penalty on top.',
    fx: (a: any) => ({ cash: -big(a, 0.006, 250000), hype: -3 }),
  },
  'Fix it quietly and hope nobody noticed': {
    p: 0.45, win: true, in: [10, 24], title: 'The old breach comes out', from: 'The news',
    text: 'A journalist found out about the data breach you fixed quietly. The story is less about the breach and more about the silence.',
    fx: (a: any) => ({ hype: -15, usersPct: -6, cash: -big(a, 0.01, 500000) }),
  },
  'Fix it quietly and pay the researcher to stay quiet': {
    p: 0.35, in: [6, 18], title: 'The researcher talks', from: 'The news',
    text: 'The security researcher you paid off posted the whole story, including the payment. Customers want to know what else was hidden.',
    fx: (a: any) => ({ hype: -18, usersPct: -5 }),
  },
  'Delay the tax payment instead': {
    p: 0.6, win: true, in: [3, 9], title: 'Tax dues with interest',
    text: 'The tax you delayed is now due with interest for every month it was late, plus a penalty notice.',
    fx: (a: any) => ({ cash: -big(a, 0.005, 150000), morale: -2 }),
  },
  'Founders skip salary, delay vendors': {
    p: 0.5, in: [2, 6], title: 'A supplier stops trusting you', from: 'Your supplier',
    text: 'A vendor you kept waiting has moved you to cash-in-advance terms and told two others in the industry.',
    fx: () => ({ morale: -5, usersPct: -3 }),
  },
  'Take a cheap loan to expand': {
    p: 0.5, in: [12, 24], title: 'Your loan rate resets higher',
    text: 'Rates went back up and your floating-rate loan reset with them. The monthly instalment jumps.',
    fx: (a: any) => ({ cash: -big(a, 0.005, 200000) }),
  },
  'File it later': {
    p: 0.6, in: [4, 10], title: 'Late filing penalty',
    text: 'The filing you left for later came with a late fee and a notice asking you to explain the delay.',
    fx: (a: any) => ({ cash: -big(a, 0.002, 80000) }),
  },
  'Chase volume and worry later': {
    p: 0.6, in: [4, 10], title: 'Returns and complaints pile up', from: 'Customer support',
    text: 'The volume you chased came with customers who were never a good fit. Returns, refunds and one-star reviews follow.',
    fx: () => ({ usersPct: -5, hype: -5 }),
  },
  // good decisions pay off too
  'Upgrade your security now': {
    p: 0.5, in: [6, 18], title: 'Your security work pays off', from: 'Your sales team',
    text: 'A large enterprise client picked you over a rival because you passed their security audit on the first try.',
    fx: () => ({ usersPct: 4, hype: 6 }),
  },
  'Investigate quietly, then report it and change controls': {
    p: 0.5, in: [6, 18], title: 'Investors noticed how you handled it', from: 'Your investors',
    text: 'In due diligence, an investor asked about the incident. Your clean paper trail turned a red flag into a reason to trust you.',
    fx: () => ({ hype: 6, boardConf: 5 }),
  },

  /* Keyed by id (a choice says later: 'id'), so the card's wording can change without breaking the link.
     p can be a function of the game state: a rested team shrugs off a hard month that breaks a tired one. */
  nightsBurnout: {
    p: (S: any) => ((S && S.morale) >= 70 ? 0.3 : 0.6), in: [2, 4], title: 'The night shifts catch up', from: 'Your engineering lead',
    text: 'One of your senior engineers resigned. They said the nights for the big buyer were the last straw, and two others are now looking around.',
    fx: () => ({ morale: -12, usersPct: -3 }),
  },
  mentorBoardVeto: {
    p: 0.5, in: [6, 12], title: 'Your mentor votes against you', from: 'Your board',
    text: 'At the board meeting, your mentor blocked the change you wanted to make. She thinks it is too early. The team saw the vote and is unsure who is in charge.',
    fx: () => ({ morale: -6, hype: -3 }),
  },
  mentorIntro: {
    p: 0.4, in: [4, 10], title: 'Your mentor makes an introduction', from: 'Your mentor',
    text: 'You kept it a friendship, so she has no stake to protect. She introduced you to an investor she trusts, and he already likes what he has heard.',
    fx: () => ({ hype: 8 }),
  },
  moonlightLeave: {
    p: 0.3, in: [3, 8], title: 'One of them left anyway', from: 'Your engineering lead',
    text: 'One of the two engineers you kept left to join the company they were moonlighting for. They know your roadmap well.',
    fx: () => ({ morale: -5, usersPct: -2, hype: -2 }),
  },
  toxicPoach: {
    p: 0.5, in: [3, 8], title: 'Your old sales head joins a rival', from: 'Your sales team',
    text: 'The sales head who left after the inquiry joined a rival, and two of the clients he brought in went with him.',
    fx: (a: any) => ({ usersPct: -3, cash: -big(a, 0.004, 200000) }),
  },
  bribeReturns: {
    p: 0.8, in: [1, 3], title: 'The inspector comes back', from: 'Your operations lead',
    text: 'The inspector you paid is back, asking for more. He knows you cannot report him. When a staff member refused, he filed the notice anyway.',
    fx: (a: any) => ({ cash: -big(a, 0.002, 100000), hype: -10, morale: -8 }),
  },
  lateClientPays: {
    p: 0.75, in: [1, 3], title: 'The late client pays in full', from: 'Your accountant',
    text: 'The client you waited for paid the whole invoice, with no factoring fee, and their CEO sent a thank-you note for your patience.',
    fx: (a: any) => ({ cash: big(a, 0.01, 1500000), hype: 2 }),
  },
  foundersUnpaid: {
    p: 0.5, in: [1, 3], title: 'Two months without pay', from: 'Your co-founder',
    text: 'Your co-founder took weekend consulting work to cover rent. The team has noticed that she is distracted and tired.',
    fx: () => ({ morale: -6, usersPct: -1 }),
  },
  taxUnready: {
    p: 0.5, in: [3, 9], title: 'The tax return you were not ready for', from: 'Your accountant',
    text: 'The first corporate tax return is due and your structure was never reviewed. The accountant needs a rush job and finds tax you could have avoided.',
    fx: (a: any) => ({ cash: -big(a, 0.003, 150000), morale: -3 }),
  },
  latePenalty: {
    p: 0.8, in: [2, 6], title: 'A late-registration penalty', from: 'Your accountant',
    text: 'The registration you put off caught up with you: a penalty, back payments and a week of paperwork.',
    fx: (a: any) => ({ cash: -big(a, 0.002, 250000), morale: -3 }),
  },
  claimRecovered: {
    p: 0.5, in: [12, 24], title: 'The insolvency claim pays out', from: 'Your accountant',
    text: 'The insolvency case closed. Because you filed your claim, you get a share of what was recovered, far more than the recovery firm offered.',
    fx: (a: any) => ({ cash: big(a, 0.01, 500000) }),
  },
  ministryInterest: {
    p: 0.9, in: [2, 4], title: 'The interest on the order loan', from: 'Your accountant',
    text: 'The ministry still has not paid, and the bank loan against the order is charging interest every month until it does.',
    fx: (a: any) => ({ cash: -big(a, 0.003, 150000) }),
  },
  cardLoanInterest: {
    p: 0.9, in: [1, 3], title: 'The card loan comes due', from: 'Your accountant',
    text: 'The short-term loan you took to make payroll is due, with interest at more than 3% a month.',
    fx: (a: any) => ({ cash: -big(a, 0.002, 60000), morale: -2 }),
  },
  toxicLeak: {
    p: 0.7, in: [2, 6], title: 'The bullying story comes out', from: 'The news',
    text: 'A former junior posted about the sales head and how the company moved the people who complained instead of him. It spread fast.',
    fx: () => ({ hype: -12, morale: -10 }),
  },
  /* scale-stories.ts: the cheaper labour contractor, and the stage shared with a minister */
  gateAgency: {
    p: 0.65, in: [5, 10], title: 'A video from your gate', from: 'The news',
    text: 'The cheaper agency paid the guards and cleaners even less of what it owed them. One of them said so to a reporter, standing in front of your sign. In law the company whose gate it is must make good what its contractor does not pay, so the dues are yours, with interest.',
    fx: (a: any) => ({ cash: -big(a, 0.004, 300000), hype: -9, morale: -6 }),
  },
  ministerPhoto: {
    p: 0.5, in: [9, 18], title: 'The government changed, and the photograph did not', from: 'The news',
    text: 'The other side won the election. Your face is on their opponent’s old posters, and the new minister’s office has seen them. Permissions that used to take a week now take a season.',
    fx: () => ({ hype: -7, usersPct: -4 }),
  },
};

export const RARE = [
  {
    k: 'celeb', when: (x: any) => x.consumer && x.hype >= 75 && x.goal >= 1, why: 'Your brand is everywhere right now.', make: (a: any) => ({
      title: 'A film star wants to invest',
      text: 'A well-known actor loves your product and wants to put money in. The press will go wild either way.',
      c: [
        { l: 'Take the money and the spotlight', fx: { fund: big(a, 0.1, 5000000), own: -4, hype: 20 }, t: 'The announcement trends for two days. Sign-ups spike, and so do the trolls.' },
        { l: 'Politely say no and stay focused', fx: { hype: 4, morale: 3 }, t: 'The team respects it. A gossip site calls you arrogant.' },
      ],
    }),
  },
  {
    k: 'viral', when: (x: any) => x.hype >= 80 && x.qual >= 1.05, why: 'People love the product and talk about it.', make: () => ({
      title: 'You went viral',
      text: 'A creator with millions of followers posted an honest, glowing review of your product. Your servers and support team are about to find out what that means.',
      c: [
        { l: 'Ride it: all hands on support and onboarding', fx: { usersPct: 25, morale: -8, hype: 15 }, t: 'Exhausting week. Many of the new customers stay.' },
        { l: 'Grow steadily and protect the team', fx: { usersPct: 10, hype: 8 }, t: 'You let some of the wave pass, and nobody burns out.' },
      ],
    }),
  },
  {
    /* a company in one city has one market: the rule lands on its home state */
    k: 'ban', when: (x: any) => x.regulated && x.mi >= 18 && x.share >= 0.3, why: 'You have grown big enough for regulators to notice.', make: (_a?: any, x?: any) => ({
      title: 'An overnight rule change',
      text: `A new state rule, announced with almost no notice, bans a core part of how you operate in ${x && x.cities >= 2 ? 'two of your biggest markets' : 'your home state'}.`,
      c: [
        { l: 'Close that part today and rebuild without it', fx: { usersPct: -15, cashPct: -5, morale: -4 }, t: 'Painful, but you are first to adapt and regulators notice.' },
        { l: 'Challenge it in court', odds: 0.4, win: { fx: { hype: 12, cashPct: -3 }, t: 'The court pauses the rule. You are the industry hero for a month.' }, lose: { fx: { usersPct: -25, cashPct: -10, hype: -6 }, t: 'You lose, pay the lawyers, and still have to comply.' } },
      ],
    }),
  },
  {
    k: 'fraud', when: (x: any) => x.heads >= 20 && !x.finLead && x.cash > 1e7, why: 'A big team, a lot of cash, and nobody senior checking the payments.', make: () => ({
      title: 'Money is missing',
      text: 'Your bank flagged months of payments to a vendor that does not exist. Someone senior set it up, and nobody was checking.',
      c: [
        { l: 'Report it to the police and your investors', fx: { cashPct: -8, hype: -6, morale: -3, boardConf: 6 }, t: 'Weeks of questions, for you and for people who did nothing wrong. Your investors trust you more for hearing it from you.' },
        { l: 'Let them resign and pay it back in instalments', fx: { cashPct: -3, morale: -4, boardConf: -4 }, t: 'Most of it comes back. The rumours do not stop, and one of them reaches the board.' },
      ],
    }),
  },
  {
    k: 'rivaldown', when: (x: any) => x.rivalStr <= 0.2 || (x.winter && x.rivalStr < 0.35), why: 'Your rival has been losing to you, and money is hard to raise.', make: (a: any) => ({
      title: 'Your biggest rival shuts down',
      text: 'Your main competitor ran out of money and closed overnight. Their customers and their team are suddenly up for grabs.',
      c: [
        { l: 'Hire their best people', fx: { cash: -big(a, 0.01, 300000), morale: 6, usersPct: 8 }, t: 'You gain experience you could never have trained in time.' },
        { l: 'Win their customers with a switching offer', fx: { usersPct: 18, budgetPct: 20 }, t: 'Customers move over fast. Now keep them.' },
      ],
    }),
  },
];

/*
 * The director's lucky breaks: when a company is close to running out of cash, the next event is
 * sometimes a real-world lifeline instead of another blow. Grant names follow the home country.
 */
const GRANT: Record<string, any> = { in: 'the Startup India Seed Fund', us: 'an SBIR grant', uk: 'an Innovate UK grant', sg: 'a Startup SG grant', ae: 'the Mohammed Bin Rashid Innovation Fund', ng: 'a state innovation grant' };
export const RELIEF = [
  (a: any) => ({
    title: 'A customer offers to pay a year upfront',
    text: 'One of your happiest customers heard you are growing and offers to prepay a full year in exchange for a discount.',
    c: [
      { l: 'Take it, with 15% off', fx: { cash: big(a, 0.08, 300000) }, t: 'A year of their money lands this week. Breathing room.' },
      { l: 'Thank them, keep monthly billing', fx: { hype: 2 }, t: 'You keep full price and hope the cash holds.' },
    ],
  }),
  (a: any, c: any) => ({
    title: 'Your grant application came through',
    text: `The application you almost forgot about was approved: ${GRANT[c] || 'a government innovation grant'}, with reporting rules attached.`,
    c: [
      { l: 'Accept the grant and the paperwork', fx: { cash: big(a, 0.05, 500000), morale: -3 }, t: 'Non-dilutive money. The quarterly reports eat a week of every quarter.' },
      { l: 'Decline: too many strings', fx: { morale: 1 }, t: 'You keep your time and your focus, not the money.' },
    ],
  }),
  (a: any) => ({
    title: 'An early investor offers a bridge',
    text: 'Your first angel saw the numbers and offers a small bridge round to get you to the next milestone.',
    c: [
      { l: 'Take the bridge', fx: { fund: big(a, 0.1, 1000000), own: -2 }, t: 'A few more months to prove it.' },
      { l: 'Say no, cut costs instead', fx: { morale: -3 }, t: 'You keep your equity. The team feels the squeeze.' },
    ],
  }),
  () => ({
    title: 'A large company wants a paid pilot',
    text: 'A big company in your space wants to pilot your product across one division, paid, starting next month.',
    c: [
      { l: 'Say yes and put your best people on it', fx: { usersPct: 8, hype: 6, morale: -2 }, t: 'Hard work, but a logo every investor will recognise.' },
      { l: 'Decline: it would distract the team', fx: {}, t: 'You stay focused on what you have.' },
    ],
  }),
];
