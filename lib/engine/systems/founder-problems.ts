/*
 * real problems founders hit, and what they actually do about them
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { S, STORY, setS } from '../state.ts';
import { ARCH, ARCS, TWA, heads, indOK, mrr, runwayM, sec } from '../core.ts';

/*
   One-off scenarios. The choices are real fixes; "learn" is shown after you decide. */
export const PROBLEMS = [
  /* cash */
  {
    id: 'p_late',
    grp: '',
    when: () => S.mi >= 5,
    title: () => 'Your biggest customer has not paid in 90 days',
    lines: [
      ['you', 'We delivered everything three months ago. Their accounts team keeps saying "next week".'],
      ['meera', 'Payroll does not care about "next week". What can you do today?'],
    ],
    text: "They owe you about a fifth of a year's revenue. Salaries are due in nine days.",
    c: [
      {
        l: 'Sell the invoice to a finance company for 85% now',
        fx: { cashPct: 6, hype: -1 },
        t: 'The money lands in 48 hours. You gave up 15% of it, and the finance company now chases them for you.',
      },
      {
        l: 'Call their finance head, offer 2% off to pay this week',
        odds: 0.65,
        win: { fx: { cashPct: 7 }, t: 'Paid in four days. Their finance head even apologised.' },
        lose: { fx: { morale: -4 }, t: 'Polite noises, no money. You cover payroll from your own savings.' },
      },
      {
        l: 'Stop all work until they pay',
        odds: 0.5,
        win: { fx: { cashPct: 8, hype: -2 }, t: 'Paid the next morning. Funny how that works.' },
        lose: { fx: { usersPct: -4, hype: -4 }, t: 'They pay, then quietly start looking for a new vendor.' },
      },
    ],
    learn:
      'Late payment is one of the most common reasons small companies run short of cash. Founders put payment terms and late fees in the contract up front, invoice the day work is done, offer a small early-payment discount, and as a last resort sell or borrow against the invoice (invoice factoring or invoice financing), which usually advances 70 to 90% of its value.',
  },
  {
    id: 'p_freeze',
    when: () => S.mi >= 6,
    title: () => 'Your payment provider froze your money',
    lines: [
      [
        'priya',
        'The payment gateway put our account "under review". They are holding every payment from the last two weeks.',
      ],
      ['you', 'Why?'],
      ['priya', 'We had a sudden spike in sales after the promo, and a few chargebacks. Their system flagged us.'],
    ],
    text: 'You cannot take card payments, and two weeks of revenue is stuck.',
    c: [
      {
        l: 'Send them every invoice, delivery proof and explanation today',
        odds: 0.7,
        win: { fx: { cashPct: 4 }, t: 'Five days later the hold lifts, with a 10% rolling reserve for three months.' },
        lose: {
          fx: { cashPct: -6, hype: -4 },
          t: 'They keep a reserve for six months. You switch customers to bank transfers in the meantime.',
        },
      },
      {
        l: 'Open a new account under another company name',
        odds: 0.3,
        win: { fx: { cashPct: 2 }, t: 'Payments flow again the same day. You hope nobody connects the two.' },
        lose: { fx: { hype: -10, cashPct: -8 }, t: 'They find the link within a week and close both accounts. Now nobody wants to take you on.' },
      },
      {
        l: 'Switch on a second, backup payment provider and contest each chargeback',
        fx: { cashPct: -1, morale: 2 },
        t: 'Payments flow again within a day, and you win most of the disputes.',
      },
    ],
    learn:
      'Payment providers hold money as a risk decision, usually after sudden spikes, refunds or chargebacks. Held funds are frozen, not lost, and are often kept for up to 180 days. Founders respond fast with documents, warn the provider before big promotions, keep a backup provider, and never open a second account under another name.',
  },
  {
    id: 'p_payroll',
    when: () => S.mi >= 4 && S.goal < 3 && (!S.clim || runwayM() < 6),
    title: () => 'Payroll is in three days and you are short',
    lines: [
      ['you', 'A customer payment slipped. We are short by about a month of salaries.'],
      ['amma', 'Do not do anything foolish. People have families.'],
    ],
    text: 'Eight people are expecting to be paid on Friday.',
    c: [
      {
        l: 'Tell the team the truth and pay in two parts',
        fx: { morale: -4 },
        t: 'Nobody quits. Two people offer to wait longer. Trust is a balance you just drew from.',
      },
      {
        l: 'Take a short-term loan against your company card',
        fx: { cashPct: 5, morale: 2 },
        flag: { debt: 1 },
        later: 'cardLoanInterest',
        t: 'Salaries go out on time. The interest is ugly.',
      },
      {
        l: 'Delay the tax payment instead',
        odds: 0.4,
        win: { fx: { morale: 2 }, t: 'You catch up next month. Nobody noticed.' },
        lose: {
          fx: { cashPct: -6, hype: -3 },
          t: 'Interest and a penalty notice arrive. Tax departments always notice.',
        },
      },
    ],
    learn:
      'Missing payroll is one of the fastest ways to lose a team. Founders keep at least a month of salaries untouched, warn people early when it is tight, and never borrow from money owed to the government: unpaid taxes and employee deductions bring penalties and, in many countries, personal liability for directors.',
  },
  {
    id: 'p_cloud',
    grp: 'tech',
    when: () => S.mi >= 6,
    title: () => "This month's cloud bill is four times normal",
    lines: [
      ['priya', 'Someone left a test cluster running for three weeks. And our database is on the most expensive plan.'],
    ],
    text: 'The bill is bigger than your rent.',
    c: [
      {
        l: 'Ask the cloud provider for a one-time credit and set budget alerts',
        odds: 0.6,
        win: { fx: { cashPct: 2 }, t: 'They refund half and you set alerts on every account.' },
        lose: { fx: { cashPct: -3 }, t: 'No refund this time. The alerts are set, though.' },
      },
      {
        l: 'Spend a week cutting costs: right-size servers, commit for a year',
        fx: { opsPct: -10, morale: -2 },
        t: 'Your server bill drops by 40% for good, about a tenth of your running costs.',
      },
      { l: 'Pay it and move on', fx: { cashPct: -4 }, t: 'Next month it happens again.' },
    ],
    learn:
      'Cloud costs are a classic early surprise. Founders set budget alerts from day one, tag every resource with an owner, shut down unused test machines automatically, and once usage is stable, commit to one- or three-year plans that cost far less. Startup credit programmes from the big cloud providers also help in the first year or two.',
  },
  {
    id: 'p_cac',
    when: () => S.mi >= 8,
    title: () => 'Ads stopped working',
    lines: [
      [
        'priya',
        'Our cost to win a customer through ads has doubled in two months. Everyone is bidding on the same keywords.',
      ],
      ['kabir', 'Ads are a tax. We pay it gladly. Do you?'],
    ],
    text: 'You spend more on ads to win a customer than they spend with you in their first year.',
    c: [
      {
        l: 'Cut ads by half and start a referral programme',
        fx: { hype: -4, usersPct: 4, budgetPct: -50 },
        t: 'Growth slows for a month, then customers start bringing friends.',
      },
      {
        l: 'Keep spending, growth matters most',
        fx: { cashPct: -6, usersPct: 5 },
        t: 'The chart looks great. The bank balance does not.',
      },
      {
        l: 'Start writing useful guides and posting every day',
        fx: { morale: -2, hype: 4 },
        t: 'Slow, free and it compounds. Three months later, search brings a steady stream.',
      },
    ],
    learn:
      'Founders watch customer acquisition cost against how much a customer is worth over time. When paid ads get expensive, they shift to channels that compound: referrals, content and search, partnerships and community, and keep paid ads for what is still profitable.',
  },

  /* suppliers and operations (physical products) */
  {
    id: 'p_moq',
    grp: 'goods',
    when: () => S.mi >= 3,
    title: () => 'The factory wants an order ten times bigger',
    lines: [
      ['you', 'We need 1,000 units. They will not start a run under 10,000.'],
      ['meera', 'Ask them why. Usually it is one part that sets the minimum, not the whole product.'],
    ],
    text: 'A 10,000-unit order would take most of your cash and sit in a warehouse for a year.',
    c: [
      {
        l: 'Ask which part sets the minimum and swap it for a stock part',
        odds: 0.65,
        win: {
          fx: { cashPct: -2 },
          t: 'The custom bottle was the problem. A standard bottle with your label drops the minimum to 2,000.',
        },
        lose: { fx: { cashPct: -5 }, t: 'No luck. You pay a premium for a smaller run.' },
      },
      {
        l: 'Pay 20% more per unit for a small run',
        fx: { cashPct: -3, usersPct: -1 },
        t: 'Thinner margins, but you are not stuck with a mountain of stock.',
      },
      {
        l: 'Order the full 10,000',
        fx: { cashPct: -14, morale: -2, usersPct: 4 },
        flag: { overstock: 1 },
        t: 'Unit cost is great. Your warehouse is full and your bank account is not.',
      },
    ],
    learn:
      'Minimum order quantities (MOQs) are usually set by one bottleneck part or material. Founders ask which part sets the minimum, use stock components, launch with fewer variants, pay a little more per unit for small first runs, or share a production run with other small brands.',
  },
  {
    id: 'p_single',
    grp: 'goods',
    when: () => S.mi >= 7,
    title: () => 'Your only supplier just shut down',
    lines: [
      ['priya', 'The factory that makes everything for us closed. Owner had health problems. No warning.'],
      ['you', 'How much stock do we have?'],
      ['priya', 'Five weeks.'],
    ],
    text: 'Every product you sell comes from one place, and that place is gone.',
    c: [
      {
        l: 'Fly out, visit three factories this week, pick one with samples',
        fx: { cashPct: -4, morale: -2 },
        flag: { dual: 1 },
        t: 'Exhausting, but you find a good one, and a backup.',
      },
      {
        l: 'Use a sourcing agent to find a replacement',
        fx: { cashPct: -3, usersPct: -2 },
        t: 'Faster than doing it yourself. The first batch has small quality issues.',
      },
      {
        l: 'Pause sales until you find someone',
        fx: { usersPct: -8, hype: -6 },
        t: 'Customers move to rivals while you search.',
      },
    ],
    learn:
      'Relying on one supplier is one of the biggest risks for product companies. Founders qualify a second supplier early (even if they give it only a small share of orders), keep a few weeks of safety stock, and put notice periods and transition help in supplier contracts.',
  },
  {
    id: 'p_recipe',
    grp: 'goods',
    when: () => S.mi >= 9,
    title: () => 'Your manufacturer is selling your product under another name',
    lines: [
      ['kabir', 'Funny thing: our new private label product tastes exactly like yours. Same factory, I think.'],
      ['you', 'That is our formula.'],
    ],
    text: 'Your contract never said who owns the recipe or the moulds.',
    c: [
      {
        l: 'Get a lawyer, demand they stop, and fix the contract',
        odds: 0.55,
        win: { fx: { cashPct: -3, hype: 4 }, t: 'They stop, and sign a new contract that says you own the formula.' },
        lose: {
          fx: { cashPct: -5, hype: -4 },
          t: 'Without a clause that says you own it, there is little you can do. You switch factories.',
        },
      },
      {
        l: 'Move production and tweak the formula',
        fx: { cashPct: -5, morale: -2 },
        t: 'A painful move. This time the contract has an ownership and no-compete clause.',
      },
    ],
    learn:
      'Founders sign non-disclosure and manufacturing agreements before sharing a recipe or design, stating that the formula, moulds and tooling belong to the brand and cannot be sold to others. Splitting production of key ingredients across suppliers also makes copying harder.',
  },
  {
    id: 'p_port',
    grp: 'goods',
    when: () => S.mi >= 8,
    title: () => 'Your shipment is stuck at the port',
    lines: [
      ['you', 'Customs is holding our container. They say the product code on the paperwork is wrong.'],
      ['priya', 'Every day it sits there, we pay storage fees. And the big sale starts in ten days.'],
    ],
    text: 'A wrong code on one form has frozen three months of stock.',
    c: [
      {
        l: 'Hire a licensed customs broker today',
        fx: { cashPct: -2 },
        t: 'They fix the paperwork in four days. You use them for every shipment now.',
      },
      {
        l: 'Fix the forms yourself',
        odds: 0.45,
        win: { fx: { morale: 2 }, t: 'It takes a week, but it clears.' },
        lose: { fx: { cashPct: -5, usersPct: -4 }, t: 'Two more rejections. You miss the sale.' },
      },
      {
        l: 'Air-freight a small emergency batch',
        fx: { cashPct: -6, hype: 2 },
        t: 'Expensive, but you have stock for the sale.',
      },
    ],
    learn:
      'Imports get held for small paperwork mistakes: the wrong product classification code, a missing certificate, or a value that does not match the invoice. Most growing brands use a licensed customs broker, check product codes before shipping, and keep buffer stock ahead of big sales.',
  },
  /* cash on delivery is a big share of online orders in India, the UAE and Nigeria; in the US, UK and Singapore almost everyone pays up front */
  {
    id: 'p_returns',
    grp: 'goods',
    cty: ['in', 'ae', 'ng'],
    when: () => S.mi >= 6,
    title: () => 'A third of orders are coming back',
    lines: [
      [
        'priya',
        'Cash-on-delivery orders are coming back unopened. People order on impulse and refuse at the door. We pay shipping both ways.',
      ],
    ],
    text: 'Returns are eating your whole margin on delivery orders.',
    c: [
      {
        l: 'Confirm every cash order by phone or message first',
        fx: { usersPct: -2, cashPct: 2 },
        t: 'Returns drop by half. A few impulse buyers never confirm.',
      },
      {
        l: 'Offer a small discount for paying online up front',
        fx: { cashPct: 1, usersPct: -1 },
        t: 'Most customers switch to prepaid. Returns fall sharply.',
      },
      { l: 'Stop offering cash on delivery', fx: { usersPct: -6, cashPct: 6 }, t: 'Returns vanish, along with some customers.' },
    ],
    learn:
      'Rejected deliveries and returns quietly destroy margins for online brands. Founders confirm orders before shipping, nudge people to pay up front with small discounts, block repeat refusers, and make product pages and sizing clear so fewer people change their mind.',
  },
  {
    id: 'p_peak',
    grp: 'goods',
    when: () => S.mi >= 10,
    title: () => 'You will sell out before the big sale',
    lines: [['priya', 'Pre-orders are three times what we planned. We will run out in the first week of the season.']],
    text: 'The factory needs six weeks for a new batch. The season lasts five.',
    c: [
      {
        l: 'Pay the factory extra to jump the queue',
        fx: { cashPct: -6, usersPct: 8 },
        t: 'Stock arrives just in time. A very good season.',
      },
      {
        l: 'Take pre-orders with a clear ship date',
        fx: { hype: 4, usersPct: 4 },
        t: 'Most customers happily wait. A few cancel.',
      },
      { l: 'Raise prices to slow demand', fx: { cashPct: 4, hype: -4 }, t: 'Margins up, some goodwill down.' },
    ],
    learn:
      'Running out of stock in peak season loses sales and pushes customers to rivals. Founders forecast from past seasons, lock in factory capacity months ahead, and when demand still beats supply, take honest pre-orders with clear dates rather than overselling.',
  },

  /* people */
  {
    id: 'p_vest',
    when: () => S.flags && S.flags.priya === 'cofounder' && S.mi >= 5,
    cause: () => 'you and your co-founder started on a handshake, and investors want who-owns-what in writing',
    title: () => 'You never signed a co-founder agreement',
    lines: [
      [
        'rohan',
        'Before we invest: who owns what, and what happens if one of you leaves next month? Show me the vesting.',
      ],
      ['priya', 'We agreed on a handshake.'],
    ],
    text: 'Investors will not wire money until ownership is in writing.',
    c: [
      {
        l: 'Sign standard four-year vesting with a one-year cliff',
        fx: { morale: -3, hype: 4 },
        t: 'An awkward conversation. Your co-founder wonders why you need it in writing. The round moves forward.',
      },
      { l: 'Keep the handshake', fx: { hype: -8, morale: 2 }, t: 'Your co-founder is glad you trust them. The investor passes: "Come back when it is in writing."' },
    ],
    learn:
      'Most investors expect founder shares to vest over about four years, with a one-year cliff, so a founder who leaves early does not walk away with a big stake. Founders put this, plus who owns the code and brand, in writing before the first outside money comes in.',
  },
  {
    id: 'p_bus',
    grp: 'tech',
    when: () => S.mi >= 7 && !S.listed && heads() + (S.team || 0) <= 30,
    /* "our first engineer" holding every password: a young company, not one with an IT team */ title: () =>
      'The only person with the passwords quit',
    lines: [
      [
        'priya',
        'Our first engineer left. He set up the servers, the domain and the payment account. On his own email.',
      ],
    ],
    text: 'Nobody else can log in to half of your company.',
    c: [
      {
        l: 'Ask him nicely to hand everything over, and pay him for a day',
        odds: 0.8,
        win: {
          fx: { cashPct: -1 },
          t: 'He spends a day transferring it all. You move everything to company accounts.',
        },
        lose: { fx: { cashPct: -4, morale: -6 }, t: 'He ignores you. Recovery takes three weeks and a lawyer.' },
      },
      {
        l: 'Recover every account through the providers yourself',
        fx: { morale: -6, hype: -2 },
        t: 'Two weeks of support tickets and ID checks. Lesson learned.',
      },
    ],
    learn:
      'A "bus factor" of one is common in young startups. Founders keep every account in company-owned email, use a shared password manager, turn on two-factor login, and write down how the servers, domain and payments are set up.',
  },
  {
    id: 'p_misclass',
    when: () => S.mi >= 9 && heads() >= 6,
    /* only once there are enough people for the question to come up */ title: () =>
      'Your "freelancers" are really employees',
    lines: [
      [
        'meera',
        'You have six people working full-time for you, on your laptops, on your hours, and they are all on freelance contracts. Regulators call that an employee.',
      ],
    ],
    text: 'A former contractor has filed a complaint asking for benefits.',
    c: [
      {
        l: 'Convert them to proper employees',
        fx: { cashPct: -5, morale: 10 },
        t: 'Payroll costs rise. People feel like they belong.',
      },
      {
        l: 'Settle this one case and keep the rest',
        odds: 0.5,
        win: { fx: { cashPct: -2 }, t: 'It goes quiet.' },
        lose: { fx: { cashPct: -8, hype: -6 }, t: 'An inspection finds the rest. Back pay, penalties and a bad week.' },
      },
    ],
    learn:
      'Treating full-time workers as freelancers to save on taxes and benefits is a common and costly mistake. If someone works set hours, with your equipment and under your direction, most countries treat them as an employee. Founders get this right early, because back pay and penalties grow over time.',
  },
  {
    id: 'p_fraud',
    when: () => S.mi >= 12,
    title: () => 'Money is missing from the accounts',
    lines: [
      ['priya', 'Our accountant noticed small payments to a vendor nobody has heard of. Every month for a year.'],
    ],
    text: 'One person approved and paid their own invoices.',
    c: [
      {
        l: 'Investigate quietly, then report it and change controls',
        fx: { cashPct: -3, morale: -4 },
        t: 'You recover part of it. From now on, nobody approves and pays the same bill.',
      },
      {
        l: 'Confront the person and let them resign',
        fx: { cashPct: -5 },
        t: 'Quick and quiet. You never find out how much was taken.',
      },
    ],
    learn:
      'Small companies are most exposed to internal fraud because one person often does everything. Founders split duties (the person who approves a payment is not the one who makes it), set approval limits, review the bank statement every month, and get an outside accountant to check the books.',
  },

  /* legal and brand */
  {
    id: 'p_tm',
    when: () => S.mi >= 8,
    title: () => 'Someone else owns your brand name',
    lines: [
      [
        'rohan',
        'A company in another city registered your name as a trademark years ago. They have sent a notice: stop using it in 30 days.',
      ],
    ],
    text: 'Your logo, domain and packaging all carry the name.',
    c: [
      {
        l: 'Offer to buy the trademark from them',
        odds: 0.55,
        win: { fx: { cashPct: -4 }, t: 'They sell. The name is finally yours.' },
        lose: { fx: { cashPct: -2, hype: -4 }, t: 'They refuse. You plan a rebrand.' },
      },
      {
        l: () => (S.goal >= 3 ? 'Rebrand the whole company' : 'Rebrand now, while you are still small'),
        fx: { cashPct: -4, hype: -6, morale: -2 },
        t: 'A painful month. The new name is yours from day one.',
      },
      {
        l: 'Ignore the notice',
        fx: { morale: -1 },
        pro: ['you keep the name everyone knows'],
        con: ['they can take you to court'],
        later: 'nameCourt',
        t: 'The letter goes into a drawer. The name stays on the door for now.',
      },
    ],
    learn:
      'Founders search trademark databases before picking a name and file their own trademark early, in every class they sell in. A company that simply uses a name first may lose to one that registered it, so checking before spending on branding saves a painful rebrand.',
  },
  {
    id: 'p_lease',
    when: () => S.goal >= 1 && S.mi >= 10,
    title: () => 'Your landlord wants you out',
    lines: [
      ['you', 'The landlord found a tenant who will pay 40% more. He says we have 30 days.'],
      ['priya', 'Did we ever sign a real lease?'],
    ],
    text: 'Your whole team works from this office.',
    c: [
      {
        l: 'Check the lease, then negotiate notice and moving costs',
        odds: 0.6,
        win: { fx: { cashPct: 2 }, t: "The lease gives you three months' notice. He pays part of your moving costs." },
        lose: { fx: { cashPct: -3, morale: -4 }, t: 'The lease was weak. You move in a rush.' },
      },
      {
        l: 'Move to a flexible co-working space',
        fx: { cashPct: -2, morale: 2 },
        t: 'Slightly pricier, but no more landlord surprises.',
      },
      { l: 'Go remote for a while', fx: { cashPct: 3, morale: -6 }, t: 'Cheaper. The team misses the whiteboard.' },
    ],
    learn:
      'Startups often sign weak office agreements. Founders read the notice period, lock-in, rent escalation and deposit terms before signing, register the lease where the law requires it, and keep co-working as a flexible option until headcount is stable.',
  },
  {
    id: 'p_review',
    when: () => S.mi >= 8,
    title: () => 'A wave of one-star reviews overnight',
    lines: [
      ['priya', 'Forty one-star reviews in two hours. Same wording, new accounts. Looks coordinated.'],
      ['kabir', 'Reviews are brutal these days. Not that I would know.'],
    ],
    text: 'Your rating dropped from 4.6 to 3.9 in one night.',
    c: [
      {
        l: 'Report them to the platform with evidence',
        odds: 0.7,
        win: { fx: { hype: 2 }, t: 'The platform removes them within a week.' },
        lose: { fx: { hype: -4 }, t: 'Only half are removed.' },
      },
      {
        l: 'Ask happy customers to post honest reviews',
        fx: { hype: 4, morale: 2 },
        t: 'Real reviews flood in. Your rating recovers.',
      },
      {
        l: 'Post fake five-star reviews to balance it',
        odds: 0.4,
        win: { fx: { hype: 6 }, t: 'Your rating jumps back overnight. Nobody notices, this time.' },
        lose: { fx: { hype: -14 }, t: 'The platform catches it and labels your page. Far worse than before.' },
      },
    ],
    learn:
      'Coordinated fake reviews happen. Founders collect evidence (timestamps, repeated wording, new accounts) and report them to the platform, respond calmly in public, and ask real customers for reviews. Posting fake reviews yourself can get you delisted and, in many countries, fined.',
  },

  /* growth and dependence */
  {
    id: 'p_platform',
    when: () => S.mi >= 9,
    title: () => 'A big platform changed its rules overnight',
    build: () =>
      sec().grp === 'goods'
        ? {
            title: 'The marketplace suspended your listings',
            lines: [
              [
                'priya',
                'The marketplace suspended our listings for a "policy issue". Sixty percent of our sales come from there.',
              ],
            ],
            text: 'No clear reason, no human to call.',
          }
        : {
            title: 'The app store rejected your update',
            lines: [
              [
                'priya',
                'The app store rejected our update and gave us 14 days to change how we take payments. Their cut would be 30%.',
              ],
            ],
            text: 'Most of your customers use the app.',
          },
    c: [
      {
        l: 'Appeal with a clear, documented response',
        odds: 0.65,
        win: { fx: { hype: 2 }, t: 'Reinstated in eight days. You read every policy update now.' },
        lose: { fx: { usersPct: -8, cashPct: -3 }, t: 'Three weeks offline. A hard lesson in dependence.' },
      },
      {
        l: 'Push customers to your own website and app',
        fx: { usersPct: -3, morale: 2 },
        flag: { direct: 1 },
        t: 'Slow at first. Within months, a third of sales are yours, with no middleman.',
      },
      { l: 'Accept their terms', fx: { cashPct: -4 }, t: 'Back online quickly. Your margins shrink for good.' },
    ],
    learn:
      'When most of your sales come through one platform, its rules are your rules. Founders build a direct channel (their own site, app, email list), keep records ready for appeals, and spread sales across several channels so one decision cannot shut them down.',
  },
  {
    id: 'p_distrib',
    grp: 'goods',
    when: () => S.mi >= 11,
    title: () => 'A big distributor wants a bigger cut',
    lines: [
      [
        'you',
        'Our distributor covers 400 stores. He wants 8% more margin, 60-day credit, and to be our only distributor in the region.',
      ],
    ],
    text: 'Saying no means losing those stores. Saying yes means every sale earns less.',
    c: [
      {
        l: 'Agree for one year, with sales targets he must hit',
        odds: 0.6,
        win: { fx: { usersPct: 8 }, t: 'He hits the targets. Both of you win.' },
        lose: { fx: { cashPct: -4 }, t: 'He misses them and you are locked in for a year.' },
      },
      {
        l: 'Sign a second distributor for half the region',
        fx: { morale: -2, usersPct: 4 },
        t: 'He is annoyed, then competes harder.',
      },
      {
        l: 'Sell direct to the top 50 stores yourself',
        fx: { cashPct: -3, morale: -4, usersPct: 15 },
        t: 'More work, better margins, and you learn your customers.',
      },
    ],
    learn:
      'Distributors bring reach but take margin and control. Founders tie exclusivity to clear targets and time limits, avoid giving one partner all their access to customers, and know exactly how much margin they can give before the product stops making money.',
  },
];

/* An event fits the company's size: no choice may cost more than the company could plausibly find
   (half of its cash plus three months of revenue), so a two-person startup never faces a ₹45 lakh bill. */
export const fits = (e: any) => {
  if (!S.clim) return true;
  const room = Math.max(200000, Math.max(0, S.cash) * 0.5 + mrr() * 3);
  const cost = (c: any) => {
    const f = c && (c.fx || (c.lose && c.lose.fx) || {});
    return Math.max(0, -(f.cash || 0));
  };
  return !(e.c || []).some((c: any) => cost(c) > room);
};
/* Families of similar events (breaches, late payers, poaching, landlords, tax letters): one per family every ten months. */
const FAM: any[] = [
  ['batch', /\b(bad|faulty|defective) batch|batch (shipped|went out) with a defect|batch records/i],
  ['moq', /minimum order|order ten times bigger/i],
  ['fraud', /money is missing/i],
  ['breach', /breach|data is exposed|customer data|public bucket|leak/i],
  ['latepay', /paying late|late paying|not paid in|days overdue|days late/i],
  ['poach', /poach|triple pay|more salary|bigger title/i],
  ['lease', /lease is up|landlord/i],
  ['taxq', /tax office|GST notice|tax survey|income tax/i],
];
const famOf = (e: any) => {
  let ti = e.title;
  if (typeof ti === 'function') {
    try {
      ti = ti(sec());
    } catch (x) {
      ti = '';
    }
  }
  const t = `${ti || ''} ${typeof e.text === 'string' ? e.text : ''} ${Array.isArray(e.lines) ? e.lines.map((l: any) => l[1]).join(' ') : ''}`;
  const f = FAM.find((x) => x[1].test(t));
  return f ? f[0] : '';
};
/* most families need 10 months between them; a few stories feel repetitive even then */
const FAMGAP: any = { batch: 48, moq: 48, fraud: 60 };
export const famOK = (e: any) => {
  const f = famOf(e);
  return !f || !S.famAt || (S.mi || 0) - (S.famAt[f] ?? -99) >= (FAMGAP[f] || 10);
};
export const famMark = (e: any) => {
  const f = famOf(e);
  if (f) (S.famAt = S.famAt || {})[f] = S.mi || 0;
};
/* Family scenes are off: players found parents and home life a distraction from running the company. Arcs named for
   family never start, and a parent's line is dropped from any other scene. */
export const FAM_ARCS = ['Family', 'Home'],
  FAM_WHO = ['amma', 'dad'];
export const noFam = (L: any) => (Array.isArray(L) ? L.filter((l: any) => !FAM_WHO.includes(l && l[0])) : L);
export function arcDue() {
  const seen = S.arcSeen || [],
    ar = ARCH();
  return (ARCS as any[]).concat(PROBLEMS, STORY, TWA).filter((e) => {
    if (seen.includes(e.id)) return false;
    if (e.arc && FAM_ARCS.includes(e.arc[0])) return false;
    if ((!e.arc || e.arc[1] === 1) && !famOK(e)) return false;
    if (!indOK(e)) return false;
    if (e.grp && e.grp !== sec().grp) return false;
    if (e.arch && (Array.isArray(e.arch) ? !e.arch.includes(ar) : e.arch !== ar)) return false;
    try {
      return e.when();
    } catch (x) {
      return false;
    }
  });
}
export function arcEvent(e: any) {
  (S.arcSeen = S.arcSeen || []).push(e.id);
  famMark(e);
  const b = e.build ? e.build() : {};
  const val = (v: any) => (typeof v === 'function' ? v() : v);
  const c = (b.c || e.c).map((ch: any) => ({ ...ch, l: val(ch.l), odds: val(ch.odds) }));
  return {
    title: b.title || (typeof e.title === 'function' ? e.title(sec()) : e.title),
    text: b.text ?? e.text,
    lines: noFam(b.lines || e.lines),
    arc: e.arc ? { name: e.arc[0], step: e.arc[1], of: e.arc[2] } : null,
    learn: e.learn || '',
    c,
  };
}
function arcInfo(state: any) {
  const sv = S;
  setS(state);
  try {
    return (S.arcSeen || []).length;
  } finally {
    setS(sv);
  }
}

export function setFlags(f: any) {
  S.flags = S.flags || {};
  Object.assign(S.flags, f);
  for (const k in f) S.flags[k + 'At'] = S.mi || 0;
}
