/*
 * More built-in stories: the newer sectors, money and investors, and the quiet human moments of running a company.
 * Emotion stays understated: people say little, and what they mean shows in what your choice changes.
 */
import type { Story } from '../systems/stories.ts';

export const MORE_STORIES: Story[] = [

  // ---- the first weeks, before launch: so the gate is never empty ----
  { key: 'friend-cofounder', every: 999, weight: 3, about: ['founder_led'], when: { launched: false, week: [0, 6] },
    from: 'Aditya, your college friend', title: 'Can I join you?',
    text: '"I have been following what you are doing. I can code on weekends. I don\'t need a salary yet, just some equity."',
    choices: [
      { label: 'Give him 10% and the weekends', effect: { product: 4 }, tags: ['people', 'risk'], lasting: [{ kind: 'product', value: 0.4, weeks: 12, label: 'Aditya codes on weekends' }], result: 'Saturday mornings are now loud and productive.' },
      { label: 'Pay him as a freelancer instead', cash: 25000, effect: { product: 3 }, tags: ['careful'], result: 'Clean and simple. He ships a feature in a week.' },
      { label: 'Keep it a solo project for now', effect: { trust: -5 }, result: 'He understands. He asks again in a month.' },
    ] },
  { key: 'first-maybe-customer', every: 999, weight: 3, about: ['first_customers'], when: { launched: false, week: [0, 8] },
    from: 'A neighbour', title: '"Would I actually use this?"',
    text: 'Your neighbour heard about {company} in the lift and has twenty questions, and a willingness to try it first.',
    choices: [
      { label: 'Sit with her for an hour and take notes', hours: 3, effect: { product: 3 }, tags: ['customer'], result: 'She finds three things you had never thought of.' },
      { label: 'Give her the pitch', hours: 1, effect: { brand: 1 }, tags: ['growth'], result: 'She is polite. You learn nothing.' },
    ] },
  { key: 'ca-cold-call', every: 999, weight: 2, about: ['no_accountant', 'filings_overdue'], when: { week: [0, 10] },
    from: 'CA Ramesh Iyer', title: 'A chartered accountant offers help',
    text: '"Startups miss filings in the first year and pay penalties for three. ₹15,000 a month and I handle GST, TDS and the ROC."',
    choices: [
      { label: 'Take him on', effect: { trust: 10 }, tags: ['careful'], lasting: [{ kind: 'hours', value: 2, weeks: 26, label: 'CA Ramesh handles the paperwork' }], result: 'Two hours a week back, and someone to call when a notice comes.' },
      { label: 'You will do it yourself', effect: {}, tags: ['frugal'], result: 'You bookmark the GST portal.' },
    ] },
  { key: 'parents-worry', every: 999, weight: 2, about: ['cash_low', 'runway'], when: { week: [2, 12] },
    from: 'Appa', title: 'A long pause on the phone',
    text: '"Your cousin got promoted at Infosys." Another pause. "Are you managing?"',
    choices: [
      { label: 'Tell him honestly how it is going', effect: { energy: 6 }, tags: ['honest'], result: 'He listens. At the end he says, "Do it properly, then."' },
      { label: 'Say everything is great', effect: { energy: -3 }, result: 'He sounds relieved. You feel worse.' },
    ] },
  { key: 'intern-ask', every: 999, weight: 2, about: ['hiring', 'no_builders'], when: { week: [1, 14] },
    from: 'Sneha, a final-year student', title: 'Looking for an internship',
    text: '"I have built two apps for my college fest. I would work for ₹10,000 a month to learn how a startup really runs."',
    choices: [
      { label: 'Take her on for three months', cash: 30000, effect: { product: 2, morale: 3 }, tags: ['people'], lasting: [{ kind: 'product', value: 0.25, weeks: 12, label: 'Sneha the intern' }], result: 'She is fast, curious, and asks why about everything.' },
      { label: 'Not yet', effect: {}, result: 'You keep her CV.' },
    ] },
  { key: 'landlord-visit', every: 999, weight: 1, about: ['setup_pending'], when: { week: [1, 10] },
    from: 'Your landlord', title: 'About the courier boxes',
    text: '"Beta, the building society is asking why there are so many deliveries to your flat. Is this a business?"',
    choices: [
      { label: 'Explain, and bring sweets to the secretary', cash: 1500, effect: { trust: 10 }, tags: ['fair'], result: 'The secretary now asks about your company in the lift.' },
      { label: 'Say they are personal orders', effect: {}, tags: ['shortcut'], later: [{ weeks: 6, effect: { brand: -1 }, text: 'The building society found out it was a business' }], result: 'He does not look convinced.' },
    ] },
  { key: 'startup-meetup', every: 999, weight: 2, about: ['founder_led'], when: { week: [2, 16] },
    from: 'A founders\' meetup', title: 'Founder meetup this Saturday',
    text: 'Fifty founders, two angels and bad samosas at a coworking space in Koramangala.',
    choices: [
      { label: 'Go and talk to everyone', hours: 5, effect: { brand: 2, trust: 5 }, tags: ['growth'], result: 'An angel takes your card. A founder offers to share her supplier list.' },
      { label: 'Skip it and work', hours: 0, effect: { product: 1 }, tags: ['careful'], result: 'A quiet Saturday of work.' },
    ] },
  // ---- the founder's life, kept small ----
  {
    key: 'amma-calls', every: 26, weight: 1, about: ['tired', 'overworked'],
    when: { week: [6], signals: { overworked: 0.4 } },
    from: 'Amma', title: 'Are you eating properly?',
    text: '"Your father saw your company in the paper. He did not say anything, but he kept the page. Come home for a weekend?"',
    choices: [
      { label: 'Go home this weekend', hours: 16, effect: { energy: 18 }, result: 'Two days of home food and no laptop. You come back lighter.' },
      { label: 'Call for an hour instead', hours: 1, effect: { energy: 4 }, result: 'She says it is fine. It mostly is.' },
      { label: 'Promise next month', effect: { energy: -2 }, tags: ['growth'], result: 'She says "of course". You both know.' },
    ],
  },
  {
    key: 'old-colleague', every: 40, weight: 1, about: ['hiring'],
    when: { week: [10], launched: true },
    from: 'Ravi, from your last job', title: 'Is there a place for me?',
    text: '"I heard what you are building. My team is being restructured. I would take a pay cut to work with you again."',
    choices: [
      { label: 'Bring him in as an engineer', hours: 2, cash: 30000, effect: { product: 3, morale: 4 }, tags: ['people'],
        lasting: [{ kind: 'product', value: 0.3, weeks: 12, label: 'Ravi knows how you work: less explaining, more shipping' }], result: 'Ravi starts Monday. He brings his own laptop and old jokes.' },
      { label: 'Introduce him to a friend\'s startup', hours: 1, effect: { trust: 10 }, tags: ['fair'], result: 'He gets an offer elsewhere and remembers who helped.' },
      { label: 'Not now', effect: { trust: -5 }, result: 'He understands. Probably.' },
    ],
  },
  {
    key: 'diwali-bonus', every: 50, weight: 3, about: ['festive', 'morale_low'],
    when: { team: [2], signals: { festive: 0.5 } },
    from: 'Your team', title: 'Diwali is next week',
    text: 'Nobody has asked. A few people have stopped talking about plans for home.',
    choices: [
      { label: 'A week\'s salary as bonus', cash: '$bonus', effect: { morale: 12 }, tags: ['people'], result: 'Sweets on every desk and a quieter office for a few days.' },
      { label: 'Sweets and an early Friday', cash: 15000, effect: { morale: 4 }, tags: ['frugal'], result: 'People appreciate it. Some had hoped for more.' },
      { label: 'Keep working through it', effect: { morale: -8 }, tags: ['hard'],
        lasting: [{ kind: 'morale', value: -0.5, weeks: 6, label: 'Working through Diwali' }], result: 'The work gets done. Something else does not.' },
    ],
    amounts: { bonus: { of: 'payroll', x: 0.25, min: 20000, round: 5000 } },
  },
  {
    key: 'mentor-coffee', every: 30, weight: 1, about: ['stalled', 'margin_thin'],
    when: { week: [16], launched: true, signals: { stalled: 0.3 } },
    from: 'Sudha, who built and sold two companies', title: 'Coffee at Koshy\'s?',
    text: '"I have seen this stage before. Bring your last three months of numbers, not the deck."',
    choices: [
      { label: 'Go, and bring the real numbers', hours: 3, effect: { trust: 15 }, tags: ['honest'],
        lasting: [{ kind: 'margin', value: 0.02, weeks: 26, label: 'Sudha showed you where the money was leaking' }], result: 'She circles two lines on your books. You fix both.' },
      { label: 'Skip it this week', effect: {}, result: 'She says to call when you are ready.' },
    ],
  },
  {
    key: 'founder-health', every: 40, weight: 2, about: ['tired'],
    when: { energy: [0, 25] },
    from: 'Your doctor', title: 'Your blood pressure is up',
    text: '"Nothing serious yet. Sleep, walk, and stop eating lunch at your desk."',
    choices: [
      { label: 'Take a full week off', hours: 40, effect: { energy: 35 }, tags: ['careful'], result: 'The company survives a week without you. That is good news too.' },
      { label: 'Walk every morning', hours: 4, effect: { energy: 8 }, lasting: [{ kind: 'hours', value: -3, weeks: 12, label: 'Morning walks' }], result: 'Slower mornings, clearer afternoons.' },
      { label: 'Push through', effect: { energy: -5 }, tags: ['risk'], result: 'You file the report in a drawer.' },
    ],
  },

  // ---- money and investors ----
  {
    key: 'investor-update', every: 13, weight: 2, about: ['known_hard'],
    when: { week: [20] },
    from: 'Your angel investors', title: 'No update in three months',
    text: 'A polite message on the investor WhatsApp group: "How are things going?"',
    choices: [
      { label: 'Send an honest update, bad news included', hours: 3, effect: { trust: 15 }, tags: ['honest'], result: 'Two of them reply with introductions you needed.' },
      { label: 'Send only the good parts', hours: 2, effect: { trust: 3 }, tags: ['shortcut'],
        later: [{ weeks: 12, effect: { trust: -20 }, text: 'An investor noticed the numbers you left out' }], result: 'Thumbs-up emojis.' },
      { label: 'Reply later', effect: { trust: -10 }, result: 'The group goes quiet.' },
    ],
  },
  {
    key: 'gst-notice', every: 40, weight: 2, about: ['returns_late', 'no_accountant'],
    when: { filed: ['gst'], week: [12] },
    from: 'The tax department', title: 'A mismatch in your returns',
    text: 'Your sales in GSTR-1 do not match the tax paid in GSTR-3B. The notice asks for {fee} and an explanation within 30 days.',
    amounts: { fee: { of: 'revenue', x: 0.04, min: 25000, max: 1500000, round: 5000 } },
    choices: [
      { label: 'Have your CA reply with the reconciliation', hours: 2, cash: 20000, effect: {}, tags: ['careful'], result: 'A clerical error on their side. The notice is closed.' },
      { label: 'Pay it to make it go away', cash: '$fee', effect: {}, tags: ['shortcut'], result: 'Paid. You never learn which side was wrong.' },
      { label: 'Ignore it', effect: {}, tags: ['risk'],
        later: [{ weeks: 6, effect: { cash: '-$fee', brand: -2 }, text: 'The GST notice turned into a demand with interest' }], result: 'It goes in the pile.' },
    ],
  },
  {
    key: 'copycat', every: 30, weight: 2, about: ['rivals', 'noticed'],
    when: { launched: true, customers: [500] },
    from: 'A friend in the industry', title: 'Someone copied your product',
    text: 'A well-funded startup launched something that looks exactly like {company}, down to the onboarding screens, at half the price.',
    choices: [
      { label: 'Ignore them and talk to your customers', hours: 8, effect: { trust: 5 }, tags: ['customer'], lasting: [{ kind: 'churn', value: 0.95, weeks: 12, label: 'Customers heard from you before the copycat reached them' }], result: 'Most customers stay. They knew you first.' },
      { label: 'Match their price', effect: {}, tags: ['growth'], lasting: [{ kind: 'margin', value: -0.06, weeks: 16, label: 'Price war with the copycat' }], result: 'You keep everyone, and less of every sale.' },
      { label: 'Post about it on LinkedIn', hours: 2, effect: { brand: 4 }, tags: ['risk'], result: 'Thousands of likes. Their downloads go up too.' },
    ],
  },

  // ---- the newer sectors ----
  {
    key: 'lend-complaint', every: 26, weight: 3, about: ['shortcuts'],
    when: { sectors: ['lend'], launched: true, customers: [100] },
    from: 'The banking ombudsman', title: 'A borrower complained about your recovery agents',
    text: 'A shopkeeper in Peenya says your collection agency called his wife eleven times in a day. The ombudsman wants a reply in two weeks.',
    choices: [
      { label: 'Drop the agency and apologise in person', hours: 6, effect: { brand: 3 }, tags: ['fair', 'customer'], lasting: [{ kind: 'margin', value: -0.02, weeks: 12, label: 'Gentler collections after the complaint' }], result: 'He pays the loan back a month later, in full.' },
      { label: 'Warn the agency, keep them', hours: 1, effect: {}, tags: ['hard'], later: [{ weeks: 8, effect: { brand: -6 }, text: 'A second complaint, this time in the news' }], result: 'They promise to be careful.' },
    ],
  },
  {
    key: 'diag-mixup', every: 30, weight: 3, about: ['support_load', 'dependence'],
    when: { sectors: ['diag'], launched: true, customers: [200] },
    from: 'A patient\'s daughter', title: 'This report is not my father\'s',
    text: '"It says he is pregnant. He is seventy-two." Two samples were swapped somewhere between the phlebotomist and the lab.',
    choices: [
      { label: 'Free retest at home today, and find the cause', hours: 8, cash: 15000, effect: { trust: 20, brand: 1 }, tags: ['customer', 'honest'], lasting: [{ kind: 'churn', value: 0.95, weeks: 10, label: 'Barcode labels on every tube after the mix-up' }], result: 'You add barcodes to every tube. It never happens again.' },
      { label: 'Blame the partner lab', hours: 1, effect: { trust: -10 }, tags: ['shortcut'], later: [{ weeks: 3, effect: { brand: -5 }, text: 'The daughter posted the report on X' }], result: 'The lab blames your phlebotomist.' },
    ],
  },
  {
    key: 'ev-outage', every: 20, weight: 2, about: ['dependence', 'capacity_full'],
    when: { sectors: ['ev'], launched: true, signals: { monsoon: 0.5 } },
    from: 'Your fleet manager', title: 'The hub has been dark for six hours',
    text: 'A transformer failed in the rain. Forty delivery scooters are waiting, and their riders are paid per order.',
    choices: [
      { label: 'Rent a diesel genset tonight', cash: 60000, effect: { trust: 15 }, tags: ['customer'], result: 'Noisy, expensive, and every rider gets back on the road.' },
      { label: 'Send riders to a rival hub', effect: { customers: -0.04 }, tags: ['fair'], result: 'They charge elsewhere. Some stay there.' },
      { label: 'Wait for BESCOM', effect: { customers: -0.08, brand: -3 }, result: 'Power returns at dawn. So do the complaints.' },
    ],
  },
  {
    key: 'agri-glut', every: 26, weight: 2, about: ['margin_thin'],
    when: { sectors: ['agri'], launched: true, hasPartner: true },
    from: 'Farmer group in Kolar', title: 'Tomatoes at ₹2 a kilo',
    text: 'A glut has crashed mandi prices. Your farmers ask whether you will still pay the price you agreed in March.',
    choices: [
      { label: 'Honour the contract price', cash: '$loss', effect: { trust: 30 }, tags: ['fair'], lasting: [{ kind: 'margin', value: 0.02, weeks: 40, label: 'Farmers who trust you sell you their best crop' }], result: 'It costs you this month. They remember next season.' },
      { label: 'Pay the market price', effect: { trust: -30 }, tags: ['hard', 'frugal'], later: [{ weeks: 20, effect: { cut: ['$stage', 0.02] }, text: 'Your farmer group signed with a rival' }], result: 'Legal. Cheap. Noted.' },
    ],
    bind: { partner: true },
    amounts: { loss: { of: 'revenue', x: 0.05, min: 30000, round: 5000 } },
  },
  {
    key: 'skin-claim', every: 30, weight: 2, about: ['noticed'],
    when: { sectors: ['skin'], launched: true, customers: [1000] },
    from: 'Your growth marketer', title: '"Clinically proven" on the new sunscreen?',
    text: 'An influencer agency wants to call it "dermatologist approved and clinically proven". You have one small study.',
    choices: [
      { label: 'Run a proper clinical study first', cash: 400000, hours: 4, effect: { product: 4 }, tags: ['honest', 'careful'], later: [{ weeks: 12, effect: { brand: 6 }, text: 'Your sunscreen study was published and widely shared' }], result: 'Slower launch, a claim you can defend.' },
      { label: 'Use the words anyway', effect: { brand: 5, customers: 0.05 }, tags: ['shortcut'], later: [{ weeks: 10, effect: { brand: -8, cash: -200000 }, text: 'ASCI flagged the "clinically proven" claim' }], result: 'Sales jump.' },
    ],
  },
  {
    key: 'chip-bug', every: 999, weight: 3, about: ['product_weak'],
    when: { sectors: ['chip'], week: [20] },
    from: 'Your verification lead', title: 'A bug in the power stage',
    text: 'A corner case could damage the chip at high temperature. Fixing it means missing this month\'s shared wafer run.',
    choices: [
      { label: 'Fix it and wait for the next run', hours: 6, effect: { product: 6 }, tags: ['careful'], lasting: [{ kind: 'product', value: -0.2, weeks: 12, label: 'Waiting three months for the next wafer run' }], result: 'Three months later, first silicon works.' },
      { label: 'Tape out now and patch in firmware', effect: { product: 2 }, tags: ['risk'], later: [{ weeks: 26, effect: { brand: -10, customers: -1 }, text: 'Field failures at high temperature from the rushed tape-out' }], result: 'On schedule, for now.' },
    ],
  },
  {
    key: 'defence-trial', every: 999, weight: 3, about: ['product_strong'],
    when: { sectors: ['defence'], week: [16] },
    from: 'Army Design Bureau', title: 'Field trials in Ladakh',
    text: 'Your drone is shortlisted for trials at 14,000 feet in January. You pay your own way, and failing in front of the Army is remembered.',
    choices: [
      { label: 'Go, with two spare units', cash: 800000, hours: 20, effect: { product: 5, trust: 20 }, tags: ['risk'], later: [{ weeks: 10, effect: { brand: 10 }, text: 'Your drone flew in the cold where others did not' }], result: 'Frozen batteries on day one. Fixed by day three.' },
      { label: 'Ask to join the summer round', effect: { trust: -5 }, tags: ['careful'], result: 'Six more months to prepare.' },
    ],
  },
  {
    key: 'ai-pilot', every: 999, weight: 3, about: ['big_customers'],
    when: { sectors: ['ai'], week: [12] },
    from: 'A state e-governance department', title: 'A free pilot in 12 districts?',
    text: 'They want your speech model to answer farmers\' calls in Kannada and Tulu. No payment for the pilot, but the data and the reference are yours.',
    choices: [
      { label: 'Take it on', hours: 16, effect: { product: 8, brand: 4 }, tags: ['growth'], lasting: [{ kind: 'hours', value: 4, weeks: 10, label: 'Running the district pilot' }], result: 'Farmers start calling. Your model gets better every week.' },
      { label: 'Only with a paid contract', effect: { trust: -10 }, tags: ['frugal'], result: 'They go with someone cheaper.' },
    ],
  },
  {
    key: 'space-delay', every: 999, weight: 3, about: ['dependence'],
    when: { sectors: ['space'], week: [30] },
    from: 'Your launch provider', title: 'The rideshare slips by four months',
    text: 'The primary payload is not ready. Your satellite will sit in a clean room, and your customers will wait.',
    choices: [
      { label: 'Tell customers today, with a new date', hours: 3, effect: { trust: 10 }, tags: ['honest'], result: 'Two customers wait. One leaves.' },
      { label: 'Pay to move to another launch', cash: 5000000, effect: {}, tags: ['risk'], result: 'Expensive, and on time.' },
    ],
  },
];
