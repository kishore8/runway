/*
 * The starter stories, built into the game. Plain data in the same shape as the database table (india_stories), so
 * the game still runs when the database is unreachable, and these can be copied into the table to edit.
 * Every choice says what it costs now, what it leaves behind, and what it sets up for later.
 */
import type { Story } from '../systems/stories.ts';
import { MORE_STORIES } from './story-pack-more.ts';

export const STORY_PACK: Story[] = [
  {
    key: 'early-feedback', every: 999, weight: 3, about: ['first_customers', 'product_weak'],
    when: { launched: true, customers: [5], week: [2] },
    from: 'Kavya, one of your first customers', title: 'It almost works for us',
    text: '"We like {company}, but we keep hitting the same problem. Fix it and I will tell every {unit} I know."',
    choices: [
      { label: 'Fix it yourself this week', hours: 10, effect: { product: 4, trust: 20 }, tags: ['customer'],
        later: [{ weeks: 4, effect: { customers: 0.06, brand: 3 }, text: 'Kavya kept her word: her referrals are signing up' }],
        result: 'Two late nights. Kavya posts about you.' },
      { label: 'Put it on the list', hours: 1, effect: { trust: -10 }, tags: ['frugal'],
        lasting: [{ kind: 'churn', value: 1.08, weeks: 8, label: 'Early customers waiting on a fix Kavya asked for' }],
        result: 'She waits. Some early customers do not.' },
    ],
  },
  {
    key: 'support-overflow', every: 6, weight: 3, about: ['support_load', 'no_ops'],
    when: { launched: true, signals: { support_load: 0.25 } },
    from: 'Your support inbox', title: 'Customers waiting for replies',
    text: 'Complaints are piling up faster than anyone can answer. Unhappy {units} leave, and they tell others.',
    choices: [
      { label: 'Spend the weekend answering', hours: 12, effect: { brand: 2, energy: -8 }, tags: ['customer'], result: 'You clear the queue, and learn what is broken.',
        lasting: [{ kind: 'product', value: 0.4, weeks: 4, label: 'Fixing what customers told you on the support weekend' }] },
      { label: 'Hire an agency for a month', cash: 60000, hours: 2, effect: { brand: 1 },
        lasting: [{ kind: 'churn', value: 0.9, weeks: 5, label: 'Support agency answering customers' }], result: 'An agency answers for a month. Hire your own team before it ends.' },
      { label: 'Let it wait', effect: { brand: -4, customers: -0.03 }, tags: ['shortcut'],
        lasting: [{ kind: 'churn', value: 1.15, weeks: 10, label: 'Bad reviews from the support backlog' }],
        later: [{ weeks: 6, effect: { brand: -3 }, text: 'A thread about your support goes viral on X' }],
        result: 'Some customers leave and say why, in public.' },
    ],
  },
  {
    key: 'supplier-hike', every: 20, weight: 2, about: ['dependence', 'price_rises'],
    when: { launched: true, week: [8], hasPartner: true }, bind: { partner: true },
    from: '{partner}', title: 'Our prices go up next month',
    text: '"Costs have risen for us too. From next month we need a little more on every order." ({stage})',
    choices: [
      { label: 'Negotiate in person', hours: 6, effect: { trust: 5, cut: ['$stage', 0.005] }, tags: ['hard'], result: 'You meet them halfway: a smaller rise, half a percent of revenue.' },
      { label: 'Accept it', effect: { trust: 15, cut: ['$stage', 0.012] }, tags: ['fair'],
        later: [{ weeks: 12, effect: { trust: 10 }, text: '{partner} gave you priority during a shortage, remembering you were fair' }],
        result: 'Your margin shrinks by about 1.2% of revenue. They remember you were fair.' },
      { label: 'Start looking for another partner', hours: 3, effect: { trust: -20, cut: ['$stage', 0.012] }, tags: ['hard'], result: 'The rise stands for now. Compare options under Business chain.' },
    ],
  },
  {
    key: 'raise-ask', every: 26, weight: 2, about: ['morale_low', 'payroll_heavy'],
    when: { team: [3], week: [20] }, bind: { person: {} },
    from: '{person}', title: 'Can we talk about my salary?',
    text: '"I have an offer from a bigger company. I would rather stay, but I need my pay to be closer to the market."',
    choices: [
      { label: 'Give a 15% raise', effect: { morale: 4, trust: 25, raise: ['$person', 0.15] }, tags: ['people'], result: '{person} stays, and works harder for it.' },
      { label: 'ESOPs and a smaller raise', hours: 2, effect: { trust: 10, raise: ['$person', 0.06] }, tags: ['frugal'], result: '{person} takes 6% more pay and some stock options.' },
      { label: 'Say not now', effect: { morale: -8, trust: -30, leave: '$person' }, tags: ['hard'],
        lasting: [{ kind: 'morale', value: -0.5, weeks: 6, label: '{person} left over pay; the team wonders who is next' }],
        result: '{person} takes the other offer and leaves.' },
    ],
  },
  {
    key: 'returns-late', every: 4, weight: 5, about: ['returns_late', 'no_accountant'],
    when: { lateMonths: [2] },
    from: 'The tax department', title: 'Notice: returns not filed',
    text: 'Your GST returns are overdue for two months. File them with late fees, or your registration can be suspended and buyers lose their tax credit.',
    choices: [
      { label: 'Have a CA clear it this week', cash: 40000, hours: 2, tags: ['careful'], effect: {}, result: 'A CA files everything with the late fees. The notice closes.' },
      { label: 'Do it yourself', hours: 14, effect: { energy: -6 }, tags: ['frugal'], result: 'Two days of reconciling invoices. Filed.' },
      { label: 'Ignore it for now', effect: {}, tags: ['shortcut'],
        later: [{ weeks: 6, effect: { cash: -150000, brand: -2 }, text: 'GST registration suspended: you paid ₹1.5 lakh to restore it, and two business customers paused orders' }],
        result: 'The notice sits in a drawer.' },
    ],
  },
  {
    key: 'poach', every: 30, weight: 2, about: ['key_person', 'morale_low'],
    when: { roles: { eng: 1 } }, bind: { person: { role: 'eng' } },
    from: '{person}', title: 'A big company called me',
    text: '"They are offering almost double. I like what we are building, but it is a lot of money."',
    choices: [
      { label: 'Match half of it', effect: { trust: 20, raise: ['$person', 0.45] }, tags: ['people'],
        later: [{ weeks: 8, effect: { morale: -4 }, text: 'Others heard about the counter-offer and asked for theirs' }],
        result: '{person} stays on 45% more pay.' },
      { label: 'Offer a bigger role instead', hours: 4, effect: { trust: 10, raise: ['$person', 0.15] }, tags: ['people'],
        lasting: [{ kind: 'product', value: 0.3, weeks: 12, label: '{person} leading the product team' }], result: '{person} stays to lead the product, on 15% more.' },
      { label: 'Wish them well', effect: { morale: -5, leave: '$person' },
        lasting: [{ kind: 'product', value: -0.3, weeks: 8, label: 'Losing {person}\'s knowledge of the code' }], result: '{person} leaves. Their work is now yours to cover.' },
    ],
  },
  {
    key: 'press', every: 24, weight: 1, about: ['growth', 'noticed'],
    when: { launched: true, customers: [500] },
    from: 'A reporter at a business daily', title: 'Can I write about you?',
    text: '"Your growth caught our eye. Can we talk for an hour about how {company} started?"',
    choices: [
      { label: 'Give the interview', hours: 3, effect: { brand: 8 }, tags: ['growth'],
        lasting: [{ kind: 'cac', value: 0.85, weeks: 6, label: 'The newspaper story about {company}' }], result: 'The story runs on Sunday. Sign-ups jump.' },
      { label: 'Not yet', effect: {}, tags: ['careful'], result: 'Maybe later, when there is more to show.' },
    ],
  },
  {
    key: 'big-customer', every: 20, weight: 2, about: ['stalled', 'big_customers'],
    when: { launched: true, b2b: true, customers: [20] }, amounts: { fee: { of: 'arpu', x: 12 } },
    from: 'Head of operations at a retail chain', title: 'We want you across 40 stores',
    text: '"We would pay {fee} a month, but we need custom features first and 60 days to pay."',
    choices: [
      { label: 'Take the deal and build it', hours: 15, effect: { customers: 12, product: 2 }, tags: ['growth', 'risk'],
        lasting: [{ kind: 'product', value: -0.2, weeks: 6, label: 'Custom work for the retail chain slows everything else' }],
        later: [{ weeks: 26, effect: { customers: 10 }, text: 'The retail chain renewed and rolled you out to their franchise stores' }],
        result: 'A big logo on your site. The custom work eats a fortnight.' },
      { label: 'Offer the standard product only', hours: 2, effect: { customers: 3 }, tags: ['careful'], result: 'They start with three stores.' },
    ],
  },
  {
    key: 'influencer', every: 16, weight: 2, about: ['brand_low', 'festive'],
    when: { launched: true, b2b: false, week: [6] }, amounts: { fee: { of: 'revenue', x: 0.15, min: 50000, round: 10000 } },
    from: 'Talent manager for a lifestyle creator', title: 'A reel with 2 million followers?',
    text: '"One reel and two stories for {fee}. Her audience is exactly your {units}."',
    choices: [
      { label: 'Book it', cash: '$fee', effect: { brand: 10, customers: 0.04 }, tags: ['growth'],
        lasting: [{ kind: 'cac', value: 0.85, weeks: 4, label: 'The creator reel still bringing in customers' }], result: 'The reel lands. Orders spike for a week, and some stay.' },
      { label: 'Pass', effect: {}, tags: ['frugal'], result: 'You keep the money for steadier marketing.' },
    ],
  },
  {
    key: 'rival-discount', every: 18, weight: 2, about: ['rivals', 'saturation'],
    when: { launched: true, customers: [200] }, amounts: { cost: { of: 'revenue', x: 0.25, min: 50000 } },
    from: 'Your sales team', title: 'A funded rival is giving 40% off',
    text: '"A competitor with fresh funding launched in {city} with huge discounts. Some of our {units} are asking if we will match."',
    choices: [
      { label: 'Match it for a month', cash: '$cost', effect: { brand: 2 }, tags: ['growth'],
        later: [{ weeks: 6, effect: {}, text: 'Customers now expect discounts from you too', lasting: [{ kind: 'churn', value: 1.1, weeks: 8, label: 'Customers expecting discounts since you matched the rival' }] }],
        result: 'You keep almost everyone this month. It is expensive.' },
      { label: 'Hold your price, talk about quality', hours: 4, effect: { customers: -0.04 }, tags: ['careful'],
        later: [{ weeks: 10, effect: { customers: 0.03 }, text: 'The rival\'s discounts ended and some customers came back to you' }],
        result: 'Some leave for the discount. You expect some back when it ends.' },
      { label: 'Launch a loyalty plan', hours: 8, effect: {}, tags: ['customer'],
        lasting: [{ kind: 'churn', value: 0.9, weeks: 16, label: 'Loyalty plan for regular customers' }, { kind: 'margin', value: -0.01, weeks: 16, label: 'Loyalty plan rewards' }],
        result: 'Regulars get rewards; it costs about 1% of revenue.' },
    ],
  },
  {
    key: 'burnout-warning', every: 8, weight: 6, about: ['tired', 'overworked'],
    when: { energy: [0, 30] },
    from: 'Your doctor', title: 'Your blood pressure is up',
    text: '"You are sleeping five hours and skipping meals. Take some time off before your body makes you."',
    choices: [
      { label: 'Take a full week off', hours: 50, effect: { energy: 45 }, tags: ['careful'], result: 'You sleep, eat, walk. The company survives a week without you.' },
      { label: 'Take the weekend off', hours: 16, effect: { energy: 18 }, result: 'Two days without your phone. It helps.' },
      { label: 'Keep going', effect: { energy: -5 }, tags: ['risk'],
        lasting: [{ kind: 'hours', value: -8, weeks: 6, label: 'Exhaustion: you are slower at everything' }], result: 'You push on. Everything feels harder.' },
    ],
  },
  {
    key: 'staff-registrations', every: 8, weight: 4, about: ['filings_overdue'],
    when: { team: [1], notFiled: ['shops'] },
    from: 'Your CA', title: 'You have staff now: two registrations are due',
    text: '"With an employee on payroll you need Shops and Establishments and professional tax within 30 days. Both are quick."',
    choices: [{ label: 'Thanks, I will file them', effect: {}, result: 'They are on your list under Filings.' }],
  },
  {
    key: 'fssai-inspection', every: 30, weight: 2, about: ['shortcuts', 'filings_overdue'],
    when: { launched: true, sectors: ['qcom', 'kitchen', 'coffee'], week: [12] },
    from: 'Food safety officer', title: 'Inspection on Thursday',
    text: '"Routine inspection of your premises. Licence, pest control records, staff health cards."',
    choices: [
      { label: 'Prepare properly', hours: 10, cash: 40000, effect: { brand: 1 }, tags: ['careful'], result: 'Clean report. The officer says most places fail on records.' },
      { label: 'Hope for the best', effect: {}, tags: ['shortcut'],
        later: [{ weeks: 1, effect: { cash: -100000, customers: -0.05, brand: -4 }, text: 'The inspector found gaps: a ₹1 lakh fine and a two-day closure' }],
        result: 'You get on with the week.' },
    ],
  },
  {
    key: 'diwali-rush', every: 40, weight: 4, about: ['festive', 'capacity_full'],
    when: { launched: true, b2b: false, signals: { festive: 0.5 } },
    from: 'Your operations lead', title: 'Diwali week: orders are doubling',
    text: '"Everyone is ordering at once. We can staff up for the rush, or keep it steady and turn some away."',
    choices: [
      { label: 'Staff up for the rush', cash: 120000, hours: 6, effect: { customers: 0.08, brand: 3 }, tags: ['growth'], result: 'Temporary staff and extra slots: a record week.' },
      { label: 'Keep it steady', effect: { customers: 0.02 }, tags: ['careful'], result: 'A good week, not a great one. Nobody burns out.' },
    ],
  },
  {
    key: 'exam-season', every: 40, weight: 4, about: ['exams'],
    when: { launched: true, sectors: ['edtech'], signals: { exams: 0.5 } },
    from: 'Your star faculty', title: 'Crash course before the exam?',
    text: '"Students want a 30-day crash course before NEET. It would be our biggest month, if we can deliver."',
    choices: [
      { label: 'Run it', hours: 12, cash: 200000, effect: { customers: 0.12, brand: 4 }, tags: ['growth'],
        later: [{ weeks: 10, effect: { brand: 4 }, text: 'Results are out: crash-course students posted their ranks and tagged you' }], result: 'Thousands sign up for the crash course.' },
      { label: 'Stick to the regular batches', effect: {}, tags: ['careful'], result: 'A normal month.' },
    ],
  },
  {
    key: 'office-politics', every: 20, weight: 2, about: ['morale_low', 'team_growth'],
    when: { team: [8] },
    from: 'Two of your team leads', title: 'They cannot work together',
    text: '"Sales promised features the engineers never agreed to. Now both teams are angry, and customers are waiting."',
    choices: [
      { label: 'Sit them down together', hours: 6, effect: { morale: 6 }, tags: ['people'], result: 'A hard conversation. A shared plan comes out of it.' },
      { label: 'Back engineering', hours: 1, effect: { morale: -2, product: 2 }, tags: ['hard'], result: 'The roadmap holds. Sales grumbles.' },
      { label: 'Back sales', hours: 1, effect: { morale: -2, customers: 0.02 }, tags: ['growth'],
        lasting: [{ kind: 'product', value: -0.2, weeks: 6, label: 'Engineers rushing features sales promised' }], result: 'The deals close. The engineers are unhappy.' },
    ],
  },
  {
    key: 'founder-led-plea', every: 20, weight: 2, about: ['founder_led', 'overworked'],
    when: { launched: true, team: [0, 0], week: [20] },
    from: 'An old friend who has run a company', title: 'You cannot do everything',
    text: '"I see you answering support at 2 a.m. Hire one person to take something off your plate. It is the best money you will spend."',
    choices: [{ label: 'Point taken', effect: { energy: 4 }, result: 'Hiring is under Team.' }],
  },
  {
    key: 'partner-shortage', every: 26, weight: 2, about: ['dependence'],
    when: { launched: true, week: [16], hasPartner: true }, bind: { partner: true },
    from: '{partner}', title: 'We are short this month',
    text: '"Demand is up everywhere. We can only serve part of your volume unless you pay a priority fee."',
    choices: [
      { label: 'Pay the priority fee', cash: 75000, effect: { trust: 10 }, tags: ['growth'], result: 'You get your full volume.' },
      { label: 'Ration until it passes', effect: { customers: -0.04 }, tags: ['frugal'], result: 'Some customers wait, some leave.' },
    ],
  },
  {
    key: 'investor-curious', every: 999, weight: 2, about: ['growth', 'noticed'],
    when: { launched: true, customers: [100], week: [10] },
    from: 'An angel investor you met at a meetup', title: 'Coffee next week?',
    text: '"I hear good things about {company}. No pitch deck needed; I just want to understand what you are building."',
    choices: [
      { label: 'Meet her', hours: 3, effect: { trust: 15 }, tags: ['growth'], result: 'An easy conversation. She asks to be kept posted.' },
      { label: 'Not now, too busy', effect: { trust: -5 }, result: 'She says to reach out when you are ready.' },
    ],
  },
];

STORY_PACK.push(...MORE_STORIES);
