// More moments: the second batch of stories, and two new arcs.
import type { Story } from './schema.ts';

export const MORE: Story[] = [
  // ---------- garage ----------
  {
    id: 'g_cowork', kind: 'money', when: { launched: false, mi: [2, 14] },
    title: 'A co-working space offers a founder desk',
    text: 'Six thousand a month for a desk, good coffee and fifty other founders in the room.',
    learn: 'The people around you shape how fast you learn. A cheap desk among founders often pays for itself in advice and introductions.',
    choices: [
      { label: 'Take the desk', fx: { cash: -6_000, morale: 5, quality: 2 }, after: 'On day three someone at the next table fixes a bug that took you a week.', hb: { curious: 0.8, buffer: 0.4 } },
      { label: 'Keep working from home', fx: {}, after: 'Quiet, cheap and a little lonely.', hb: { buffer: 0.8 } },
    ],
  },
  {
    id: 'g_hackathon', kind: 'media', when: { launched: false, quality: [12, 100] },
    title: 'A hackathon with a ₹2 lakh prize',
    text: 'Forty-eight hours, a hundred teams, judges from three funds. You could enter with what you are building.',
    learn: 'Competitions are good for deadlines and visibility, bad as a strategy. Treat the prize as a bonus, the feedback as the point.',
    choices: [
      { label: 'Enter and pitch your real product', fx: { morale: 4 }, odds: 0.35, fail: { morale: 2, quality: 2 }, after: 'You win. ₹2 lakh, and a partner from one fund asks for your deck.', failAfter: 'You do not place, but a judge spends twenty minutes telling you what is missing. It is useful.', hb: { gamble: 0.6, curious: 0.8 }, flag: { hackathon: 'entered' } },
      { label: 'Skip it and keep building', fx: { quality: 2 }, after: 'You read about the winners on Monday. Your product got better that weekend.', hb: { craft: 0.7 } },
    ],
  },
  {
    id: 'g_wifi', kind: 'product', when: { launched: false, mi: [1, 10] },
    title: 'The power keeps going out',
    text: 'Three cuts a day in your area this summer. Your laptop battery is dying and so is your patience.',
    learn: 'Small reliability problems quietly eat founder time. Fix the boring things that cost you an hour a day.',
    choices: [
      { label: 'Buy an inverter and a backup connection', fx: { cash: -28_000, quality: 2 }, after: 'The next cut lasts four hours. You do not notice.', hb: { capex: 0.7, buffer: 0.5 } },
      { label: 'Work around it', fx: { quality: -2, morale: -2 }, after: 'You learn every café in the area with a working plug.', hb: { buffer: 0.8 } },
    ],
  },
  {
    id: 'g_pilot', kind: 'money', when: { launched: false, quality: [18, 100] },
    title: 'A company wants a paid pilot',
    lines: [['customer', 'If you can run this for our three stores for a month, we will pay for it. Can you start next week?']],
    text: 'It is not finished. They do not seem to mind.',
    learn: 'A paid pilot is the strongest signal you can get before launch. People who pay before it is ready are telling you something.',
    choices: [
      { label: 'Say yes and run it by hand where the product is missing', fx: { cash: 60_000, quality: 4, morale: -3 }, after: 'You do half of it manually at night. They renew.', hb: { gamble: 0.6, reply: 1 } },
      { label: 'Ask them to wait until launch', fx: {}, after: 'They say sure. They do not call back.', hb: { craft: 0.6, gamble: 0.2 } },
    ],
  },
  {
    id: 'g_twitter', kind: 'media', when: { launched: false, mi: [2, 12] },
    title: 'Build in public?',
    text: 'Some founders post every number and every mistake as they go. Their launches come with an audience.',
    learn: 'Building in public trades a little privacy for a lot of early attention. The posts that work are honest ones, including the bad weeks.',
    choices: [
      { label: 'Post a weekly update with real numbers', fx: { hype: 8, morale: 2 }, after: 'Week six: a post about a failed feature gets more replies than any success.', hb: { promise: 0.8, curious: 0.7 }, flag: { public: 'yes' } },
      { label: 'Stay quiet until launch', fx: {}, after: 'Nobody knows you exist. That is fine for now.', flag: { public: 'no' } },
    ],
  },
  {
    id: 'g_hire_friend', kind: 'people', when: { launched: false, registered: true },
    title: 'Your cousin needs a job',
    lines: [['amma', 'Your aunt asked if Rahul can work with you. He is a good boy. He knows computers.']],
    text: 'Rahul is kind and enthusiastic. He has never built software.',
    learn: 'Hiring family for the wrong role hurts the company and the family. Help them another way.',
    choices: [
      { label: 'Help him find a course instead', fx: { morale: 1 }, after: 'He finishes it, and later gets a job at a bank. Your aunt sends sweets.', hb: { care: 0.7 } },
      { label: 'Hire him', fx: { cash: -60_000, morale: -3 }, after: 'He tries hard. He is in the wrong job, and you both know it.', hb: { care: 0.5, gamble: 0.6 } },
    ],
  },

  // ---------- company ----------
  {
    id: 'c_churn_survey', kind: 'support', when: { launched: true, users: [150, 1e9], mi: [6, 999] },
    title: 'Why do people leave?',
    text: 'You have never asked the {units} who cancelled. It would take a week of calls.',
    learn: 'People who leave tell you what is wrong; people who stay tell you what is right. You need both, and the first group is cheaper to hear.',
    choices: [
      { label: 'Call twenty who left', fx: { churn: -0.012, morale: -2 }, after: 'Twelve answer. Eight give the same reason. You fix it in a fortnight.', hb: { reply: 1, curious: 0.8 } },
      { label: 'Send a survey', fx: { churn: -0.004 }, after: 'Four replies. Two are about the colour of the buttons.', hb: { automate: 0.7 } },
    ],
  },
  {
    id: 'c_referral', kind: 'money', when: { launched: true, users: [100, 1e9] },
    title: 'Pay customers to bring friends?',
    text: 'A referral reward could turn your happiest {units} into a sales team.',
    learn: 'Referrals work when the product already makes people want to talk about it. Rewards amplify love; they cannot create it.',
    choices: [
      { label: 'Give both sides a free month', fx: { revM: -0.2, cacPct: -0.15 }, odds: 0.65, fail: { revM: -0.2 }, after: 'One in five new {units} now comes from a friend.', failAfter: 'A few people refer themselves with fake emails. The real referrals barely move.', hb: { market: 0.8, curious: 0.7 } },
      { label: 'Not yet', fx: {}, after: 'You keep the free months for later.' },
    ],
  },
  {
    id: 'c_downtime_vendor', kind: 'outage', when: { launched: true, users: [500, 1e9] },
    title: 'Your payment provider is down',
    text: 'Nobody can pay you for six hours. It is not your fault. Your customers do not care whose fault it is.',
    learn: 'Every outside service you depend on is a risk you own. A second provider is cheap insurance once money flows through you.',
    choices: [
      { label: 'Add a backup provider', fx: { burnM: -0.2, churn: -0.005 }, after: 'The next time it happens, payments switch over on their own.', hb: { buffer: 0.8, craft: 0.7 } },
      { label: 'Wait it out', fx: { revM: -0.1, churn: 0.01 }, after: 'It comes back. A few annoyed {units} do not.', hb: { buffer: 0.3 } },
    ],
  },
  {
    id: 'c_unit_econ', kind: 'money', when: { launched: true, round: [1, 9], mi: [10, 999] },
    title: 'Your investor asks about unit economics',
    lines: [['neel', 'What does it cost you to win one customer, and how long until they pay that back?']],
    text: 'You have the numbers somewhere. You have never put them on one page.',
    learn: 'If a customer costs more to win than they pay you before they leave, growth only makes losses bigger. Know this number before you raise.',
    choices: [
      { label: 'Work it out properly and share it, good or bad', fx: { morale: -1 }, after: 'The payback is longer than you hoped. Neel thanks you for the honesty and helps you shorten it.', hb: { promise: 1, craft: 0.7 } },
      { label: 'Send a rough number that looks good', fx: {}, odds: 0.6, fail: { hype: -6 }, after: 'He moves on.', failAfter: 'He checks it against your books at the next board meeting. It does not match.', hb: { promise: 0, gamble: 0.8 } },
    ],
  },
  {
    id: 'c_offsite', kind: 'people', when: { team: [5, 999], cash: [3_000_000, 1e12] },
    title: 'The team wants an offsite',
    text: 'Two days in Coorg. Nobody has had a real break since launch.',
    learn: 'Teams that never step back stop seeing the big picture. One planned pause is cheaper than a slow burnout.',
    choices: [
      { label: 'Go, with one afternoon of planning', fx: { burnM: -0.3, morale: 12, quality: 2 }, after: 'The best idea of the year comes up around a fire at 11 pm.', hb: { care: 1 } },
      { label: 'Celebrate in the office instead', fx: { cash: -30_000, morale: 4 }, after: 'Pizza and a cake. It is nice. It is not Coorg.', hb: { care: 0.6, buffer: 0.6 } },
    ],
  },
  {
    id: 'c_feature_flop', kind: 'product', when: { launched: true, mi: [8, 999] },
    title: 'Your big feature flopped',
    text: 'Three months of work. Four percent of {units} have used it.',
    learn: 'Killing your own feature is hard and healthy. Every feature you keep has to be maintained forever.',
    choices: [
      { label: 'Remove it and tell the team why', fx: { quality: 4, morale: -3 }, after: 'The product gets simpler. Support tickets drop.', hb: { craft: 1, promise: 0.7 } },
      { label: 'Give it more time and marketing', fx: { burnM: -0.2 }, odds: 0.3, fail: { quality: -2 }, after: 'It finds its audience after all.', failAfter: 'It stays at four percent, now with a marketing budget.', hb: { gamble: 0.7 } },
    ],
  },
  {
    id: 'c_big_logo', kind: 'money', when: { launched: true, users: [300, 1e9], round: [0, 9] },
    title: 'A famous company wants to use you, free',
    text: 'They would be a great logo on your website. They do not want to pay.',
    learn: 'Free customers who ask for a lot are expensive. Big logos are worth a discount, not a free ride.',
    choices: [
      { label: 'Offer a steep discount, not free', fx: { revM: 0.15, hype: 6 }, odds: 0.6, fail: { hype: 2 }, after: 'They agree to pay half. The logo goes up and sales calls get easier.', failAfter: 'They walk. You keep your pricing.', hb: { gamble: 0.5, craft: 0.6 } },
      { label: 'Give it to them free', fx: { hype: 10, quality: -3 }, after: 'The logo helps. Their requests take a quarter of your team\'s time.', hb: { market: 0.8 } },
    ],
  },
  {
    id: 'c_engineer_leaves', kind: 'people', repeat: true, when: { role: { eng: [3, 99] }, morale: [0, 60] },
    title: 'An engineer resigns',
    text: 'She says the work has stopped being interesting. Her notice period is two months.',
    learn: 'Engineers leave boring work more often than low pay. Give your best people your hardest problems.',
    choices: [
      { label: 'Ask what work would keep her, and offer it', fx: { morale: 4 }, odds: 0.5, fail: { drop: ['eng', 1], morale: -3 }, after: 'She takes on the payments rewrite. She stays.', failAfter: 'It is too late. She leaves on good terms.', hb: { care: 1, curious: 0.6 } },
      { label: 'Accept and start hiring', fx: { drop: ['eng', 1], quality: -3 }, after: 'She hands over well. The gap takes three months to fill.', hb: { care: 0.3 } },
    ],
  },
  {
    id: 'c_bribe', kind: 'reg', when: { registered: true, mi: [6, 999] },
    title: 'An inspector suggests a shortcut',
    text: 'Your trade licence renewal is stuck. A man at the office says it can move faster "with a small gift".',
    learn: 'Paying bribes creates a record someone else holds over you. Clean companies are easier to fund, sell and sleep in.',
    choices: [
      { label: 'Refuse, and file through the official portal', fx: { burnM: -0.1, morale: 2 }, after: 'It takes three weeks longer. It is done properly.', hb: { promise: 1 } },
      { label: 'Pay it', fx: { cash: -25_000 }, odds: 0.7, fail: { cash: -300_000, hype: -12 }, after: 'The licence arrives in two days.', failAfter: 'The officer is caught in a sting a month later. Your name is in the file.', hb: { promise: 0, gamble: 0.9 } },
    ],
  },
  {
    id: 'c_vendor_late', kind: 'money', when: { launched: true, users: [200, 1e9] },
    title: 'A big customer pays 90 days late',
    text: 'Their accounts team says the invoice is "in process". You have salaries on the 1st.',
    learn: 'Revenue is not cash. Large customers pay late as a habit; plan your cash for it and put payment terms in the contract.',
    choices: [
      { label: 'Call their finance head and offer a small early-payment discount', fx: { revM: -0.05 }, after: 'The money arrives in a week, minus 2%. Worth it.', hb: { reply: 0.6, buffer: 0.8 } },
      { label: 'Wait politely', fx: { cash: -150_000 }, after: 'You dip into reserves to pay salaries. They pay in month four.', hb: { buffer: 0.3 } },
    ],
  },
  {
    id: 'c_conference', kind: 'media', when: { launched: true, hype: [20, 100] },
    title: 'You are invited to speak at a conference',
    text: 'Fifteen minutes on stage in front of two thousand people. Preparing will take a week.',
    learn: 'Speaking builds trust at scale, but only if you teach something real. Nobody remembers a sales pitch from a stage.',
    choices: [
      { label: 'Teach one hard lesson from your own mistakes', fx: { hype: 12, morale: 2 }, after: 'The video is shared for months. Two candidates mention it in interviews.', hb: { promise: 0.8, curious: 0.7 } },
      { label: 'Pitch your product', fx: { hype: 3 }, after: 'Polite applause. Some people check their phones.', hb: { market: 0.8 } },
    ],
  },
  {
    id: 'c_price_complaint', kind: 'support', when: { launched: true, users: [80, 1e9] },
    title: 'A customer says you are too expensive',
    lines: [['customer', 'Your competitor charges half. Why should I stay?']],
    text: 'She is one of your oldest {units}.',
    learn: 'Customers who say price usually mean value. Ask what they would pay more for before you offer less.',
    choices: [
      { label: 'Ask what would make it worth the price', fx: { quality: 2, churn: -0.004 }, after: 'She wants reports her accountant can read. You build them; three others start paying more.', hb: { reply: 1, curious: 0.8 } },
      { label: 'Give her a discount', fx: { revM: -0.02 }, after: 'She stays. Two others hear about it and ask for the same.', hb: { reply: 0.5 } },
    ],
  },
  {
    id: 'c_dashboard', kind: 'product', when: { launched: true, team: [4, 999] },
    title: 'Nobody agrees on the numbers',
    text: 'Sales says growth is 12%. Finance says 7%. Marketing has a third number.',
    learn: 'One shared definition of every key number saves more arguments than any meeting. Write the definitions down.',
    choices: [
      { label: 'Build one dashboard everyone uses', fx: { burnM: -0.1, morale: 3, quality: 2 }, after: 'Monday meetings get shorter. The arguments move to what to do, not what is true.', hb: { craft: 0.8, automate: 0.6 } },
      { label: 'Let each team keep its own', fx: { morale: -3 }, after: 'The next board meeting starts with fifteen minutes on whose number is right.' },
    ],
  },
  {
    id: 'c_copycat_feature', kind: 'rival', when: { launched: true, rival: [0.35, 1], quality: [40, 100] },
    title: '{rival} copied your best feature',
    text: 'Same layout, same wording. Their version launched with a big ad campaign.',
    learn: 'Features get copied in weeks. What is hard to copy is how well you know your customers and how fast you learn.',
    choices: [
      { label: 'Ship the next thing your customers asked for', fx: { quality: 4 }, after: 'By the time they copy that, you have shipped two more.', hb: { craft: 0.8, reply: 0.8 } },
      { label: 'Send a legal notice', fx: { cash: -80_000 }, odds: 0.25, fail: { cash: -40_000, hype: -2 }, after: 'They change their screens.', failAfter: 'The lawyer says layouts are hard to protect. You paid to learn it.', hb: { gamble: 0.7 } },
    ],
  },

  // ---------- one more per sector ----------
  {
    id: 's_saas_integration', kind: 'product', when: { sector: ['saas'], launched: true, users: [150, 1e9] },
    title: 'Customers want you to connect to Tally',
    text: 'Half your {units} use Tally for accounts and copy numbers by hand into your product.',
    learn: 'Integrations with the tools customers already use make you hard to leave. In India, that often means Tally, WhatsApp and UPI.',
    choices: [
      { label: 'Build the integration', fx: { burnM: -0.3, churn: -0.012 }, after: 'Cancellations drop. A Tally consultant starts recommending you.', hb: { reply: 0.8, craft: 0.7 } },
      { label: 'Write a guide for exporting by hand', fx: { churn: 0.004 }, after: 'A few people use it. Most keep complaining.' },
    ],
  },
  {
    id: 's_fin_upi_outage', kind: 'outage', when: { sector: ['fintech'], launched: true, users: [3000, 1e9] },
    title: 'A bank partner\'s UPI is failing',
    text: 'One in four payments through one bank is failing on a festival weekend.',
    learn: 'In payments, reliability is the product. Routing around a failing bank automatically is worth more than any new feature.',
    choices: [
      { label: 'Route payments to a second bank automatically', fx: { burnM: -0.4, hype: 4 }, after: 'Your success rate stays high while rivals trend on social media for the wrong reasons.', hb: { craft: 0.8, buffer: 0.7 } },
      { label: 'Post an apology and wait for the bank', fx: { usersPct: -0.04, hype: -6 }, after: 'The bank fixes it on Tuesday. Some users have already switched apps.' },
    ],
  },
  {
    id: 's_mkt_rating', kind: 'support', when: { sector: ['market'], launched: true, users: [1000, 1e9] },
    title: 'Your ratings are being gamed',
    text: 'Some service pros ask customers for five stars in exchange for a discount.',
    learn: 'A marketplace is only as good as its trust. Ratings people cannot believe are worse than no ratings.',
    choices: [
      { label: 'Verify reviews and remove pros who game them', fx: { usersPct: -0.02, quality: 5, churn: -0.008 }, after: 'You lose a few pros. Customers start trusting the stars again.', hb: { craft: 0.8, promise: 0.8 } },
      { label: 'Let it be; it keeps pros happy', fx: { churn: 0.012 }, after: 'A bad plumber with five stars floods a kitchen. The customer posts about it.' },
    ],
  },
  {
    id: 's_d2c_influencer', kind: 'media', when: { sector: ['d2c'], launched: true, users: [200, 1e9] },
    title: 'A big influencer quotes ₹8 lakh for one post',
    text: 'Two million followers. A smaller creator with fifty thousand loyal ones asks for ₹40,000.',
    learn: 'Smaller creators with trusted audiences often sell more per rupee than famous ones. Test small before you spend big.',
    choices: [
      { label: 'Try ten small creators', fx: { cash: -400_000, usersPct: 0.08, hype: 5 }, after: 'Three of them sell out a batch. You work with them every month after.', hb: { curious: 0.9, market: 0.7 } },
      { label: 'Go big', fx: { cash: -800_000, hype: 15 }, odds: 0.4, fail: { hype: 4 }, after: 'The post goes viral and orders triple for a week.', failAfter: 'Lots of likes, very few orders.', hb: { gamble: 0.9, market: 1 } },
    ],
  },
  {
    id: 's_edu_refund', kind: 'reg', when: { sector: ['edtech'], launched: true, users: [500, 1e9] },
    title: 'The consumer court sends a notice',
    text: 'A parent says your sales team promised a job guarantee that is not in the contract.',
    learn: 'What your sales team says is what your company promised. Write it down, train it, and check it.',
    choices: [
      { label: 'Refund, apologise and fix the sales script', fx: { cash: -60_000, hype: 2 }, after: 'The case closes. Your scripts now go through a check before anyone uses them.', hb: { promise: 1, care: 0.7 } },
      { label: 'Fight it in court', fx: { cash: -120_000 }, odds: 0.4, fail: { cash: -250_000, hype: -10 }, after: 'You win. It took eight months.', failAfter: 'You lose, and the judgment is covered by a news site.', hb: { gamble: 0.8, promise: 0.3 } },
    ],
  },
  {
    id: 's_health_night', kind: 'support', when: { sector: ['health'], launched: true, users: [800, 1e9] },
    title: 'Patients want doctors at night',
    text: 'A third of your requests come after 10 pm. You have no doctors on at night.',
    learn: 'In healthcare, the hours when nobody else is available are where trust is won.',
    choices: [
      { label: 'Add a night shift with fewer doctors', fx: { burnM: -0.4, churn: -0.012, hype: 4 }, after: 'A mother writes about a 2 am consult that saved her a hospital trip.', hb: { care: 0.9, reply: 0.8 } },
      { label: 'Show night requests a callback time', fx: { churn: 0.006 }, after: 'Most of them call someone else.' },
    ],
  },

  // ---------- arc: the big customer, Mehta Group ----------
  {
    id: 'mehta1', arc: ['The big account', 1, 3], kind: 'money', when: { launched: true, users: [300, 1e9], flag: { mehta: null } },
    title: 'Mehta Group wants to talk',
    text: 'A large company with forty offices wants to use you across the group. It would be your biggest customer by far.',
    learn: 'Big customers can make a startup and break it. Price for the work they will create, and never let one customer be most of your revenue.',
    choices: [
      { label: 'Price it properly, with a support fee', fx: { revM: 0.8 }, odds: 0.6, fail: { morale: -2 }, after: 'They sign after three rounds of negotiation. Your revenue jumps.', failAfter: 'They go with a cheaper option. You keep your margins.', hb: { craft: 0.6, promise: 0.7 }, flag: { mehta: 'priced' } },
      { label: 'Give a big discount to win it', fx: { revM: 0.5, quality: -3 }, after: 'They sign immediately. Their requests start the same afternoon.', hb: { gamble: 0.7, market: 0.8 }, flag: { mehta: 'cheap' } },
    ],
  },
  {
    id: 'mehta2', arc: ['The big account', 2, 3], kind: 'support', when: { since: ['mehta', 5], flag: { mehta: 'cheap', mehta2: null } },
    title: 'Mehta Group wants a dedicated team',
    text: 'Their IT head wants two of your engineers working only on their requests. At the price they are paying, that loses money.',
    learn: 'A discount given to win a deal becomes the price of every future request. Renegotiate early or the account eats the company.',
    choices: [
      { label: 'Renegotiate: more work means more money', fx: { revM: 0.3 }, odds: 0.55, fail: { revM: -0.4, hype: -4 }, after: 'They grumble and agree. The account becomes profitable.', failAfter: 'They leave, loudly. A hole opens in your revenue.', hb: { promise: 0.6, gamble: 0.6 }, flag: { mehta2: 'renegotiated' } },
      { label: 'Give them the engineers', fx: { quality: -6, morale: -6 }, after: 'Everyone else waits longer for everything.', hb: { reply: 0.8, craft: 0.2 }, flag: { mehta2: 'gave' } },
    ],
  },
  {
    id: 'mehta3', arc: ['The big account', 3, 3], kind: 'money', when: { since: ['mehta', 10], flag: { mehta3: null }, users: [500, 1e9] },
    title: 'Mehta Group\'s new CEO is reviewing vendors',
    text: 'The new CEO wants to cut half their software suppliers. You are on the list for review.',
    learn: 'Customers renew because of results they can see. Show the numbers before they have to ask.',
    choices: [
      { label: 'Prepare a one-page report of what you saved them', fx: { morale: 2 }, odds: 0.75, fail: { revM: -0.5 }, after: 'The CEO reads it and renews for two years.', failAfter: 'They consolidate with a bigger vendor anyway. It stings.', hb: { craft: 0.8, reply: 0.8 }, flag: { mehta3: 'reviewed' } },
      { label: 'Ask your contact to vouch for you', fx: {}, odds: 0.45, fail: { revM: -0.5 }, after: 'He does. You survive the cut.', failAfter: 'Your contact has just left the company.', hb: { gamble: 0.7 }, flag: { mehta3: 'contact' } },
    ],
  },

  // ---------- arc: the first board ----------
  {
    id: 'board1', arc: ['The board', 1, 3], kind: 'people', when: { round: [2, 9], flag: { board: null } },
    title: 'Your first real board meeting',
    lines: [['neel', 'Send the deck three days before. Bad news on slide two, not slide twenty.']],
    text: 'You now have a board: you, Neel and an independent director.',
    learn: 'Boards help most when they hear problems early. A board that is surprised stops trusting the numbers.',
    choices: [
      { label: 'Lead with the biggest problem and your plan', fx: { morale: 2 }, after: 'The meeting turns into an hour of useful help.', hb: { promise: 1 }, flag: { board: 'open' } },
      { label: 'Lead with the wins', fx: { hype: 2 }, after: 'Nice meeting. Nobody asks hard questions. Nobody helps.', hb: { promise: 0.3 }, flag: { board: 'shiny' } },
    ],
  },
  {
    id: 'board2', arc: ['The board', 2, 3], kind: 'money', when: { since: ['board', 6], flag: { board2: null }, runway: [0, 12] },
    title: 'The board asks for a plan B',
    lines: [['neel', 'If the next round does not happen, what does the company look like in six months?']],
    text: 'You have only planned for the round happening.',
    learn: 'Always have a version of the plan where no new money arrives. It makes you calmer in the pitch and safer if it fails.',
    choices: [
      { label: 'Build a plan to reach break-even on current cash', fx: { burnM: 0.5, morale: -3 }, after: 'It means hard cuts on paper. Having it makes every investor meeting calmer.', hb: { buffer: 1, promise: 0.7 }, flag: { board2: 'planned' } },
      { label: 'Promise the round will close', fx: {}, after: 'Neel writes something in his notebook.', hb: { gamble: 0.8, promise: 0.2 }, flag: { board2: 'promised' } },
    ],
  },
  {
    id: 'board3', arc: ['The board', 3, 3], kind: 'people', when: { since: ['board2', 6], flag: { board: 'shiny', board3: null } },
    title: 'The board wants a professional CEO',
    lines: [['neel', 'The board thinks the company needs a more experienced CEO. We would like you to stay as chief product officer.']],
    text: 'Surprises have added up. Trust is low.',
    learn: 'Founders lose their companies slowly, one surprised board meeting at a time.',
    choices: [
      { label: 'Ask for six months to rebuild trust, with clear goals', fx: { morale: -4 }, odds: 0.5, fail: { morale: -10, own: -0.05 }, after: 'They agree. You send weekly updates and hit four of five goals.', failAfter: 'They decide anyway. You keep your shares and lose the title.', hb: { promise: 0.8 }, flag: { board3: 'fought' } },
      { label: 'Accept the change', fx: { morale: -8 }, after: 'A new CEO arrives. Some days it is a relief.', flag: { board3: 'accepted' } },
    ],
  },
];
