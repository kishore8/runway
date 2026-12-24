/* The heart of the story: small, personal moments that remember what happened and use the
   company's real numbers.

   How it is built, and why:
   - Storylets (Failbetter, Emily Short): short self-contained scenes unlocked by the state of
     the game, so they slot in whenever they fit and interlock with earlier choices.
   - Make it personal (11 bit studios, This War of Mine): the big numbers matter because of the
     people behind them. A payroll is rents and school fees. The best choices cost something
     emotionally, not just in cash, so the "best" option isn't obvious.
   - The shape of a story (Save the Cat): an opening image (the pink slip), a low point ("all is
     lost"), a night of reflection, and help arriving from someone you treated well earlier, so
     the comeback is earned by the player's own past choices.
   - Pixar's first rule: we admire characters for trying more than for succeeding, so the
     scenes are about effort and cost, not only wins.
   - Real numbers: every figure in these scenes is the player's own (customers, team, units
     sold, runway), and any order in a scene adds exactly units × price to revenue.
   Text stays country neutral; names come from the cast, money from money(). */

import { originFor } from './origins.ts';

export function storyHeart(G: any) {
  const S = () => G.S();
  const O = () => originFor(S().origin || 'laidoff', S().country);
  const fl = (k: any) => G.fl(k), ago = (k: any) => G.ago(k);
  const mi = () => S().mi || 0, goal = () => S().goal || 0;
  const live = () => (S().phase === 'garage' || S().phase === 'hq') && !S().listed;
  const hq = () => S().phase === 'hq';
  const people = () => (hq() ? G.heads() + G.staffN() : (S().team || 0) + 1);
  const P = () => G.prod();
  const yrs = () => Math.max(1, Math.round(mi() / 12));
  const LETTER: Record<string, string[]> = {
    software: ['a bakery owner', 'She used to do her accounts at midnight after closing. Now it takes her ten minutes. She went to her daughter\'s school play for the first time in three years.'],
    fintech: ['a tailor', 'He has never had a bank account. Last month he got his first small loan through you and bought a second sewing machine. His nephew now works with him.'],
    marketplace: ['a mother of twins', 'Both babies had a fever on the same night. Your rider was at her door in eleven minutes with medicine and milk. She wanted you to know.'],
    brand: ['a woman getting married next month', 'She saved for six months to buy from you for her wedding day. She sent a photo of the box on her shelf, unopened, waiting.'],
    pet: ['a retired nurse', 'Her old Labrador had stopped eating last winter. Your food is the first thing he has finished in months. She sent a photo of the empty bowl.'],
    agri: ['a farmer with two acres', 'For years the middlemen paid her late, and less than they promised. You paid her the day she delivered. This season her children\'s school fees went in on time.'],
    coffee: ['a night nurse', 'She makes one cup of your coffee before every night shift. She says it is the only ten minutes of her day that belong to her.'],
    chips: ['a hostel warden', 'She keeps a carton of your packs in her office for students who miss dinner before an exam. She wrote to say thank you, and to ask for the bigger box.'],
    food: ['a man in his eighties', 'He lives alone. Your meal is the only hot food he eats most days. He says the rider asks about his knees.'],
    hardware: ['a delivery rider', 'He switched to your product last year. He now saves enough each month to send his son to a better school.'],
    health: ['a patient\'s daughter', 'Your service caught her father\'s problem early. The doctor told her another month would have been too late.'],
    edu: ['a student', 'She is the first person in her family to pass the exam. She studied on your app on her mother\'s phone, after everyone else was asleep.'],
    property: ['a young couple', 'They had been rejected by eleven landlords. Your advisor found them a home in a week. They sent a photo of their first dinner on the floor, before the furniture came.'],
  };

  return [
    /* ---------- the first customer, and what became of them ---------- */
    { id: 'h_first', arc: ['The first customer', 1, 2], when: () => S().phase === 'garage' && (S().users || 0) > 0 && mi() >= 1 && !fl('firstCust'),
      build: () => ({ title: 'Someone you have never met just paid you',
        text: `Not a friend. Not family. A stranger chose ${S().co} and paid for ${P().u === 'order' ? 'an order' : 'a ' + P().u}. You read the notification four times.`,
        lines: [['you', 'Who is it?'], ['priya', `${G.cname('customer')}. No idea how they found us.`]] }),
      c: [{ l: 'Call them to say thank you, yourself', fx: { morale: 5, usersPct: 2 }, flag: { firstCust: 'called' }, t: 'They are surprised a founder called. They tell you exactly what almost stopped them buying. You fix it that night.' },
        { l: 'Write a handwritten note and post it', fx: { morale: 3, hype: 2 }, flag: { firstCust: 'note' }, t: 'They post a photo of the note. Three of their friends sign up.' },
        { l: 'Screenshot it for the team chat and get back to work', fx: { morale: 3, usersPct: 1 }, flag: { firstCust: 'quiet' }, t: 'The team chat fills with celebration. You never learn why they bought.' }],
      learn: 'Early founders often talk to every customer personally. The first hundred tell you what the next hundred thousand will want.' },
    { id: 'h_firstBack', arc: ['The first customer', 2, 2], when: () => !!fl('firstCust') && ago('firstCust') >= 14 && (S().users || 0) > 2000,
      build: () => ({ title: `${G.cname('customer')} is still here`,
        text: `You now have ${G.fmt(S().users)} customers. A message comes in from the very first one. ${fl('firstCust') === 'called' ? 'They still remember your call.' : fl('firstCust') === 'note' ? 'They still have your note on their fridge.' : 'They wonder if anyone there remembers them.'}`,
        lines: [['customer', `I was your first. I just wanted to say: you got so much better. Also, can I invest?`]] }),
      c: [{ l: 'Invite them to the office and introduce them to the team', fx: { morale: 8 }, flag: { firstBack: 'visit' }, t: 'The team gives a standing ovation to a confused, delighted stranger. People talk about it for months.' },
        { l: 'Give them a lifetime free account', fx: { morale: 3, hype: 4 }, flag: { firstBack: 'free' }, t: 'A tiny cost. They tell everyone they know.' }] },

    /* ---------- the weight of a payroll ---------- */
    { id: 'h_payroll', arc: ['Payroll night', 1, 1], when: () => hq() && people() >= 25 && !fl('payrollNight'),
      build: () => ({ title: `Tomorrow you pay ${G.fmt(people())} people`,
        text: `Payroll is ${G.money(G.payroll())} this month. You do the arithmetic you never did before: that's ${G.fmt(people())} rents, school fees and parents' medicines that depend on ${S().co} not making a mistake.`,
        lines: [['lakshmi', 'It all clears at nine. You can go home.'], ['you', 'In a minute.']] }),
      c: [{ l: 'Walk the empty office and look at every desk', fx: { morale: 6, usersPct: 1 }, flag: { payrollNight: 'walk' }, t: 'A child\'s drawing taped to a monitor. A pair of slippers under a chair. You go home very quiet.' },
        { l: 'Write a short thank-you to everyone before it clears', fx: { morale: 5, hype: 1 }, flag: { payrollNight: 'note' }, t: 'Two people reply that it is the first time a boss has ever thanked them for anything.' },
        { l: 'Go home and sleep. It\'s just another month.', fx: { morale: 3, usersPct: 1 }, flag: { payrollNight: 'sleep' }, t: 'You sleep badly anyway, but you are sharp at the morning standup.' }] },

    /* ---------- the low point, the long night, and help from someone you once helped ---------- */
    { id: 'h_lost', arc: ['The worst month', 1, 3], when: () => live() && mi() >= 6 && S().cash > 0 && G.runwayM() < 2 && !fl('lowPoint'),
      build: () => ({ title: 'You have money for one more payroll',
        text: `${G.money(S().cash)} in the bank. ${G.money(G.netBurn())} going out every month. You open the spreadsheet again in case it changed. It didn't.`,
        lines: [['you', 'One more payroll. Then what?']] }),
      c: [{ l: 'Tell the whole team the truth tomorrow', fx: { morale: -6, hype: -2 }, flag: { lowPoint: 'truth' }, t: 'Silence. Then one engineer asks how she can help. Then everyone does.' },
        { l: 'Put your own savings into the company', fx: { fund: 400000, morale: -2 }, flag: { lowPoint: 'savings' }, t: 'Your savings buy the company a few more weeks. Nobody at work knows. Your partner does.' },
        { l: 'Keep it to yourself and fix it alone', fx: { morale: -4 }, flag: { lowPoint: 'alone' }, t: 'You stop sleeping. The team can tell something is wrong, and guesses something worse.' }] },
    { id: 'h_night', arc: ['The worst month', 2, 3], when: () => !!fl('lowPoint') && ago('lowPoint') >= 1 && !fl('why'),
      build: () => ({ title: 'The long walk home',
        text: `You walk instead of taking a taxi. ${S().origin === 'laidoff' || !S().origin ? `${yrs() > 1 ? yrs() + ' years' : 'A year'} ago you carried a cardboard box out of ${G.cname('vikram')}'s office with a pink slip in your pocket.` : O().year1.replace('A year ago', yrs() > 1 ? yrs() + ' years ago' : 'A year ago')} You think about why you didn't just take a job.`,
        lines: [['you', 'Why am I doing this?']] }),
      c: [{ l: 'For the people who believed in you', fx: { morale: 12 }, flag: { why: 'people' }, t: 'You think of every face on payroll night. You walk faster.' },
        { l: 'Because the thing you are building should exist', fx: { morale: 12 }, flag: { why: 'product' }, t: 'You think of the letters from customers. You start sketching on your phone at a traffic light.' },
        { get l() { const o = S().origin; return o === 'laidoff' || !o ? 'To prove the person who fired you wrong' : o === 'heir' ? 'To prove to your father you could do it' : o === 'student' ? 'To prove skipping that job offer was right' : o === 'serial' ? 'To prove the first failure was a lesson, not a verdict' : 'To prove everyone who doubted you wrong'; }, set l(v) { Object.defineProperty(this, 'l', { value: v, writable: true, enumerable: true, configurable: true }); }, fx: { morale: 9, hype: 2 }, flag: { why: 'proof' }, t: 'It is not the noblest reason. It gets you up the stairs.' }],
      learn: 'Most founders who survive a near-death moment say the same thing afterwards: remembering why they started was what got them through the next week.' },
    { id: 'h_help', arc: ['The worst month', 3, 3], when: () => !!fl('why') && ago('why') >= 1 && !fl('helped'),
      build: () => {
        const f = S().flags || {};
        if (f.wedding === 'went') return { title: 'Your best friend calls', text: 'You flew to his wedding in the middle of a crunch. He never forgot.', lines: [['friend', 'My company needs exactly what you sell. I just got the budget approved. Don\'t thank me. You came to my wedding.']], c: [{ l: 'Take the order', fx: { sale: Math.max(50, Math.round(G.units() * 0.6)), morale: 8 }, flag: { helped: 'friend' }, t: 'A big order from someone who owed you nothing and paid you back anyway.' }] };
        if (f.winter === 'kind') return { title: 'The people you let go come back for you', text: 'When you had to lay people off, you called each one personally and paid them well. They remember.', lines: [['hr', 'Four of them work at big companies now. They have each brought a customer to us this week.']], c: [{ l: 'Thank them, publicly', fx: { usersPct: 8, morale: 8 }, flag: { helped: 'alumni' }, t: 'Kindness on your worst day came back on your worst month.' }] };
        if (f.firstCust === 'called' || f.firstCust === 'note') return { title: `${G.cname('customer')} has an idea`, text: 'Your very first customer heard you are struggling.', lines: [['customer', 'I run purchasing at my company now. Send me a proposal tonight.']], c: [{ l: 'Send it before midnight', fx: { sale: Math.max(40, Math.round(G.units() * 0.5)), morale: 6 }, flag: { helped: 'firstCust' }, t: 'They sign in the morning. The first customer saves the company.' }] };
        if (f.lowPoint === 'truth') return { title: 'The team has a plan', text: 'Since you told them the truth, the team has been working on something without telling you.', lines: [['priya', 'We called every customer who left this year. Thirty are coming back if we fix two things. We already fixed one.']], c: [{ l: 'Fix the second one together, tonight', fx: { usersPct: 10, morale: 10 }, flag: { helped: 'team' }, t: 'Pizza boxes at 2 a.m. and the best release you have ever shipped.' }] };
        return { title: `${G.cname('vikram')} calls`, text: 'Someone you worked with years ago heard you are struggling. Their company needs a small job done, and they would rather pay you than an agency.', lines: [['vikram', 'It is not charity. I need it done properly and I know you will. Send me an invoice.']], c: [{ l: 'Take the job and deliver it yourself', fx: { fund: 200000, morale: 6 }, flag: { helped: 'family' }, t: 'Two late nights. The invoice is paid in a week, and it covers what you needed.' }, { l: 'Thank them, and ask for an introduction to a customer instead', fx: { usersPct: 4, morale: 8 }, flag: { helped: 'food' }, t: 'They introduce you to two buyers. One signs within the month.' }] };
      },
      title: 'Help arrives', text: '', c: [{ l: 'OK', fx: {}, t: '' }] },

    /* ---------- anniversaries: then and now, in real numbers ---------- */
    { id: 'h_year1', arc: ['Anniversaries', 1, 3], when: () => live() && mi() >= 12 && mi() <= 16 && !fl('anniv1'),
      build: () => ({ title: S().origin && S().origin !== 'laidoff' ? 'One year in' : 'One year since the pink slip',
        text: `${S().origin && S().origin !== 'laidoff' ? O().year1 : 'A year ago you had a cardboard box and a severance cheque.'} Today ${S().co} has ${G.fmt(S().users)} customers, ${G.fmt(people())} ${people() === 1 ? 'person' : 'people'}, and made ${G.money(G.mrr())} last month.`,
        lines: [['partner', S().origin && S().origin !== 'laidoff' ? 'I booked the place we went the night you decided to do this. Same table.' : 'I booked the place we went the night you got fired. Same table.']] }),
      c: [{ l: 'Go. No phone.', fx: { morale: 10 }, flag: { anniv1: 'dinner' }, t: 'Same table. You order the same thing. Neither of you mentions the company until dessert.' },
        { l: 'Celebrate with the team instead', fx: { morale: 8 }, flag: { anniv1: 'team' }, t: 'Cake with the logo on it, slightly wrong. Your partner comes too, and is gracious about it.' },
        { l: 'Work late. There\'s a launch on Monday.', fx: { morale: -4 }, flag: { anniv1: 'work', rel: 'missed' }, t: 'You promise to make it up. The table is given to someone else.' }] },
    { id: 'h_year3', arc: ['Anniversaries', 2, 3], when: () => live() && mi() >= 36 && mi() <= 42 && !fl('anniv3'),
      build: () => ({ title: 'Three years',
        text: `${G.fmt(people())} people now work at ${S().co}. ${fl('payrollNight') ? 'You still think of payroll night. ' : ''}Someone finds the first logo, drawn on a napkin, and pins it to the wall.`,
        lines: [['priya', 'Do you remember when we thought a hundred customers was a lot?'], ['you', `We have ${G.fmt(S().users)}.`]] }),
      c: [{ l: 'Give every person who joined in year one some extra shares', fx: { own: -1, morale: 14, hype: 2 }, flag: { anniv3: 'shares' }, t: 'Some of them cry. One says it is the first thing she has ever owned.' },
        { l: 'Throw a party for families, not just staff', fx: { cashPct: -1, morale: 10 }, flag: { anniv3: 'families' }, t: 'Children run between the desks. Parents finally see where the late nights went.' }] },

    /* ---------- the people behind the numbers ---------- */
    { id: 'h_intern', arc: ['The people', 1, 4], when: () => false, /* family scenes are off */
      build: () => ({ title: 'A visitor asks for the founder',
        lines: [['intern', 'Ma, please. Not here.']], text: 'An older woman in her best clothes is waiting at reception with a box of sweets. She is the mother of your youngest employee. "He is the first in our family to work in an office like this," she says. "I wanted to see it."' }),
      c: [{ l: 'Give her the full tour yourself', fx: { morale: 8 }, flag: { internMum: 'tour' }, t: 'She asks better questions than most investors. He pretends to be embarrassed and is not.' },
        { l: 'Thank her warmly, then let him show her around', fx: { morale: 6 }, flag: { internMum: 'him' }, t: 'He shows her his desk, his name on the door list, and the coffee machine. She photographs all three.' }] },
    { id: 'h_snap', arc: ['The people', 2, 4], when: () => hq() && G.heads() >= 5 && S().morale < 40 && !fl('snapped'),
      build: () => ({ title: 'You snapped at someone',
        text: `In a meeting, in front of everyone, you told ${G.cname('intern')} the work was useless. It wasn't. You were tired, and it was the nearest target.`,
        lines: [['hr', 'They\'re in the stairwell. They\'ve been there twenty minutes.']] }),
      c: [{ l: 'Go to the stairwell and apologise properly', fx: { morale: 4, hype: -1 }, flag: { snapped: 'sorry' }, t: 'It is awkward and it matters. They come back to the meeting.' },
        { l: 'Apologise in front of the same people', fx: { morale: 7, hype: -7 }, flag: { snapped: 'public' }, t: 'The room is quiet. Later, three people tell you they trust you more for it.' },
        { l: 'Let it pass. Everyone has bad days.', fx: { morale: -8 }, flag: { snapped: 'ignored' }, t: 'They stop speaking in meetings. Two months later they leave.' }] },
    { id: 'h_letter', arc: ['The people', 3, 4], when: () => (S().users || 0) > 5000 && mi() >= 8 && !fl('letter'),
      build: () => { const [who, story] = LETTER[S().sector] || LETTER[G.arch()] || LETTER.software; return { title: `A letter from ${who}`,
        text: story, lines: [['supl', 'It came addressed to "the people who made this". I didn\'t know where else to send it.']] }; },
      c: [{ l: 'Read it aloud at the all-hands', fx: { morale: 10 }, flag: { letter: 'read' }, t: 'Nobody says anything for a while. Then the support team asks if they can pin it up.' },
        { l: 'Write back, personally', fx: { morale: 5, hype: 2 }, flag: { letter: 'reply' }, t: 'You write three drafts. The one you send is very short.' }] },
    { id: 'h_leaver', arc: ['The people', 4, 4], when: () => hq() && G.heads() >= 10 && mi() >= 22 && !fl('leaver') && fl('snapped') !== 'ignored', /* if you let it pass, they already left */
      build: () => ({ title: 'Your first hire is leaving to start a company',
        text: `${G.cname('intern')} joined when the whole company fit around one table. Now they want to build something of their own.`,
        lines: [['intern', 'You showed me it was possible. That\'s the problem.']] }),
      c: [{ l: 'Write them a small cheque as their first investor', fx: { cashPct: -1, morale: 8 }, flag: { leaver: 'invest' }, t: 'They frame the cheque. Years later, it is worth more than you put in.' },
        { l: 'Make a counter-offer to keep them', odds: .4, win: { fx: { morale: 3 }, flag: { leaver: 'stayed' }, t: 'They stay, for now. You both know the question will come back.' }, lose: { fx: { morale: -4 }, flag: { leaver: 'left' }, t: 'They thank you and leave anyway, a little hurt you tried.' } },
        { l: 'Give a farewell speech and mean it', fx: { morale: 6 }, flag: { leaver: 'blessing' }, t: 'You tell the story of their first week. The whole office laughs, then goes quiet.' }] },
    { id: 'h_home', arc: ['Family', 1, 1], when: () => false, /* family scenes are off: players found them a distraction from the company */
      build: () => ({ title: `${G.cname('amma')} and ${G.cname('dad')} visit the office`,
        text: `They have never seen it. They arrive an hour early. ${G.cname('dad')} reads the company name on the wall out loud, slowly, twice.`,
        lines: [['dad', 'When you lost that job, I didn\'t sleep for a week.'], ['amma', 'He still doesn\'t. Now it\'s from pride.']] }),
      c: [{ l: 'Introduce them to everyone', fx: { morale: 8 }, flag: { parentsVisit: 'all' }, t: 'By lunch, your mother knows more about your team than you do.' },
        { l: 'Take them to the roof and show them the city', fx: { morale: 6 }, flag: { parentsVisit: 'roof' }, t: 'Your father points at buildings and asks which ones you will own someday. You laugh. He doesn\'t.' }] },

    /* ---------- orders, with numbers that add up ---------- */
    { id: 'h_bigorder', arc: ['The big order', 1, 2], when: () => live() && mi() >= 5 && G.units() > 20 && !fl('bigOrder'),
      build: () => { const n = Math.max(25, Math.round(G.units() * 0.4)), p = P(), v = n * G.price();
        return { title: `A customer wants ${G.fmt(n)} ${p.us} in one go`,
          text: `At ${G.money(G.price())} ${p.per ? p.per : 'each'}, that is ${G.money(v)} of revenue, about ${Math.round(v / Math.max(1, G.mrr()) * 100)}% of a normal month. They want it within three weeks.`,
          lines: [['salesl', 'This would be the biggest single order we have ever had.'], ['opsl', 'We can do it if everyone works the weekend. Or we can say four weeks.']],
          c: [{ l: 'Say yes to three weeks, and work the weekend', fx: { sale: n, morale: -5 }, flag: { bigOrder: 'rush' }, t: `${G.fmt(n)} ${p.us} delivered on time. ${G.money(v)} is in this month's revenue. Everyone is exhausted and proud.` },
            { l: 'Ask for four weeks and protect the team\'s weekend', odds: .65, win: { fx: { sale: n, morale: 3 }, flag: { bigOrder: 'calm' }, t: `They agree. ${G.money(v)} of revenue, and nobody misses their child's birthday.` }, lose: { fx: { morale: 2 }, flag: { bigOrder: 'lost' }, t: 'They go to a rival who said yes to three. You wonder if you were right.' } },
            { l: 'Take half the order and do it perfectly', fx: { sale: Math.round(n / 2), morale: 1 }, flag: { bigOrder: 'half' }, t: `${G.fmt(Math.round(n / 2))} ${p.us}, ${G.money(Math.round(n / 2) * G.price())} of revenue, and a very happy customer.` }] }; },
      title: 'A big order', text: '', c: [{ l: 'OK', fx: {}, t: '' }] },
    { id: 'h_bigorder2', arc: ['The big order', 2, 2], when: () => (fl('bigOrder') === 'rush' || fl('bigOrder') === 'calm' || fl('bigOrder') === 'half') && ago('bigOrder') >= 5,
      build: () => { const n = Math.max(40, Math.round(G.units() * 0.7)), p = P();
        return { title: 'They\'re back, and they want more',
          text: `The customer from the big order wants ${G.fmt(n)} ${p.us} every quarter, on a two-year contract. They have one condition: a 10% discount.`,
          lines: [['salesl', 'Steady revenue for two years. Our investors will love it.'], ['lakshmi', 'Ten percent off forever is a lot of money.']],
          c: [{ l: 'Sign it at 10% off', fx: { sale: Math.round(n * 0.9), hype: 4 }, flag: { contract: 'signed' }, t: `${G.fmt(n)} ${p.us} at 10% off: ${G.money(Math.round(n * 0.9) * G.price())} this month, and every quarter after.` },
            { l: 'Offer 5% off and a longer contract', odds: .6, win: { fx: { sale: Math.round(n * 0.95), hype: 4 }, flag: { contract: 'better' }, t: 'They accept. The team buys you lunch.' }, lose: { fx: { sale: Math.round(n * 0.9) }, flag: { contract: 'signed' }, t: 'They insist on 10%. You sign anyway.' } }] }; },
      title: 'A repeat order', text: '', c: [{ l: 'OK', fx: {}, t: '' }] },
  ];
}

export function heartEpilogue(f: any) {
  const L = [];
  if (f.firstBack === 'visit') L.push('Your very first customer still visits the office on the company\'s birthday.');
  if (f.why === 'people') L.push('When people ask why you kept going, you say: the people. You mean it.');
  else if (f.why === 'product') L.push('You kept going because what you built needed to exist. It still does.');
  else if (f.why === 'proof') L.push('You set out to prove someone wrong. Somewhere along the way it stopped mattering.');
  if (f.helped === 'friend') L.push('Your best friend\'s order saved the company. He still refuses to be thanked.');
  if (f.helped === 'firstCust') L.push('Your first customer saved the company in its worst month.');
  if (f.helped === 'team') L.push('The night the team saved the company is the story new hires hear first.');
  if (f.snapped === 'ignored') L.push('You still think about the meeting where you snapped, and the person who left after.');
  if (f.anniv3 === 'shares') L.push('The people who joined in year one own part of what they built.');
  return L;
}
