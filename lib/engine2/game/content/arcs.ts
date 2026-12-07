// Story arcs: what you chose earlier comes back. Steps are gated by story flags and time.
import type { Story } from './schema.ts';

export const ARCS: Story[] = [
  // ===== Co-founder: Ira Menon =====
  {
    id: 'ira1', arc: ['Two founders', 1, 4], kind: 'people', when: { cofounder: true, registered: true, flag: { split: null } },
    title: 'How do you split the company?',
    lines: [['ira', 'Before we get investors, we should write down who owns what. Fifty-fifty?'], ['you', 'It was my idea.'], ['ira', 'And it is my code.']],
    text: 'You are registering the company, and the lawyer needs numbers.',
    learn: 'Equal splits with vesting work when both founders commit fully. Unequal splits work when the reason is written down. Unvested splits break companies.',
    choices: [
      { label: 'Fifty-fifty, both vesting over four years', fx: { morale: 6 }, after: 'You both sign. Vesting means that if either of you leaves early, the company keeps the unvested half.', hb: { promise: 1, care: 0.8 }, flag: { split: 'equal' } },
      { label: 'Sixty-forty in your favour', fx: { morale: -4 }, after: 'Ira signs. She does not bring it up again, which is not the same as agreeing.', hb: { care: 0.3 }, flag: { split: 'mine' } },
    ],
  },
  {
    id: 'ira2', arc: ['Two founders', 2, 4], kind: 'people', when: { cofounder: true, launched: true, since: ['split', 4], flag: { roles: null } },
    title: 'Who decides?',
    lines: [['ira', 'You changed the roadmap in front of the team again.'], ['you', 'I talk to customers every day.'], ['ira', 'And I talk to the people building it. We need to decide who decides what.']],
    text: 'Co-founder fights are one of the most common reasons young companies die.',
    learn: 'Write down who owns which decisions while you still like each other.',
    choices: [
      { label: 'She owns product and engineering; you own customers and money', fx: { morale: 6, quality: 3 }, after: 'One page, two signatures. Standups get shorter.', hb: { promise: 0.8, care: 0.8 }, flag: { roles: 'split' } },
      { label: 'You are CEO. You keep the final call.', fx: { morale: -6 }, after: 'She says "fine". It does not sound fine.', hb: { care: 0.2 }, flag: { roles: 'you' } },
    ],
  },
  {
    id: 'ira3a', arc: ['Two founders', 3, 4], kind: 'people', when: { cofounder: true, since: ['roles', 6], flag: { roles: 'split', ira3: null } },
    title: 'Ira shipped something you would have killed',
    lines: [['ira', 'It is my call, remember? Look at the numbers before you say anything.']],
    text: 'A feature you thought was a distraction is now the most used screen in the product.',
    learn: 'Clear ownership means living with the other founder\'s calls, especially the ones that prove you wrong.',
    choices: [
      { label: 'Tell her, in front of the team, that she was right', fx: { morale: 10, quality: 4 }, after: 'The team will remember that for years.', hb: { care: 1, promise: 0.8 }, flag: { ira3: 'trust' } },
      { label: 'Say nothing; the numbers speak', fx: { quality: 4 }, after: 'The numbers speak. You do not.', flag: { ira3: 'quiet' } },
    ],
  },
  {
    id: 'ira3b', arc: ['Two founders', 3, 4], kind: 'people', when: { cofounder: true, since: ['roles', 5], flag: { roles: 'you', ira3: null } },
    title: 'Ira has stopped arguing',
    lines: [['sameer', 'Is Ira okay? She just says "fine" to everything now.']],
    text: 'She does what you decide. She has also stopped coming up with ideas.',
    learn: 'A co-founder who stops disagreeing has usually started leaving.',
    choices: [
      { label: 'Take her for a long walk and give real ownership back', fx: { morale: 6, quality: 3 }, after: 'It takes an hour before she says what she has been holding. You listen. You change the deal.', hb: { care: 1 }, flag: { ira3: 'repaired', roles: 'split' } },
      { label: 'Leave it; things are moving fine', fx: {}, after: 'Things are moving. She is moving too, slowly, out.', flag: { ira3: 'drifting' } },
    ],
  },
  {
    id: 'ira4', arc: ['Two founders', 4, 4], kind: 'people', when: { cofounder: true, since: ['ira3', 6], flag: { ira3: 'drifting', ira4: null } },
    title: 'Ira resigns',
    lines: [['ira', 'I have taken an offer. I will stay a month to hand over.']],
    text: 'She owns a large part of the company. Investors will ask what happened.',
    learn: 'Vesting exists for this moment. Without it, a departed founder can own a large part of a company she no longer builds.',
    choices: [
      { label: 'Part well: buy back unvested shares, keep her as an advisor', fx: { morale: -8, quality: -6, own: 0.05 }, after: 'You stay friends. She sends you two great engineers within a year.', hb: { care: 0.8, promise: 0.8 }, flag: { ira4: 'gone' } },
      { label: 'Fight over the shares', fx: { morale: -14, quality: -8, cash: -400_000 }, after: 'The lawyers win. Everyone else loses something.', hb: { care: 0 }, flag: { ira4: 'fought' } },
    ],
  },

  // ===== Angel: Zoya Sheikh =====
  {
    id: 'zoya1', arc: ['The angel', 1, 3], kind: 'money', when: { registered: true, mi: [4, 30], round: [0, 0], quality: [20, 100], flag: { zoya: null } },
    title: 'An angel heard about you',
    lines: [['zoya', 'I sold my company three years ago. I invest in founders who talk to customers more than they talk to investors. Coffee?']],
    text: 'Zoya is known for writing small cheques and making big introductions.',
    learn: 'Good angels give you more than money: introductions, pattern recognition, and someone to call at 2 am.',
    choices: [
      { label: 'Meet her, and show your real numbers', fx: { cash: 1_500_000, own: -0.05, hype: 4 }, odds: 0.65, fail: { morale: -2 }, after: 'She invests ₹15 lakh on the spot and sends three introductions before you reach home.', failAfter: '"Come back when you have twenty paying {units}," she says. She means it kindly.', hb: { promise: 1 }, flag: { zoya: 'met' } },
      { label: 'Not yet; you want to stay focused', fx: {}, after: 'She says the door is open.', flag: { zoya: 'later' } },
    ],
  },
  {
    id: 'zoya2', arc: ['The angel', 2, 3], kind: 'money', when: { since: ['zoya', 8], flag: { zoya: 'met', zoya2: null }, runway: [0, 6] },
    title: 'Zoya calls about your runway',
    lines: [['zoya', 'I saw your update. Six months is not a lot. What do you need from me?']],
    text: 'She reads every investor update you send, it turns out.',
    learn: 'Founders who send honest monthly updates get help when they need it. Investors cannot help with problems they do not know about.',
    choices: [
      { label: 'Ask for a bridge and two introductions', fx: { cash: 2_500_000, own: -0.04 }, after: 'She puts in more and makes the introductions herself.', hb: { reply: 0.6, promise: 0.8 }, flag: { zoya2: 'bridge' } },
      { label: 'Ask her to be blunt about what is wrong', fx: { quality: 4, morale: -2 }, after: 'She is blunt. It stings. She is right.', hb: { curious: 1 }, flag: { zoya2: 'advice' } },
    ],
  },
  {
    id: 'zoya3', arc: ['The angel', 3, 3], kind: 'money', when: { since: ['zoya', 18], flag: { zoya: 'met', zoya3: null }, round: [2, 9] },
    title: 'Zoya wants to sell her shares',
    lines: [['zoya', 'Your Series A investor offered to buy my stake. I would like to take some money off the table. Your call too.']],
    text: 'Secondary sales let early backers get paid before an exit.',
    learn: 'Letting early angels sell some shares in later rounds keeps the people who believed first on your side.',
    choices: [
      { label: 'Help her sell half', fx: { hype: 3 }, after: 'She sends you a handwritten note. She keeps half, and keeps showing up.', hb: { care: 0.8, promise: 1 }, flag: { zoya3: 'sold' } },
      { label: 'Ask her to hold', fx: {}, after: 'She holds. She is a little less quick to reply after that.', flag: { zoya3: 'held' } },
    ],
  },

  // ===== Rival: Kartik Rao =====
  {
    id: 'kartik1', arc: ['The rival', 1, 4], kind: 'rival', when: { launched: true, mi: [6, 40], flag: { kartik: null } },
    title: '{rival} launched a copy of your product',
    lines: [['kartik', 'Healthy competition, bro. May the best team win. Coffee sometime?']],
    text: 'Kartik Rao, a well-funded founder, launched something very close to yours. Even the onboarding screens look familiar.',
    learn: 'Copycats copy features, not learning. Keep talking to customers and they will always be a step behind.',
    choices: [
      { label: 'Have the coffee; learn what you can', fx: { hype: 2 }, after: 'He talks a lot. You learn his burn rate and his biggest worry. He learns little.', hb: { curious: 1 }, flag: { kartik: 'coffee' } },
      { label: 'Ignore him and ship faster', fx: { quality: 3 }, after: 'You ship three things in a month. He copies two.', hb: { craft: 1 }, flag: { kartik: 'ignored' } },
    ],
  },
  {
    id: 'kartik2', arc: ['The rival', 2, 4], kind: 'rival', when: { since: ['kartik', 6], flag: { kartik2: null }, rival: [0.25, 1] },
    title: 'Kartik is paying customers to switch',
    text: '{rival} offers three free months to any of your {units} who switch.',
    learn: 'Bribed customers leave the moment the bribe ends. Protect the ones who love you; let the bargain hunters go.',
    choices: [
      { label: 'Call your top customers personally', fx: { churn: -0.015, morale: -2 }, after: 'You spend a week on calls. Almost all of your best customers stay.', hb: { reply: 1, care: 0.8 }, flag: { kartik2: 'calls' } },
      { label: 'Match the offer', fx: { revM: -1, churn: -0.01 }, after: 'Expensive. Your customers learn to wait for offers.', hb: { market: 1, gamble: 0.6 }, flag: { kartik2: 'matched' } },
    ],
  },
  {
    id: 'kartik3', arc: ['The rival', 3, 4], kind: 'rival', when: { since: ['kartik2', 8], flag: { kartik3: null } },
    title: 'Kartik\'s company is in trouble',
    lines: [['neel', 'Off the record: {rival} could not raise. They have three months. Kartik might take a call from you.']],
    text: 'The company that tried to kill you is running out of money.',
    learn: 'Buying a failing rival is cheap only if you want its customers and its people. Its problems come with it.',
    choices: [
      { label: 'Offer to buy their customers and best engineers', fx: { burnM: -2, usersPct: 0.15, rival: -0.25 }, odds: 0.7, fail: { burnM: -0.3 }, after: 'He signs. You get his customers, two good engineers and a lot of awkward Slack channels.', failAfter: 'He takes your offer to a bigger buyer and uses it to get a better price.', hb: { gamble: 0.7, curious: 0.7 }, flag: { kartik3: 'bought' } },
      { label: 'Wait for them to die', fx: { rival: -0.15 }, after: 'They shut down a few months later. Their customers spread out among everyone.', hb: { buffer: 0.8 }, flag: { kartik3: 'waited' } },
    ],
  },
  {
    id: 'kartik4', arc: ['The rival', 4, 4], kind: 'people', when: { since: ['kartik3', 10], flag: { kartik3: 'waited', kartik4: null } },
    title: 'Kartik asks you for a job',
    lines: [['kartik', 'I know how this looks. I am good at sales. I would like to work for you.']],
    text: 'Your old rival is now an unemployed founder with a good network.',
    learn: 'Failed founders often make excellent hires. They have made the mistakes on someone else\'s money.',
    choices: [
      { label: 'Hire him to lead sales', fx: { burnM: -0.2, hype: 4, cacPct: -0.15 }, after: 'He is relentless, and he knows every customer in the market.', hb: { curious: 0.8, care: 0.7 }, flag: { kartik4: 'hired' } },
      { label: 'Say no politely', fx: {}, after: 'He joins a big company. You meet at conferences.', flag: { kartik4: 'no' } },
    ],
  },

  // ===== First employee: Sameer =====
  {
    id: 'sameer1', arc: ['First hire', 1, 3], kind: 'people', when: { registered: true, team: [1, 3], flag: { sameer: null } },
    title: 'Sameer will join for less pay, and options',
    lines: [['sameer', 'I believe in this. I will take 30% less if I get stock options.']],
    text: 'Your first employee. Everyone after him will hear how he was treated.',
    learn: 'Your first employees define your culture. Put promises in writing; they will be retold for years.',
    choices: [
      { label: 'Give him options in writing, with vesting', fx: { own: -0.01, morale: 6 }, after: 'He frames the grant letter. You find out years later.', hb: { promise: 1, care: 0.8 }, flag: { sameer: 'written' } },
      { label: 'Promise options "when we raise"', fx: { morale: 2 }, after: 'He trusts you. That is the point.', hb: { promise: 0.3 }, flag: { sameer: 'promised' } },
    ],
  },
  {
    id: 'sameer2', arc: ['First hire', 2, 3], kind: 'people', when: { since: ['sameer', 10], round: [1, 9], flag: { sameer: 'promised', sameer2: null } },
    title: 'Sameer asks about his options',
    lines: [['sameer', 'You raised. You said options when we raised. Is that still true?']],
    text: 'He has a lower salary than people who joined after him.',
    learn: 'A promise to an early employee is a promise to every employee. They are all watching.',
    choices: [
      { label: 'Keep it, with a bonus for the wait', fx: { own: -0.015, morale: 10, cash: -100_000 }, after: 'He tells the whole team. Your next three hires accept faster.', hb: { promise: 1, care: 1 }, flag: { sameer2: 'kept' } },
      { label: 'Give a smaller grant than you hinted', fx: { own: -0.005, morale: -8 }, after: 'He takes it. Something changes in how he talks about the company.', hb: { promise: 0, care: 0.3 }, flag: { sameer2: 'shrunk' } },
    ],
  },
  {
    id: 'sameer3', arc: ['First hire', 3, 3], kind: 'people', when: { since: ['sameer2', 6], flag: { sameer2: 'shrunk', sameer3: null } },
    title: 'Sameer is leaving',
    lines: [['sameer', 'It is not the money. I just do not believe what we say in all-hands any more.']],
    text: 'He knows every system and every early customer.',
    learn: 'Trust leaves before people do. By the time someone resigns, the decision was made months earlier.',
    choices: [
      { label: 'Ask him what would have kept him, and write it down', fx: { quality: -6, morale: -6 }, after: 'His answer goes into your hiring handbook. It hurts to read.', hb: { curious: 0.8, care: 0.7 }, flag: { sameer3: 'left' } },
      { label: 'Wish him well', fx: { quality: -6, morale: -8 }, after: 'He leaves on good terms. Two more early people follow him within a year.', flag: { sameer3: 'left' } },
    ],
  },

  // ===== Family: Amma =====
  {
    id: 'amma1', arc: ['Home', 1, 3], kind: 'life', when: { mi: [10, 60], flag: { amma1: null } },
    title: 'Your cousin\'s wedding is the week of your launch',
    lines: [['amma', 'Everyone is asking if you will come. I said of course.']],
    text: 'Four days in Kerala. Your team says they can manage.',
    learn: 'Companies survive a founder\'s four days away. Relationships sometimes do not survive a founder who is never there.',
    choices: [
      { label: 'Go, and leave your laptop at home', fx: { morale: 6, quality: -2 }, after: 'You dance badly. The team ships without you, and they are proud of it.', hb: { care: 1 }, flag: { amma1: 'went' } },
      { label: 'Stay and work', fx: { quality: 3, morale: -3 }, after: 'You watch the wedding on a video call between meetings.', hb: { care: 0.2 }, flag: { amma1: 'missed' } },
    ],
  },
  {
    id: 'amma2', arc: ['Home', 2, 3], kind: 'life', when: { since: ['amma1', 12], flag: { amma2: null } },
    title: 'Appa is in hospital',
    lines: [['amma', 'It is his heart. They say he is stable. Can you come?']],
    text: 'Your board meeting is in two days.',
    learn: 'Nothing at work is more important than this. Good boards and good teams know that.',
    choices: [
      { label: 'Go now and move the board meeting', fx: { morale: 4 }, after: 'Neel moves the meeting without a question and sends fruit to the hospital.', hb: { care: 1 }, flag: { amma2: 'went' } },
      { label: 'Do the board meeting, then go', fx: { morale: -8 }, after: 'The meeting goes fine. You do not remember a word of it.', hb: { care: 0.1 }, flag: { amma2: 'late' } },
    ],
  },
  {
    id: 'amma3', arc: ['Home', 3, 3], kind: 'life', when: { since: ['amma2', 10], flag: { amma3: null }, users: [1000, 1e9] },
    title: 'Amma uses your product',
    lines: [['amma', 'Sharma aunty showed me how. It is very good. Why is the font so small?']],
    text: 'She sends you a screenshot with three suggestions, all of them correct.',
    learn: 'The best usability test is someone who loves you and has no reason to be polite about your product.',
    choices: [
      { label: 'Fix all three this week', fx: { quality: 4, churn: -0.005 }, after: 'Older {units} start staying longer. Amma takes full credit.', hb: { reply: 1, craft: 0.8 } },
      { label: 'Thank her', fx: { morale: 3 }, after: 'She sends four more suggestions the next week.' },
    ],
  },

  // ===== Money discipline: Kulkarni Uncle =====
  {
    id: 'kul1', arc: ['The books', 1, 2], kind: 'reg', when: { registered: true, round: [1, 9], flag: { kul1: null } },
    title: 'Kulkarni Uncle reviews your books',
    lines: [['kulkarni', 'Your cash says one thing, your profit says another, and your bank says a third. Who reconciles these?']],
    text: 'Since you raised money, nobody has closed the books properly at month end.',
    learn: 'Investors forgive losses. They do not forgive numbers that do not add up.',
    choices: [
      { label: 'Hire a part-time finance controller', fx: { burnM: -0.2 }, after: 'Month-end close now takes two days, not two weeks. Your next board pack is boring, which is the goal.', hb: { buffer: 0.8, craft: 0.6 }, flag: { kul1: 'fixed' } },
      { label: 'You will do it yourself on Sundays', fx: { morale: -3 }, after: 'You do it on two Sundays. Then you stop.', hb: { buffer: 0.3 }, flag: { kul1: 'self' } },
    ],
  },
  {
    id: 'kul2', arc: ['The books', 2, 2], kind: 'reg', when: { since: ['kul1', 10], flag: { kul1: 'self', kul2: null } },
    title: 'Money is missing',
    lines: [['kulkarni', 'One vendor has been paid twice a month for nine months. The vendor is the office manager\'s brother-in-law.']],
    text: 'Nobody checked, so nobody noticed.',
    learn: 'Fraud in startups is usually small, slow and found late. Two signatures on payments and a monthly close stop most of it.',
    choices: [
      { label: 'Report it, recover what you can, fix the controls', fx: { cash: -600_000, morale: -4 }, after: 'You recover a third. The controls are dull and they work.', hb: { buffer: 1, promise: 0.8 }, flag: { kul2: 'reported' } },
      { label: 'Handle it quietly', fx: { cash: -900_000 }, after: 'He leaves. The money does not come back.', flag: { kul2: 'quiet' } },
    ],
  },

  // ===== Press follow-up =====
  {
    id: 'press2', arc: ['The story', 2, 2], kind: 'media', when: { since: ['press', 8], flag: { press: 'inflated', press2: null } },
    title: 'Anjali is writing a follow-up',
    lines: [['anjali', 'Your number last year and your filings this year do not match. Would you like to comment?']],
    text: 'Company filings are public. Reporters read them.',
    learn: 'Numbers you inflate are a debt that the next round, the next reporter or the next filing will collect.',
    choices: [
      { label: 'Own it on the record', fx: { hype: -8 }, after: 'The piece is short and fair. People respect the honesty more than they mind the number.', hb: { promise: 1 }, flag: { press2: 'owned' } },
      { label: 'No comment', fx: { hype: -18 }, after: '"The company declined to comment." Your investors forward it to you with no message.', hb: { promise: 0 }, flag: { press2: 'silent' } },
    ],
  },

  // ===== Founder health =====
  {
    id: 'health1', arc: ['Your health', 1, 2], kind: 'life', when: { mi: [14, 999], morale: [0, 55], flag: { health1: null } },
    title: 'Your doctor looks worried',
    lines: [['fernandes', 'Your blood pressure is that of a 60-year-old. You are not 60. What changed?']],
    text: 'Four hours of sleep, two coffees before 9 am, no exercise for a year.',
    learn: 'Founder burnout kills more companies than competitors do. Your health is company infrastructure.',
    choices: [
      { label: 'Take the advice: sleep, walk, one day off', fx: { morale: 8, quality: -1 }, after: 'The first week is hard. By the fourth, you make better decisions before noon than you used to all day.', hb: { care: 1 }, flag: { health1: 'listened' } },
      { label: 'After the next round', fx: { morale: -4 }, after: 'There is always a next round.', hb: { care: 0.1 }, flag: { health1: 'ignored' } },
    ],
  },
  {
    id: 'health2', arc: ['Your health', 2, 2], kind: 'life', when: { since: ['health1', 8], flag: { health1: 'ignored', health2: null } },
    title: 'You collapse at a client meeting',
    text: 'Exhaustion, the doctor says. Two weeks of complete rest. Not optional.',
    learn: 'If the company cannot run for two weeks without you, you have not built a company yet.',
    choices: [
      { label: 'Rest fully and let the team run it', fx: { morale: 4, quality: -3 }, after: 'They make two decisions you would not have. Both turn out fine.', hb: { care: 1, automate: 0.5 }, flag: { health2: 'rested' } },
      { label: 'Work from the bed', fx: { morale: -10 }, after: 'You recover slowly, and so does the team\'s confidence in you.', hb: { care: 0 }, flag: { health2: 'worked' } },
    ],
  },
];
