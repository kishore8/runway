// Before launch: building something people want, on savings, with family watching.
import type { Story } from './schema.ts';

export const GARAGE: Story[] = [
  {
    id: 'g_talk_first', kind: 'product', when: { launched: false, mi: [1, 4] },
    title: 'Build first, or talk to customers first?',
    text: 'You have a list of features in your head and a free weekend. You also have the numbers of twenty {units} who might use it.',
    learn: 'Most first products fail because nobody needed them, not because they were badly built. Ten honest conversations save months of code.',
    choices: [
      { label: 'Call all twenty before writing code', fx: { quality: 6 }, after: 'Fourteen pick up. Nine describe the same headache, and it is not the one you planned to solve. You rewrite the plan.', hb: { curious: 1, reply: 0.8 } },
      { label: 'Build the first version this weekend', fx: { quality: 3 }, after: 'It works. When you show it around, people say "nice" in the voice that means no.', hb: { curious: 0.2, craft: 0.7 } },
    ],
  },
  {
    id: 'g_family_dinner', kind: 'life', when: { launched: false, mi: [2, 8] },
    title: 'Sunday dinner',
    lines: [['amma', 'Sharma aunty\'s son just got promoted. They asked what you are doing these days.'], ['you', 'Building a company, Amma.'], ['amma', 'I told them you are "consulting".']],
    text: 'She is not angry. She is scared for you, and she has no words for what you are doing.',
    learn: 'Founders who explain the plan and the deadline to family get support instead of worry. Silence reads as trouble.',
    choices: [
      { label: 'Show her the plan, the savings and a date to decide', fx: { morale: 6 }, after: 'She asks two sharp questions about cash. Then she asks if she can tell Sharma aunty the name of the company.', hb: { promise: 1 }, flag: { amma: 'told' } },
      { label: 'Change the subject', fx: { morale: -3 }, after: 'Dessert is quiet. She sends you a job posting on WhatsApp the next morning.', flag: { amma: 'worried' } },
    ],
  },
  {
    id: 'g_cheap_freelance', kind: 'money', when: { launched: false, mi: [3, 12], runway: [0, 10] },
    title: 'A freelance project, paid well',
    text: 'An old client needs an app built in six weeks. The money would cover four months of living costs. It would also stop your own product for six weeks.',
    learn: 'Side income buys time, but founders underestimate how much focus it costs. Take it only if it buys more months than it takes.',
    choices: [
      { label: 'Take it, and protect two evenings a week for your product', fx: { cash: 180_000, quality: -4 }, after: 'The money lands. The two evenings become one, then none. Your product waits.', hb: { buffer: 1, gamble: 0 } },
      { label: 'Say no and keep building', fx: { quality: 3 }, after: 'You cut your own costs instead. Rice, dal and focus.', hb: { buffer: 0.3, craft: 0.8 } },
    ],
  },
  {
    id: 'g_name', kind: 'product', when: { launched: false, registered: false, mi: [1, 6] },
    title: 'Someone already uses a name like yours',
    text: 'A small company in Pune has a name one letter away from {co}. Your CA says the trademark office may object.',
    learn: 'Check trademarks before you print anything. Renaming later costs far more than renaming now.',
    choices: [
      { label: 'File a trademark search and adjust the name if needed', fx: { cash: -12_000 }, after: 'The search says you are safe in your class. You file. Boring paperwork, done early.', hb: { buffer: 0.7 } },
      { label: 'Ignore it, nobody will notice', fx: {}, odds: 0.7, fail: { cash: -150_000, hype: -4 }, after: 'Nobody notices. For now.', failAfter: 'A legal notice arrives a year later. Rebranding costs you money and the little brand you had built.', hb: { gamble: 1 } },
    ],
  },
  {
    id: 'g_first_demo', kind: 'product', when: { launched: false, quality: [15, 100] },
    title: 'Your first real demo',
    lines: [['customer', 'Can it also do invoices? And reminders? And can my nephew use it on his phone?']],
    text: 'A potential customer loved it, then listed eleven features they would need before paying.',
    learn: 'Early customers ask for everything. The skill is finding the one thing that would make them pay now.',
    choices: [
      { label: 'Ask: "Which one would make you pay this month?"', fx: { quality: 5 }, after: 'After a long pause: reminders. You build reminders in a week, and they pay.', hb: { curious: 0.8, craft: 0.8 } },
      { label: 'Promise all of it', fx: { quality: -2, morale: -3 }, after: 'You now have a roadmap written by one customer. Your evenings are gone.', hb: { promise: 0.2, reply: 1 } },
    ],
  },
  {
    id: 'g_launch_fear', kind: 'product', when: { launched: false, quality: [25, 100], mi: [4, 40] },
    title: 'It is ready enough. You keep polishing.',
    text: 'The product works. You keep finding one more thing to fix before anyone sees it.',
    learn: 'If you are not a little embarrassed by your first launch, you launched too late. Real customers teach faster than polish.',
    choices: [
      { label: 'Set a launch date for this month and tell ten people', fx: { quality: 2, morale: 4 }, after: 'A public date, and suddenly the list of must-fix items is three, not thirty.', hb: { gamble: 0.6, promise: 0.8 }, flag: { launchDate: 'set' } },
      { label: 'One more month of polish', fx: { quality: 4, burnM: -0.5 }, after: 'It is a little better. Nobody has used it yet.', hb: { gamble: 0, craft: 1 } },
    ],
  },
  {
    id: 'g_lonely', kind: 'life', when: { launched: false, cofounder: false, mi: [4, 14] },
    title: 'Nobody to argue with',
    text: 'You make every decision alone. Some days that is freedom. Most days you wonder if you are fooling yourself.',
    learn: 'Solo founders do better with a small group of people who will tell them the truth. An advisor costs a little equity; blind spots cost the company.',
    choices: [
      { label: 'Find two founders who are one step ahead, and meet monthly', fx: { morale: 6, quality: 2 }, after: 'Your first meeting runs three hours. You leave with one hard question you had been avoiding.', hb: { curious: 1 }, flag: { circle: 'yes' } },
      { label: 'Push through on your own', fx: { morale: -4 }, after: 'You get used to it. That is not the same as being fine.', flag: { circle: 'no' } },
    ],
  },
  {
    id: 'g_parents_money', kind: 'money', when: { launched: false, runway: [0, 4], origin: ['laidoff', 'student', 'quit', 'returnee', 'serial'] },
    title: 'Appa offers his retirement savings',
    lines: [['amma', 'Your father wants to give you three lakh. He made me promise not to tell you it is from his PF.']],
    text: 'It would keep you going. It is also money they cannot earn back.',
    learn: 'Money from family carries more than money. Treat it like an investment with clear terms, or do not take it.',
    choices: [
      { label: 'Take it, write it down as a loan with a date', fx: { cash: 300_000, morale: -2 }, after: 'You write the terms on one page and sign it. Appa laughs and puts it in his cupboard. You will remember it every month.', hb: { gamble: 0.7, promise: 1 }, flag: { familyLoan: 'yes' } },
      { label: 'Thank them and say no', fx: { morale: 3 }, after: 'You find another month of savings by moving back home. It is crowded. It is cheaper.', hb: { buffer: 0.7 }, flag: { familyLoan: 'no' } },
    ],
  },
  {
    id: 'g_copycat_idea', kind: 'rival', when: { launched: false, mi: [3, 12] },
    title: 'A funded startup announced your idea',
    text: '{rival} raised money for almost exactly what you are building. The news is everywhere on LinkedIn.',
    learn: 'Competitors with funding prove there is a market. You win by being sharper on one thing they will not do, not by matching them.',
    choices: [
      { label: 'Find the customers they will ignore, and own them', fx: { quality: 4, rival: -0.03 }, after: 'They are going after big {units}. You go after small ones they will never call back.', hb: { curious: 1, craft: 0.7 } },
      { label: 'Rush to launch before them', fx: { quality: -5, hype: 4 }, after: 'You launch half-finished. You are first. You are also buggy.', hb: { gamble: 1, craft: 0 } },
    ],
  },
  {
    id: 'g_equity_friend', kind: 'people', when: { launched: false, registered: true, mi: [3, 18] },
    title: 'A friend wants to help for equity',
    lines: [['bobby', 'I can do your marketing on weekends. Give me 10% and we are partners.']],
    text: 'Bobby is enthusiastic and has a full-time job at a bank.',
    learn: 'Equity is the most expensive thing you own. Give it with vesting, for full-time commitment, never for weekend help.',
    choices: [
      { label: 'Offer 1% with four-year vesting, if he goes full time', fx: {}, after: 'He thinks about it and says not now. You stay friends, and you still own your company.', hb: { promise: 0.8 } },
      { label: 'Give him the 10%', fx: { own: -0.1, hype: 2 }, after: 'He posts about "his startup" on LinkedIn. Two months later his weekends are busy again.', hb: { gamble: 0.8 }, flag: { bobby: 'partner' } },
    ],
  },
  {
    id: 'g_health', kind: 'life', when: { launched: false, mi: [6, 30], morale: [0, 60] },
    title: 'Your back hurts every morning',
    text: 'Fourteen-hour days on a plastic chair, no exercise, dinner at midnight.',
    learn: 'Founders are the company\'s scarcest resource. Sleep, movement and one day off a week are part of the job, not a reward for it.',
    choices: [
      { label: 'Buy a proper chair and walk every morning', fx: { cash: -18_000, morale: 8 }, after: 'You lose an hour a day and gain two. The ideas come on the walks.', hb: { care: 0.8 } },
      { label: 'Ignore it until launch', fx: { morale: -6 }, after: 'You promise yourself a break after launch. Founders say that a lot.', hb: { care: 0.2 } },
    ],
  },
];
