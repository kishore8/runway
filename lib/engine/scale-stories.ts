/*
 * Stories for a company that has grown up.
 *
 * The first two years are about surviving. These are about what size does: people you outgrow, mistakes that affect thousands,
 * offers with one bad line in them, and things you did years ago coming back. Each is told once per company. Many come in two
 * parts, and the second part depends on what was chosen, some months or years later.
 *
 * Every option is right for somebody: a tired team, a company nobody has heard of, one short of money, one short of room.
 * Same shape and rules as stories.ts (server only, country neutral, no currencies or local institutions). A story that only
 * makes sense in India says so with cty: ['in'] and is told nowhere else.
 *
 * The words must fit the company in front of them: read its size, product, cities and whether it has listed from the state,
 * and gate a story on what it assumes (several cities, a listing, enough people) instead of assuming it.
 */
import { profileOf } from './sector-profile.ts';

export function scaleArcs(G: any) {
  const S = () => G.S(), fl = (k: any) => G.fl(k), ago = (k: any) => G.ago(k), mi = () => S().mi || 0, goal = () => S().goal || 0;
  const big = (m: number, people = 12) => S().phase === 'hq' && mi() >= m && G.heads() + G.staffN() >= people;
  const people = () => G.fmt(G.heads() + G.staffN());
  const first = () => (S().ppl || []).find((p: any) => p.id === S().firstHireId && !p.gone);
  const buyer = () => S().firstOrder?.buyer;
  const city2 = () => (S().cities || [])[1];
  const rival = () => S().rival?.n || G.cname('kabir');
  const listed = () => !!S().listed, towns = () => S().cities || [];
  /* revenue against three months ago: one month alone swings with the season */
  const growing = () => { const m = S().fin?.months || [], n = m.length; return n > 3 && m[n - 1].rev > m[n - 4].rev * 1.03; };
  /* a city nobody runs: no city lead and none of your people placed there, with two newer cities opened since. The engine gives
     such a city about half the growth of a staffed one, so "half of what it should" is true of it. Remembered once named. */
  const placed = (c: any) => Object.values((S().place || {})[c] || {}).reduce((a: number, b: any) => a + (b || 0), 0);
  const unrun = () => fl('scCityN') || towns().slice(1, -2).find((c: any) => !(S().leads || {})[c] && !placed(c));

  return [
    /* ---------- people you outgrow ---------- */
    { id: 'sc_first1', arc: ['The first hire', 1, 2], when: () => big(28, 18) && !!first() && !fl('scFirst'),
      build: () => ({ title: `${first().n} is running a team now, and hating it`, text: `${first().n} joined when there was one desk. Now there are ${people()} people here, and most of them wait for an answer from the person who used to answer everything.` }),
      c: [{ l: 'Hire someone experienced above them', fx: { usersPct: 5, morale: -7, opsPct: 1 }, flag: { scFirst: 'above' }, t: 'The new boss is good. Your first hire moves their chair so it faces the window.' },
        { l: 'Give them back the work they loved, and their title', fx: { morale: 6, usersPct: -3 }, flag: { scFirst: 'maker' }, t: 'They stop wearing a watch. The team they left takes a quarter to find its feet.' },
        { l: 'Pay for a year of coaching, and live with the mess', fx: { cashPct: -4, morale: 3 }, flag: { scFirst: 'coach' }, t: 'They cry in the second session. They do not miss one after that.' }],
      learn: 'The people who build the first version are often not the people who run the tenth. Founders who say so early keep more of them.' },
    { id: 'sc_first2', arc: ['The first hire', 2, 2], when: () => big(30) && !!first() && !!fl('scFirst') && ago('scFirst') >= 9,
      build: () => {
        const n = first().n, how = fl('scFirst');
        return how === 'coach'
          ? { title: `${n} asks for the hardest team in the company`, text: `A year ago ${n} could not sleep before a one-to-one. This morning they asked to run the team nobody wants.`, c: [
              { l: 'Give it to them', fx: { morale: 7, usersPct: 4, hype: -2 }, t: 'Three people ask to transfer in. That has never happened with that team before.' },
              { l: 'Not yet. One more year where they are.', fx: { usersPct: 3, morale: -4 }, t: 'They say they understand. They update their profile that evening.' }] }
          : { title: `${n} has an offer to be first somewhere else`, text: `A company with two desks and no name wants ${n}. ${how === 'above' ? 'They have not laughed at work since the new boss came.' : 'They are happy here. That is what makes it hard for them to say.'}`, c: [
              { l: 'Write the cheque and let them start it with your blessing', fx: { cashPct: -2, morale: 5, hype: 4 }, t: 'The new company has a photo of your old garage on its wall.' },
              { l: 'Ask them to stay, and mean it', odds: how === 'above' ? 0.35 : 0.7, win: { fx: { morale: 8 }, t: 'They stay. They ask for one thing: the first desk, the one with the burn mark.' }, lose: { fx: { morale: -7 }, t: 'They go anyway. You find out how many things only they knew.' } },
              { l: 'Match the offer with shares', fx: { own: -1, morale: 2, usersPct: 2 }, t: 'They sign. Two other early people hear the number.' }] };
      } },
    { id: 'sc_two1', arc: ['The silence', 1, 2], when: () => big(30, 25) && !fl('scTwo'),
      title: 'Two of your leaders have stopped speaking',
      lines: [['opsl', 'I send my updates to his assistant now.'], ['salesl', 'She knows where my desk is.']],
      text: 'Operations and sales now meet through calendars. Customers have started to notice the gap between what is promised and what arrives.',
      c: [{ l: 'Make them swap jobs for a month', odds: 0.55, win: { fx: { morale: 6, usersPct: 5 }, flag: { scTwo: 'swap' }, t: 'He ships a late order himself at midnight. She loses a deal she wanted. On day thirty they have lunch.' }, lose: { fx: { morale: -7, usersPct: -4 }, flag: { scTwo: 'war' }, t: 'Both teams spend a month proving the other job is easy. It is not.' } },
        { l: 'Pick one of them to run both', fx: { usersPct: 5, morale: -8 }, flag: { scTwo: 'one' }, t: 'Decisions take an hour instead of a week. One of the two chairs is empty by Friday.' },
        { l: 'Sit between them every Monday until it is fixed', fx: { morale: 4, hype: -5 }, flag: { scTwo: 'mondays' }, t: 'You cancel two talks and an interview. By the fifth Monday they argue with each other instead of with you.' }],
      learn: 'When two leaders stop talking, their teams stop too, and the customer finds out first.' },
    { id: 'sc_two2', arc: ['The silence', 2, 2], when: () => big(32) && ['war', 'one'].includes(fl('scTwo')) && ago('scTwo') >= 6,
      title: 'The person who left is hiring your people',
      lines: [['hr', 'Four this month. They all say the same thing: over there, people talk to each other.']],
      text: 'It is not about money. That is the uncomfortable part.',
      c: [{ l: 'Ask the four what they needed, and publish the answers', fx: { morale: 8, hype: -4 }, t: 'It is not a flattering page. It is the most read page on your internal site.' },
        { l: 'Raise pay in the teams that are leaving', fx: { opsPct: 2, morale: 5 }, t: 'The calls stop. The bill does not.' },
        { l: 'Let them go, and hire faster', fx: { morale: -5, usersPct: 3 }, t: 'New people arrive with no memory of the old fight. That helps more than you expected.' }] },
    { id: 'sc_maker', arc: ['Going back', 1, 1], when: () => big(34, 25),
      title: 'Your best manager wants to stop managing',
      lines: [['opsl', 'I counted. I made one thing this year. It was a slide.']],
      text: 'Eleven people do their best work because of this person. They want to be the twelfth.',
      c: [{ l: 'Yes, and keep the salary', fx: { morale: 7, opsPct: 1 }, t: 'Two more managers ask the same thing that week. One of them was a bad manager. Everybody wins.' },
        { l: 'Yes, after you train a replacement', fx: { usersPct: 3, morale: 2, hype: -3 }, t: 'It takes seven months. The replacement is the quiet one from the back row.' },
        { l: 'Not this year', fx: { usersPct: 5, morale: -7 }, t: 'They do the job perfectly, and without looking up.' }] },
    { id: 'sc_quiet', arc: ['The lift', 1, 1], when: () => big(30, 30) && S().morale < 72,
      title: 'Nobody talks in the lift any more',
      lines: [['intern', 'I said good morning to the whole lift. One man looked at his phone and said "sorry".']],
      build: () => ({ text: `The numbers are fine. ${people()} people work here and most of them could not name ten others.` }),
      c: [{ l: 'Stop work for two days and mix every team', fx: { usersPct: -4, morale: 13 }, t: 'An accountant fixes a delivery bug by asking what a delivery is.' },
        { l: 'Split into small companies inside the company', fx: { opsPct: 2, morale: 7, usersPct: 3 }, t: 'Each one gets a name, a door and a number to own. Two of them pick terrible names.' },
        { l: 'It is an office, not a village', fx: { usersPct: 4, morale: -6 }, t: 'Work goes on. So does the silence.' }] },
    { id: 'sc_heir', arc: ['The envelope', 1, 1], when: () => big(36, 20) && goal() >= 2,
      title: '“And if you do not come in tomorrow?”',
      lines: [['rohan', 'I am not trying to be dramatic. But the board has no answer to that question, and we should.']],
      text: 'He wants a name in a sealed envelope. Whoever it is, somebody will guess.',
      c: [{ l: 'Name someone, and tell them', fx: { morale: 3, boardConf: 6, hype: -2 }, t: 'They go pale, then start asking better questions in meetings.' },
        { l: 'Name three, and let them each run a part of the company', fx: { usersPct: 6, morale: -5 }, t: 'Three people now work as if they are being watched. They are.' },
        { l: 'Write “me” and seal it', fx: { hype: 4, boardConf: -6 }, t: 'He laughs. Then he realises you are not joking.' }],
      learn: 'Investors price a company lower when everything depends on one person. A named successor is one of the cheapest ways to raise a valuation.' },

    /* ---------- mistakes at scale ---------- */
    { id: 'sc_bill1', arc: ['The rounding error', 1, 2], when: () => big(26) && (S().users || 0) > 1500 && !fl('scBill'),
      build: () => ({ title: `You have been charging ${G.fmt(Math.round((S().users || 0) * 0.3))} customers a little too much`, text: 'A junior analyst found it. The error is small, two years old, and in your favour. Nobody has complained, because nobody has noticed.' }),
      c: [{ l: 'Refund everyone, and say why', fx: { cashPct: -9, hype: 7, morale: 5 }, flag: { scBill: 'open' }, t: 'The refund is smaller than a cup of tea for most of them. They frame the email.' },
        { l: 'Fix it today, refund anyone who asks', fx: { cashPct: -2, morale: -2 }, flag: { scBill: 'quiet' }, t: 'Eleven people ask. The analyst does not look at you in the corridor.' },
        { l: 'Fix it, and give everyone a better plan for free', fx: { usersPct: 5, opsPct: 3 }, flag: { scBill: 'gift' }, t: 'Customers thank you for a present. Your finance lead calls it something else.' }],
      learn: 'A company that finds its own billing mistake and refunds it early usually pays once. One that waits pays the refund, the fine and the headline.' },
    { id: 'sc_bill2', arc: ['The rounding error', 2, 2], when: () => S().phase === 'hq' && ['quiet', 'gift'].includes(fl('scBill')) && ago('scBill') >= 8,
      title: 'The analyst has left, and has given an interview',
      lines: [['journalist', 'She kept the spreadsheet. I have two questions, and I think you know both of them.']],
      build: () => ({ text: fl('scBill') === 'gift' ? 'The free plan looks kinder than silence. It also looks like you knew.' : 'The date on the spreadsheet is eight months before the date you stopped.' }),
      c: [{ l: 'Refund everyone now, with interest', fx: { cashPct: -13, hype: -3, morale: 4 }, t: 'The story runs for one day instead of one month.' },
        { l: 'Say it was a rounding error, because it was', get odds() { return fl('scBill') === 'gift' ? 0.6 : 0.3; }, win: { fx: { hype: -3 }, t: 'It is true, and for once that is enough.' }, lose: { fx: { hype: -14, usersPct: -7, morale: -5 }, t: '“Rounding error” trends for a week. People round your rating down.' } },
        { l: 'Hire her back to run billing', fx: { opsPct: 1, hype: -5, morale: 6 }, t: 'She says yes, on one condition: her name goes on every invoice.' }] },
    { id: 'sc_chat', arc: ['Old messages', 1, 1], when: () => big(32, 20) && (S().hype || 0) >= 35,
      title: 'Somebody is reading your old messages aloud',
      lines: [['supl', 'It is from the group chat, year one. You called a customer “a haunted fax machine”.']],
      text: 'It is funny, which is the problem. The customer has seen it. They still pay you.',
      c: [{ l: 'Call the customer before you say anything in public', fx: { morale: 3, hype: -4, usersPct: 2 }, t: 'There is a long silence. Then: “My wife agrees with you.”' },
        { l: 'Make it the company T-shirt', odds: 0.5, win: { fx: { hype: 12, morale: 4 }, t: 'The customer buys forty.' }, lose: { fx: { hype: -11, usersPct: -4 }, t: 'The customer does not buy one. Neither does anyone else.' } },
        { l: 'Delete everything older than a year', fx: { morale: -5, hype: -1 }, t: 'It is sensible. It also deletes the only photo of the first office.' }] },
    { id: 'sc_harm', arc: ['The bad customer', 1, 1], when: () => big(34) && (S().users || 0) > 2500,
      title: 'One of your customers is using you to hurt people',
      lines: [['supl', 'We have forty messages from strangers. They all describe the same man.']],
      text: 'He has broken no rule you ever wrote down. He is also in your top ten.',
      c: [{ l: 'Cut him off tonight, and write the rule tomorrow', fx: { usersPct: -4, morale: 8, hype: 2 }, t: 'Support opens a drawer you did not know about. It is full of cases like this one.' },
        { l: 'Wait for the police to ask', fx: { morale: -9, usersPct: 1 }, t: 'They ask, in the end. So does your team, sooner.' },
        { l: 'Build the tool that would have caught him', fx: { cashPct: -6, morale: 4, hype: 5 }, t: 'It catches nineteen more in its first week.' }] },
    { id: 'sc_press1', arc: ['Six months of calls', 1, 2], when: () => big(38, 25) && !fl('scPress'),
      title: 'A reporter has spent six months with people who left you',
      lines: [['journalist', 'I am not trying to destroy you. I would like to understand why the third floor cried.']],
      build: () => ({ text: S().morale >= 65 ? 'You are not worried. That worries your head of HR.' : 'You know which floor she means.' }),
      c: [{ l: 'Open the doors: she can talk to anyone', get odds() { return S().morale >= 65 ? 0.75 : 0.3; }, win: { fx: { hype: 11, morale: 4 }, flag: { scPress: 'open' }, t: 'The story is fair. It has one paragraph you will think about for years.' }, lose: { fx: { hype: -12, morale: -6 }, flag: { scPress: 'hurt' }, t: 'They talk. For the first time, all in one room.' } },
        { l: 'Answer in writing, through a lawyer', fx: { hype: -6, cashPct: -2 }, flag: { scPress: 'lawyer' }, t: '“The company declined to say more.” Everyone reads that sentence twice.' },
        { l: 'Call the people who left, before she prints it', fx: { morale: 7, hype: -5 }, flag: { scPress: 'calls' }, t: 'Nine calls. Two hang up. One of them comes back to work.' }] },
    { id: 'sc_press2', arc: ['Six months of calls', 2, 2], when: () => S().phase === 'hq' && ['hurt', 'lawyer'].includes(fl('scPress')) && ago('scPress') >= 5,
      title: 'Good people have stopped applying',
      lines: [['hr', 'The last three we wanted all sent me the same link.']],
      text: 'Nothing is broken today. It will be broken in a year, one unfilled chair at a time.',
      c: [{ l: 'Put someone from the third floor on the leadership team', fx: { morale: 9, usersPct: -2 }, t: 'She says no twice. Then she sends a list of conditions, and they are all reasonable.' },
        { l: 'Pay above everyone else until it is forgotten', fx: { opsPct: 3, morale: 4, usersPct: 2 }, t: 'It works. You have hired some people who came for the money, and you will meet them again.' },
        { l: 'Hire quietly in another city', fx: { cashPct: -4, hype: -3, usersPct: 4 }, t: 'Nobody there has read the article. Yet.' }] },

    /* ---------- offers with one bad line in them ---------- */
    { id: 'sc_excl1', arc: ['Line nine', 1, 2], when: () => big(30) && goal() >= 2 && !fl('scExcl'),
      title: 'The biggest contract of your life has one line in it',
      lines: [['salesl', 'Three years, paid up front. I have already told my mother.'], ['you', 'What does line nine say?'], ['salesl', 'That we do not sell to anyone they compete with.']],
      build: () => ({ text: `They compete with almost everybody. ${rival()} would get the rest.` }),
      c: [{ l: 'Sign it', fx: { cashPct: 28, usersPct: -7 }, flag: { scExcl: 'signed' }, t: 'The money lands on a Tuesday. On Wednesday sales starts making some very quiet phone calls.' },
        { l: 'Sign for one year only, at half the price', fx: { cashPct: 11, usersPct: -2 }, flag: { scExcl: 'year' }, t: 'They grumble and sign. Now you both have a date in the calendar.' },
        { l: 'Walk away, and tell the market why', fx: { hype: 7, morale: 3 }, flag: { scExcl: 'no' }, t: 'Your head of sales calls his mother back.' }],
      learn: 'Exclusive deals swap many customers for one. Price them for the customers you will never meet, not only the ones you lose today.' },
    { id: 'sc_excl2', arc: ['Line nine', 2, 2], when: () => S().phase === 'hq' && ['signed', 'year'].includes(fl('scExcl')) && ago('scExcl') >= 11,
      build: () => fl('scExcl') === 'signed'
        ? { title: 'The company behind line nine has been bought', text: 'The new owners compete with nobody and buy from nobody. They would like to discuss “the spirit of the contract”.', c: [
            { l: 'Give back a third of the money and get your freedom', fx: { cashPct: -11, usersPct: 9, hype: 2 }, t: 'By Friday sales has called everyone it was not allowed to call.' },
            { l: 'Hold them to every word', fx: { cashPct: 4, morale: -4, hype: -3 }, t: 'You are right, and you win, and nobody returns your calls for a while.' },
            { l: 'Ignore line nine and see if they notice', odds: 0.5, win: { fx: { usersPct: 10 }, t: 'They do not notice. They have forgotten what they bought.' }, lose: { fx: { cashPct: -20, hype: -7 }, t: 'Their lawyers have one contract to read. They read it well.' } }] }
        : { title: 'The year is up, and they want line nine for good', text: 'It has been a good year for both of you. Now they want three more, and this time the price is right.', c: [
            { l: 'Drop line nine, or no deal', odds: 0.6, win: { fx: { cashPct: 9, usersPct: 5, hype: 3 }, t: 'They fold. It turns out they need you more than they need line nine.' }, lose: { fx: { usersPct: -4 }, t: 'They leave. You find out how much of the year was them.' } },
            { l: 'Three years, line nine and all', fx: { cashPct: 22, usersPct: -7 }, t: 'It is a very good price. You keep telling yourself that.' },
            { l: 'Thank them and move on', fx: { usersPct: 4, cashPct: -2 }, t: 'Their competitors have been waiting a year for this call.' }] } },
    { id: 'sc_label', arc: ['Somebody else’s name', 1, 1], when: () => big(28) && goal() >= 2,
      title: 'A giant wants to sell your product under its own name',
      lines: [['salesl', 'Ten times our customers, by spring. They will never know it is us.'], ['intern', 'That is one way to say it.']],
      c: [{ l: 'Yes. Volume first, name later.', fx: { mrrPct: 9, hype: -13 }, t: 'Your best work is now in every shop in the country. It has someone else’s logo on it.' },
        { l: 'Only if it says “made by” on the back', odds: 0.5, win: { fx: { mrrPct: 6, hype: 6 }, t: 'Tiny letters, on the back, at the bottom. People turn it over.' }, lose: { fx: { hype: 2, morale: -2 }, t: 'They find somebody who does not mind.' } },
        { l: 'No. Our name is the product.', fx: { hype: 5, morale: 4, usersPct: -2 }, t: 'You hear they went to a competitor. You buy one, to see. It is not as good.' }] },
    { id: 'sc_town', arc: ['Free land', 1, 1], when: () => big(32, 20) && (S().cities || []).length >= 1,
      title: 'A town nobody has heard of is offering you free land',
      lines: [['opsl', 'Half the running cost. Also half the restaurants, and no airport.']],
      text: 'The mayor came in person and brought mangoes. They want two hundred jobs. You want lower costs.',
      c: [{ l: 'Move the back office there', fx: { opsPct: -7, morale: -9 }, t: 'A third of the team resigns by email. The people you hire in the town stay for decades.' },
        { l: 'Open a small team there and hire locally', fx: { cashPct: -5, opsPct: -3, hype: 4 }, t: 'Four hundred people apply for twenty jobs. Several bring their parents to the interview.' },
        { l: 'Decline, and send the mayor something nice', fx: { morale: 3 }, t: 'He sends more mangoes. It is now a tradition.' }] },
    { id: 'sc_rules', arc: ['The committee', 1, 1], when: () => big(36) && goal() >= 2,
      title: 'They want you to help write the rules',
      lines: [['rohan', 'It is a committee for your whole industry. Six meetings, no pay, and everything you say is written down.']],
      build: () => ({ text: `${rival()} has already said yes.` }),
      c: [{ l: 'Join, and argue for rules that are hard on everyone', fx: { hype: 6, opsPct: 2, morale: 2 }, t: 'The rules cost you a new team. They cost smaller rivals the market.' },
        { l: 'Join, and argue for rules that suit you', odds: 0.55, win: { fx: { usersPct: 7 }, t: 'Paragraph four could have been written in your office. It was.' }, lose: { fx: { hype: -10, morale: -4 }, t: 'The minutes are published. Someone reads them.' } },
        { l: 'Stay out of it, and build', fx: { usersPct: 4, hype: -4 }, t: 'You find out the rules when everyone else does.' }] },

    /* ---------- other founders ---------- */
    { id: 'sc_friend1', arc: ['Three days of money', 1, 2], when: () => big(30) && S().cash > 0 && G.runwayM() > 8 && !fl('scFriend'),
      title: 'A founder you started with has three days of money left',
      lines: [['friend', 'She will not ask. So I am asking.']],
      text: 'Thirty people, a decent product, and an investor who changed his mind on Sunday. You had your first coffee as founders at the same table.',
      c: [{ l: 'Hire all thirty, this week', fx: { cashPct: -9, usersPct: 7, morale: -3 }, flag: { scFriend: 'hired' }, t: 'They arrive with their own mugs. There are now two ways of doing everything here.' },
        { l: 'Lend her three months, no questions', fx: { cashPct: -6, morale: 6 }, flag: { scFriend: 'lent' }, t: 'She writes the amount on a napkin and makes you sign it.' },
        { l: 'Buy the product and let the company close', fx: { cashPct: -3, usersPct: 5, hype: -6 }, flag: { scFriend: 'bought' }, t: 'A fair price, on paper. She does not come to the signing.' }] },
    { id: 'sc_friend2', arc: ['Three days of money', 2, 2], when: () => S().phase === 'hq' && !!fl('scFriend') && ago('scFriend') >= 14,
      build: () => {
        const h = fl('scFriend');
        return h === 'lent' ? { title: 'The napkin comes back', text: 'Her company did not just survive. She wants to repay you, and she has brought the napkin.', c: [
              { l: 'Take the money, with what it earned', fx: { cashPct: 14 }, t: 'She pays twice what she owed. You keep the napkin.' },
              { l: 'Ask for a partnership instead', fx: { usersPct: 9, hype: 3 }, t: 'Her customers become yours, and yours become hers.' },
              { l: 'Tell her to lend it to the next one', fx: { hype: 8, morale: 7 }, t: 'She does. Then that one does. People start calling it the napkin fund.' }] }
          : h === 'hired' ? { title: 'The thirty have become the best team you have', text: 'They want to work the way they used to: together, on their own floor, under their old name.', c: [
              { l: 'Let them', fx: { usersPct: 7, morale: -3 }, t: 'The old logo goes up on the third floor. It looks right.' },
              { l: 'Spread them through every team', fx: { morale: 7, usersPct: -3 }, t: 'Every team gets one person who has seen a company end. It makes everyone calmer.' }] }
          : { title: 'She is back, and she is building against you', text: 'Same product, second try, two years wiser. Her first slide is a photo of the day you bought the last one.', c: [
              { l: 'Send flowers, then ship faster', fx: { usersPct: 5, morale: -5, hype: 3 }, t: 'She posts the flowers. It is hard to tell who won that one.' },
              { l: 'Offer to invest', odds: 0.4, win: { fx: { cashPct: -4, usersPct: 8, hype: 5 }, t: 'She makes you wait a week. Then she says yes.' }, lose: { fx: { hype: -4, morale: -2 }, t: 'She reads your offer aloud on stage.' } },
              { l: 'Drop your price where she sells', fx: { usersPct: 6, cashPct: -7 }, t: 'It works, for now. She has done this before too.' }] };
      } },
    { id: 'sc_young1', arc: ['Somebody younger', 1, 2], when: () => big(34) && goal() >= 2 && !fl('scYoung'),
      title: 'A nineteen-year-old is doing to you what you did to them',
      lines: [['intern', 'She has four people, a borrowed room, and the feature we said was impossible.'], ['you', 'Who told her it was possible?'], ['intern', 'Nobody told her it wasn’t.']],
      c: [{ l: 'Invest in her, and learn', fx: { cashPct: -5, morale: 3, hype: 5 }, flag: { scYoung: 'invest' }, t: 'She answers messages at 3 am. You remember being that person, and do not miss it. Mostly.' },
        { l: 'Copy the feature by the end of the month', fx: { usersPct: 6, hype: -7, morale: -3 }, flag: { scYoung: 'copy' }, t: 'It works nearly as well. The word “nearly” does a lot of travelling.' },
        { l: 'Give four of your own people a borrowed room', fx: { usersPct: -3, cashPct: -3, morale: 8 }, flag: { scYoung: 'room' }, t: 'They pick the room with no window. On purpose.' }] },
    { id: 'sc_young2', arc: ['Somebody younger', 2, 2], when: () => S().phase === 'hq' && !!fl('scYoung') && ago('scYoung') >= 12,
      build: () => {
        const h = fl('scYoung');
        return h === 'invest' ? { title: 'She has outgrown your advice', text: 'A giant wants to buy her out. She asks what you would do. You own enough of it to care about the answer.', c: [
              { l: 'Tell her to sell', fx: { cashPct: 16, hype: -3 }, t: 'She sells. She sends you a very good bottle and never starts another one.' },
              { l: 'Tell her to say no', fx: { hype: 9, morale: 4 }, t: 'She says no on live television, and thanks you by name.' }] }
          : h === 'copy' ? { title: 'She put your copy on her front page', text: '“Copied by the best.” With a screenshot, side by side. Hers is still better.', c: [
              { l: 'Reply: “Fair. Come and fix it for us.”', odds: 0.5, win: { fx: { hype: 9, usersPct: 6, opsPct: 2 }, t: 'She laughs in public and calls in private. She starts in March.' }, lose: { fx: { hype: -4 }, t: '“No thanks,” she writes. Forty thousand people like it.' } },
              { l: 'Make yours better than hers', fx: { cashPct: -7, usersPct: 7 }, t: 'It takes ninety days and all your best people. It is better. She has moved on to something else.' },
              { l: 'Say nothing', fx: { hype: -6, morale: 2 }, t: 'It is quiet for you, and busy for her.' }] }
          : { title: 'The room with no window has a product', text: 'It is strange, small, and eleven customers will not give it back. It also competes with what you already sell.', c: [
              { l: 'Launch it, even if it hurts the old one', fx: { mrrPct: -4, usersPct: 10, hype: 6 }, t: 'Better that it is you.' },
              { l: 'Fold the best part into the main product', fx: { usersPct: 6, morale: -4 }, t: 'Customers love it. The four take down their poster.' },
              { l: 'Spin it out, and keep a share', fx: { cashPct: 7, morale: 3, usersPct: -2 }, t: 'They take the room with them, more or less.' }] };
      } },
    { id: 'sc_twin', arc: ['The typo', 1, 1], when: () => big(28) && (S().hype || 0) >= 30,
      title: 'A company abroad has copied you, including the typo',
      lines: [['intern', 'Same layout, same prices, same photo of our kitchen. They misspelled “receive” because we did.']],
      c: [{ l: 'Send them the corrected spelling, in public', fx: { hype: 9, morale: 3, usersPct: -1 }, t: 'They fix it. A million people watch them fix it.' },
        { l: 'Offer to make them your partner there', odds: 0.6, win: { fx: { mrrPct: 6 }, t: 'It turns out they are good. They were just in a hurry.' }, lose: { fx: { cashPct: -4, hype: -3 }, t: 'They copy the partnership agreement too, and send it to someone else.' } },
        { l: 'Send a lawyer', fx: { cashPct: -4, usersPct: 3 }, t: 'Eleven months, two countries and one apology that nobody reads.' }] },

    /* ---------- what you built ---------- */
    { id: 'sc_buyer1', arc: ['Receipt number one', 1, 2], when: () => big(28) && !!buyer() && !fl('scBuyer'),
      build: () => ({ title: `${buyer()} cannot pay any more`, text: `The first name in your records. ${buyer()} has closed the shop and written to say sorry about the last invoice, as if you would remember one invoice. You do.` }),
      c: [{ l: 'Cancel what they owe, and visit', fx: { morale: 7, hype: 2, cashPct: -1 }, flag: { scBuyer: 'visit' }, t: 'There is still a photo of your first delivery behind the counter.' },
        { l: 'Offer them a job', fx: { opsPct: 1, usersPct: 4, morale: 3 }, flag: { scBuyer: 'job' }, t: 'They sit with the new people on day one and tell them what it was like to wait for you.' },
        { l: 'Let the system send its usual letter', fx: { cashPct: 1, morale: -6 }, flag: { scBuyer: 'letter' }, t: 'It is a polite letter. Someone in support cries at her desk.' }] },
    { id: 'sc_buyer2', arc: ['Receipt number one', 2, 2], when: () => S().phase === 'hq' && !!buyer() && !!fl('scBuyer') && ago('scBuyer') >= 12,
      build: () => {
        const b = buyer(), h = fl('scBuyer');
        return h === 'letter' ? { title: `Somebody found the letter you sent ${b}`, text: 'It is framed, in the window of the new shop. Under it: “They used to know my name.”', c: [
              { l: 'Go there, today, alone', odds: 0.6, win: { fx: { hype: 5, morale: 6 }, t: 'It takes an hour and three cups of tea. The frame comes down.' }, lose: { fx: { hype: -3, morale: 2 }, t: 'You are given tea. The frame stays up.' } },
              { l: 'Change the letter for everybody', fx: { cashPct: -3, morale: 5, usersPct: 3 }, t: 'It now starts with a phone number that a person answers.' }] }
          : { title: `${b} has an idea, and it is a good one`, text: h === 'job' ? `Eight months in the building, and ${b} has noticed something nobody else could: what a new customer is afraid of.` : `${b} has a new shop, a new plan, and one question: will you be the first customer this time?`, c: [
              { l: 'Say yes before the end of the sentence', fx: { hype: 6, morale: 5, cashPct: -2 }, t: 'You ask for a receipt. It says number one.' },
              { l: 'Put real money and a team behind it', fx: { cashPct: -8, usersPct: 10 }, t: 'It becomes the fastest-growing thing you sell. The name on it is not yours.' },
              { l: 'Ask for a proper plan first', fx: { usersPct: 4, morale: -2 }, t: 'It arrives in a week, handwritten, and it is better than most you have been sent.' }] };
      } },
    { id: 'sc_old', arc: ['Version one', 1, 1], when: () => big(36) && ((S().launched || []).length >= 1 || mi() >= 48),
      title: 'Switch off the thing that started it all?',
      lines: [['supl', 'Three in a hundred customers still use it. One in three of my tickets is about it.']],
      text: 'You wrote part of it yourself. There is a joke in the settings page that only four people understand.',
      c: [{ l: 'Switch it off, with a year’s notice', fx: { usersPct: -3, opsPct: -5, morale: 2 }, t: 'On the last day somebody plays music. The server stops at 17:04.' },
        { l: 'Give it to the customers who love it', fx: { cashPct: -3, hype: 8, usersPct: -3 }, t: 'A retired teacher runs it now. She has fixed two bugs you had forgotten.' },
        { l: 'Keep it alive', fx: { opsPct: 2, usersPct: 2, hype: 2 }, t: 'It is not sensible. Several people send cake.' }] },
    { id: 'sc_robot1', arc: ['Forty jobs', 1, 2], when: () => big(34, 40) && !fl('scRobot'),
      title: 'One engineer has automated the work of forty people',
      lines: [['opsl', 'She did it on a weekend, because she was bored. She has not told anyone. She told me because she cannot sleep.']],
      c: [{ l: 'Switch it on, and retrain all forty', fx: { cashPct: -8, opsPct: -4, morale: 7 }, flag: { scRobot: 'train' }, t: 'Thirty-one stay. Nine were waiting for a reason to go.' },
        { l: 'Switch it on, and let forty people go', fx: { opsPct: -8, layoff: 8, morale: -10 }, flag: { scRobot: 'cut' }, t: 'The graph is beautiful. The canteen is quiet.' },
        { l: 'Give the tool to the forty, and see what they do with it', fx: { usersPct: 8, opsPct: 1, morale: 3 }, flag: { scRobot: 'tool' }, t: 'They do in a day what took a week. Then they start on things nobody ever had time for.' }],
      learn: 'Automation can cut a cost or raise what the same people can do. The first shows up this quarter, the second in two years.' },
    { id: 'sc_robot2', arc: ['Forty jobs', 2, 2], when: () => S().phase === 'hq' && fl('scRobot') === 'cut' && ago('scRobot') >= 8,
      title: 'It has been wrong since the spring',
      lines: [['opsl', 'It has been approving the wrong ones. Any of the forty would have seen it in a minute.']],
      c: [{ l: 'Ask some of the forty to come back', fx: { cashPct: -5, usersPct: 5, morale: 5 }, t: 'Eleven say yes, at a higher price. They have earned it.' },
        { l: 'Pay the engineer to watch it full time', fx: { opsPct: 1, usersPct: 2, morale: -4 }, t: 'She is bored again. You know what happens when she is bored.' },
        { l: 'Refund the wrong ones and carry on', fx: { cashPct: -2, hype: -3 }, t: 'It is cheaper than forty people. You check that sum twice.' }] },
    { id: 'sc_face1', arc: ['The billboard', 1, 2], when: () => big(30) && (S().hype || 0) >= 40 && !fl('scFace'),
      title: 'Marketing wants your face on the building',
      lines: [['intern', 'People trust a person. Four storeys tall. They want to take ten years off you.']],
      c: [{ l: 'Do it', fx: { hype: 14, morale: -3 }, flag: { scFace: 'you' }, t: 'Taxi drivers wave. You start taking the back entrance.' },
        { l: 'Put a customer up there instead', fx: { hype: 6, usersPct: 3, cashPct: -2 }, flag: { scFace: 'them' }, t: 'She brings her whole family to stand under it.' },
        { l: 'Put the night shift up there', fx: { hype: 2, morale: 9, cashPct: -2 }, flag: { scFace: 'team' }, t: 'Nobody outside knows who they are. Everybody inside does.' }] },
    { id: 'sc_face2', arc: ['The billboard', 2, 2], when: () => S().phase === 'hq' && fl('scFace') === 'you' && ago('scFace') >= 9,
      title: 'You were rude to a waiter, and somebody filmed it',
      lines: [['intern', 'If it was just you, it would be a bad evening. But you are four storeys tall.']],
      text: 'Nine seconds. You were tired. It does not say that on the video.',
      c: [{ l: 'Go back to the restaurant and work a shift', fx: { hype: 3, morale: 4, usersPct: -3 }, t: 'You are terrible at it. The waiter rates you out of ten, on camera. You get a four.' },
        { l: 'Take the billboard down', fx: { hype: -9, morale: 4 }, t: 'It takes two men a morning. It is a relief to walk in by the front door.' },
        { l: 'Say it was out of context', odds: 0.3, win: { fx: { hype: -2 }, t: 'A longer video turns up. It helps, a little.' }, lose: { fx: { hype: -15, usersPct: -5 }, t: 'There was no other context.' } }] },
    { id: 'sc_second', arc: ['The other office', 1, 1], when: () => big(30) && (S().cities || []).length >= 2,
      build: () => ({ title: `The ${city2()} office has stopped using your logo`, text: `They have their own colours, their own chants and a better coffee machine. They are also ahead of target.`, lines: [['opsl', `I asked them about it. They said: “What logo?”`]] }),
      c: [{ l: 'Let them be', fx: { usersPct: 6, hype: -5, morale: 3 }, t: 'Two other cities ask if they can do that too.' },
        { l: 'One company, one name, one logo', fx: { hype: 5, morale: -7 }, t: 'The posters go up. Somebody draws a moustache on one.' },
        { l: 'Bring their coffee machine to head office', fx: { cashPct: -2, morale: 7 }, t: 'So do their stand-ups, and, by summer, their chants.' }] },
    { id: 'sc_case', arc: ['Lesson fourteen', 1, 1], when: () => big(40) && goal() >= 2,
      title: 'A business school wants to teach your worst decision',
      lines: [['intern', 'Page fourteen. “What should the founder have done?” They have kindly left a blank space.']],
      c: [{ l: 'Give them everything, including the emails', fx: { hype: 7, morale: 4, boardConf: -3 }, t: 'Two hundred students a year now argue about you. Most of them are wrong in the same way you were.' },
        { l: 'Agree, if they change the ending', odds: 0.5, win: { fx: { hype: 5 }, t: 'In the book, you saw it coming.' }, lose: { fx: { hype: -7 }, t: 'They print the request as page fifteen.' } },
        { l: 'Teach the class yourself', fx: { hype: 5, morale: -4, usersPct: 2 }, t: 'You hire three of them. The one who argued hardest starts first.' }] },
    { id: 'sc_pay1', arc: ['The spreadsheet', 1, 2], when: () => big(32, 25) && !fl('scPay'),
      title: 'Everyone’s salary is in one file, and everyone has it',
      lines: [['hr', 'It went out with the holiday calendar. We called it back after four minutes.'], ['hr', 'Four minutes was enough.']],
      c: [{ l: 'Publish the pay bands and fix what is unfair', fx: { opsPct: 3, morale: 10 }, flag: { scPay: 'open' }, t: 'It is an expensive week. After it, people talk about work again.' },
        { l: 'Quietly raise the people who shout', fx: { cashPct: -3, morale: -2 }, flag: { scPay: 'quiet' }, t: 'The shouting stops. The quiet people have noticed what works.' },
        { l: 'Ask everyone to delete it', fx: { morale: -9 }, flag: { scPay: 'delete' }, t: 'Everyone says they did.' }] },
    { id: 'sc_pay2', arc: ['The spreadsheet', 2, 2], when: () => S().phase === 'hq' && ['quiet', 'delete'].includes(fl('scPay')) && ago('scPay') >= 6,
      title: 'The quietest person on the team has resigned',
      lines: [['hr', 'She left a copy of the spreadsheet on her chair. One row is highlighted. It is hers.']],
      text: 'She ran the thing nobody thinks about, because it never breaks.',
      c: [{ l: 'Publish the bands now, a year late', fx: { opsPct: 3, morale: 8 }, t: 'She sends a one-word reply: “Good.” She does not come back.' },
        { l: 'Drive to her house', odds: 0.45, win: { fx: { morale: 6, opsPct: 1 }, t: 'She comes back, for her number and one more: the pay of the person next to her.' }, lose: { fx: { morale: -2, usersPct: -4 }, t: 'She offers you tea and wishes you luck. On Monday it breaks.' } },
        { l: 'Find out what she did, and write it down', fx: { cashPct: -3, usersPct: -2, morale: 2 }, t: 'It takes three people and a month. Now you know what it was worth.' }] },
    { id: 'sc_four', arc: ['Fridays', 1, 1], when: () => big(34, 25),
      title: 'The team wants Fridays',
      lines: [['hr', 'They have written a paper. It has footnotes.']],
      build: () => ({ text: S().morale < 55 ? 'They look like people who need Fridays.' : 'They look fine. That is not the same as being wrong.' }),
      c: [{ l: 'Try it for a quarter', get odds() { return S().morale < 60 ? 0.7 : 0.45; }, win: { fx: { morale: 12, hype: 5, usersPct: -1 }, t: 'Four days of work turn out to fit in four days.' }, lose: { fx: { morale: 5, usersPct: -7 }, t: 'Customers still have Fridays. They spend them calling your rival.' } },
        { l: 'Half of you Fridays, half Mondays', fx: { morale: 5, opsPct: 1 }, t: 'The timetable needs its own spreadsheet. It works.' },
        { l: 'No, but nobody works a weekend again', fx: { usersPct: 2, morale: 1, hype: -2 }, t: 'You find out that half of them were.' }] },
    { id: 'sc_wall', arc: ['The wall', 1, 1], when: () => big(48, 40),
      title: 'They have found your first business plan',
      lines: [['intern', 'It was behind a cupboard. It says we would be profitable in month four.']],
      build: () => ({ text: `Every number in it is wrong. ${S().co} was going to have nine people and a van. The last page says why you wanted to do it.` }),
      c: [{ l: 'Frame the last page in the lobby', fx: { morale: 8, hype: 3, usersPct: -1 }, t: 'New people stop in front of it. Some of the old ones too.' },
        { l: 'Read it to the whole company, numbers and all', fx: { morale: 6, boardConf: -2, hype: 5 }, t: 'They laugh for ten minutes. Then you get to the last page.' },
        { l: 'Check whether you still want what it says', fx: { usersPct: 5, morale: -3 }, t: 'You cancel two projects by the evening. Nobody can explain why they existed.' }] },
    /* ---------- after the listing ---------- */
    { id: 'sc_agm', arc: ['Row three', 1, 1], when: () => big(48) && listed() && (S().qn || 0) >= 2,
      title: 'A shareholder in row three has a question',
      build: () => ({ text: `The annual meeting is nearly over when a retired schoolteacher stands up. She taught mathematics in ${S().city} for thirty-one years, and put part of her pension into ${S().co} on the day it listed. ${(S().px || 0) < (S().ipoPx || 0) ? 'Her shares are worth less than she paid.' : 'Her shares are up, and she has not sold one.'} She asks, politely, when shareholders like her will see anything back.` }),
      c: [{ l: 'Declare a small dividend, the first', fx: { cashPct: -5, boardConf: 4, hype: 3 }, t: 'It comes to less than her bus fare. She writes to thank the company secretary by name.' },
        { l: 'Put the script down and show her where the money goes', get odds() { return growing() ? 0.7 : 0.35; }, win: { fx: { hype: 7, morale: 4 }, t: 'You talk for nine minutes without a slide. She nods once, sits down, and buys more on Monday.' }, lose: { fx: { hype: -7, boardConf: -3 }, t: 'You talk for nine minutes. The numbers do not say what you hoped, and the whole room can count.' } },
        { l: 'Promise nothing, and ask her to spend a day inside the company', fx: { hype: 2, morale: -3 }, t: 'She comes on a Tuesday with a notebook and stays until the lights go off. Three teams tidy things they should have tidied years ago.' }],
      learn: 'A dividend is a promise that is hard to take back: markets punish a cut more than they reward a start. Pay one when the money has no better use inside the company.' },
    { id: 'sc_lock1', arc: ['Monday morning', 1, 2], when: () => big(48, 25) && listed() && (S().qn || 0) >= 2 && !fl('scLock'),
      title: 'On Monday your early people can sell their shares',
      lines: [['hr', 'Several of them have asked me the same thing this week: “Would it be disloyal?”']],
      text: 'Since the listing they have only been allowed to look at the number. Most of them have never had money before. If they all sell on Monday morning, the price will say something about the company that is not true.',
      c: [{ l: 'Tell them to sell what they need, and mean it', fx: { morale: 7, hype: -4 }, flag: { scLock: 'sold' }, t: 'The price dips on Monday. By Friday there are new scooters at the gate, and two parents have seen where their children work.' },
        { l: 'Ask them, one by one, to sell in four parts over a year', get odds() { return S().morale >= 60 ? 0.7 : 0.4; }, win: { fx: { boardConf: 4, hype: 3 }, flag: { scLock: 'slow' }, t: 'They agree, mostly because you asked in person. The price barely moves.' }, lose: { fx: { morale: -6, hype: -3 }, flag: { scLock: 'sold' }, t: 'What they hear is “do not sell”. Half of them sell on Monday anyway, and tell nobody.' } },
        { l: 'Offer new shares to those who hold for two more years', fx: { own: -1, usersPct: 3, morale: 2 }, flag: { scLock: 'grant' }, t: 'Most of them hold. The people who joined last year read the announcement twice, looking for their own names.' }],
      learn: 'When a lock-in ends, employees selling is normal and the market expects it. What it watches is whether the people who built the company stay once they can afford to leave.' },
    { id: 'sc_lock2', arc: ['Monday morning', 2, 2], when: () => S().phase === 'hq' && listed() && ['sold', 'grant'].includes(fl('scLock')) && ago('scLock') >= 8,
      build: () => fl('scLock') === 'grant'
        ? { title: 'The people without old shares have done the sum', lines: [['hr', '“Two kinds of colleague.” Somebody said it in the canteen, and nobody argued.']], text: 'They joined after the listing. They do the same work at the next desk, for a small part of what the person beside them made in one morning.', c: [
            { l: 'Give everyone a small grant of shares, every year from now on', fx: { own: -1, morale: 8 }, t: 'It is not much per person. It is the same word on everybody’s letter.' },
            { l: 'Raise their salaries, and say the shares were for the risk', fx: { opsPct: 2, morale: 3 }, t: 'They take the raise. A few of them ask what the risk is now.' },
            { l: 'Say it plainly: the early ones bet on a company that might not have lived', get odds() { return S().morale >= 60 ? 0.55 : 0.3; }, win: { fx: { morale: 3 }, t: 'One of the early ones stands up and describes the year nobody knew if there would be another. The canteen is quiet, in a good way.' }, lose: { fx: { morale: -7, usersPct: -3 }, t: 'It is true, and it lands like a door closing. Some of the newer people start reading other companies’ offer letters.' } }] }
        : { title: 'Three of your earliest people can afford to leave', lines: [['hr', 'Not to a rival. One wants to start something, one has a parent to look after, and one says she would like to sleep.']], text: 'Between them they know a great many things that are written down nowhere.', c: [
            { l: 'Let them go with a party, and promote the row behind them', fx: { morale: 5, usersPct: -4 }, t: 'The row behind them has been ready for two years. Nobody had asked.' },
            { l: 'Pay each of them to stay one more year and teach', fx: { cashPct: -4, usersPct: 3 }, t: 'They teach well. People who are leaving often do.' },
            { l: 'Put company money into whatever they do next', fx: { cashPct: -3, hype: 5, usersPct: -3 }, t: 'One becomes a supplier and one a customer. One sends a postcard from the hills.' }] } },
    { id: 'sc_ticker', arc: ['The canteen screen', 1, 1], when: () => big(48, 25) && listed() && (S().qn || 0) >= 1,
      title: 'The share price is on the canteen screen',
      lines: [['hr', 'People do sums at lunch now. On good days they talk about flats. On bad days they do not talk.']],
      build: () => ({ text: `Somebody put it up the week you listed, and it was fun then. ${(S().px || 0) < (S().ipoPx || 0) ? 'It has been below the listing price for a while, and lunch is quiet.' : 'It is above the listing price today, and three people have told you what their shares are worth.'} Either way, ${people()} people look up from their plates every few minutes.` }),
      c: [{ l: 'Take it down, and say why to everyone at once', fx: { usersPct: 3, morale: -4 }, t: 'There is some booing, mostly friendly. The price is on every phone anyway, but nobody has to watch a neighbour read it.' },
        { l: 'Leave it up, and explain the price yourself every Friday', fx: { morale: 5, hype: -3 }, t: 'It costs you every Friday afternoon. By the fourth, they ask better questions than the analysts do.' },
        { l: 'Put the number of customers beside it, twice the size', odds: 0.5, win: { fx: { usersPct: 4, morale: 3 }, t: 'Within a month people are arguing about the big number. It is the one they can move.' }, lose: { fx: { morale: -4 }, t: 'Now there are two numbers to be sad about.' } }] },

    /* ---------- what size hides ---------- */
    { id: 'sc_gate', arc: ['The gate', 1, 1], cty: ['in'], when: () => big(48, 40),
      title: 'The man who opens your gate does not work for you',
      lines: [['hr', 'He has been at our gate since the day there was a gate. On paper he belongs to an agency, and the agency has not paid his provident fund for a year.']],
      build: () => ({ text: `${people()} people walk past him every morning. The guards, the cleaners and the people who make the tea are all on the agency’s books, not on yours. They have not complained to you. They say good morning.` }),
      c: [{ l: 'Take every one of them onto your own payroll', fx: { opsPct: 2, morale: 7 }, t: 'They get the same card as everyone else. He wears his outside his shirt for a month.' },
        { l: 'Pay the missing year yourself, and warn the agency', fx: { cashPct: -2, morale: 3 }, t: 'The agency apologises in writing. He asks, quietly, whether it will happen again. Nobody can tell him.' },
        { l: 'Move to an agency that quotes less', fx: { opsPct: -1, morale: -3 }, later: 'gateAgency', t: 'The new agency is cheaper and very polite. Half the faces at the gate change within a month.' }],
      learn: 'In India the company whose premises it is must pay what a labour contractor fails to: wages and provident fund. Ask to see the contractor’s payment receipts every month.' },
    { id: 'sc_green', arc: ['A green number', 1, 1], when: () => big(44, 30) && (S().users || 0) > 3000,
      title: 'Every complaint is closed within a day, and customers are still leaving',
      lines: [['supl', 'We hit the target every month. Last night I found out how. We close the complaint, and open a new one when they write back.'], ['you', 'Who decided that?'], ['supl', 'Nobody. The bonus did.']],
      text: 'Nobody lied. It is what happens when people are paid for a number: the number gets better, and the thing it was counting does not.',
      c: [{ l: 'Scrap the target, and pay this quarter’s bonus anyway', fx: { cashPct: -3, morale: 6, usersPct: 2 }, t: 'Nobody is punished for doing what they were paid to do. A complaint now takes three days to close, and the customer agrees that it is closed.' },
        { l: 'Keep the target, and have someone outside the team call back one customer in ten', fx: { opsPct: 1, usersPct: 5, morale: -4 }, t: 'The callers find the real number in a week. The team stops meeting your eye, and then starts fixing it.' },
        { l: 'Publish the real number to customers, every month', get odds() { return S().morale >= 55 ? 0.6 : 0.35; }, win: { fx: { hype: 8, usersPct: 4 }, t: 'The first number is embarrassing. The sixth is not, and everybody watched it move.' }, lose: { fx: { hype: -8, morale: -4 }, t: 'The first number is embarrassing. So is the sixth. Now everybody knows.' } }],
      learn: 'When a measure becomes a target, it stops measuring. Pay people for a result the customer would recognise, and check a sample by hand.' },
    { id: 'sc_lang', arc: ['Reply in English', 1, 1], cty: ['in'], when: () => big(40) && towns().length >= 4 && profileOf(S().sector).where === 'India' && (S().users || 0) > 3000,
      title: 'Many of your customers do not think in the language you answer in',
      lines: [['supl', 'A woman wrote to us four times in her own language. We sent the same English reply four times. Her son wrote the fifth letter for her, in English, and it was not polite.']],
      build: () => ({ text: `${S().co} is in ${towns().length} cities now. Every reply still goes out in the languages head office speaks.` }),
      c: [{ l: 'Hire people who speak each language, in the cities where it is spoken', fx: { opsPct: 3, usersPct: 6 }, t: 'Complaints get shorter. People explain a problem better in the language they are angry in.' },
        { l: 'Let a machine translate, and check one reply in twenty', get odds() { return towns().length > 8 ? 0.4 : 0.6; }, win: { fx: { usersPct: 5 }, t: 'It is not elegant. It is understood.' }, lose: { fx: { hype: -7, usersPct: -2 }, t: 'It tells a customer that her order is “deceased”. The screenshot travels through three states.' } },
        { l: 'Keep to the languages you can do well, and say so on every page', fx: { usersPct: -3, morale: 3 }, t: 'Some customers leave for someone who speaks to them. The support team stops guessing.' }],
      learn: 'About one person in ten in India speaks English. A reply in the customer’s own language keeps customers that a discount does not.' },
    { id: 'sc_city1', arc: ['Run by phone', 1, 2], when: () => big(50, 30) && !!unrun() && !fl('scCity'),
      build: () => {
        const c = unrun(), name = { scCityN: c };
        return { title: `${c} brings in half of what it should`, text: 'Nobody there has done anything wrong. Nobody has done anything at all, which is the problem.',
          lines: [['opsl', `Same product, same price, and every month ${c} does half of what the cities around it do. Nobody from here has ever lived there. We run it by phone.`], ['you', 'Who do customers there call?'], ['opsl', 'Us. We call back in the afternoon.']],
          c: [{ l: `Stop spending in ${c}, and serve it from head office`, fx: { opsPct: -3, usersPct: -4 }, flag: { scCity: 'thin', ...name }, t: 'The sign stays up, and the phone still rings here. The money saved shows in the first month. The customers lost show in the sixth.' },
            { l: 'Send your best operator there for a year, with a free hand', get odds() { return S().morale >= 60 ? 0.6 : 0.4; }, win: { fx: { usersPct: 7, morale: 3 }, flag: { scCity: 'fixed', ...name }, t: `It was never the product. ${c} had been run from a spreadsheet, by people who had visited twice.` }, lose: { fx: { usersPct: -2, morale: -5 }, flag: { scCity: 'stuck', ...name }, t: 'A year later the numbers are the same, and head office has missed its best operator every single week.' } },
            { l: `Hire someone from ${c} to run it their own way, and stop sending rules`, fx: { opsPct: 2, usersPct: 3, hype: -3 }, flag: { scCity: 'own', ...name }, t: 'They change the hours, the pitch and the colour of the door. Head office hears about it from customers.' }] };
      },
      learn: 'A city that underperforms for years is usually a question about who runs it, and from where, before it is a question about the city.' },
    { id: 'sc_city2', arc: ['Run by phone', 2, 2], when: () => S().phase === 'hq' && ['thin', 'own'].includes(fl('scCity')) && towns().includes(unrun()) && ago('scCity') >= 10,
      build: () => {
        const c = unrun();
        return fl('scCity') === 'thin' ? { title: `Somebody else has a queue in ${c}`, text: `One of your own customers there got tired of waiting for an answer from ${S().city}, and started the same thing from a room above a pharmacy. People in ${c} ask them whether they are “the new ${S().co}”.`, c: [
              { l: 'Buy them, at the price they have earned', fx: { cashPct: -7, usersPct: 7 }, t: 'They make you sit through the whole presentation first. It is your own, with the mistakes taken out.' },
              { l: 'Ask them what you got wrong, and read the answer out at head office', fx: { usersPct: 3, morale: -4 }, t: 'It runs to four pages. Nobody enjoys the reading. Two other cities change how they work that month.' },
              { l: `Open properly in ${c}, and compete`, odds: 0.4, win: { fx: { usersPct: 6 }, t: 'The city turns out to be big enough for two. It took both of you to prove it.' }, lose: { fx: { cashPct: -5, hype: -4 }, t: 'They know every customer by name. You know them by number.' } }] }
          : { title: `${c} has caught up, and it does nothing your way`, text: 'The person you hired there has turned it around. They would like to know why the other cities are still sent the rules they threw away.', c: [
              { l: 'Make their way the rule everywhere', odds: 0.5, win: { fx: { usersPct: 6, morale: 3 }, t: 'Most of it travels. The colour of the door does not.' }, lose: { fx: { morale: -6, usersPct: -2 }, t: 'What worked because they chose it does not work because you sent it.' } },
              { l: 'Bring them to head office to run every city', fx: { usersPct: 5, morale: -4 }, t: `${c} sags the month they leave. Three people at head office find they now report to somebody new.` },
              { l: 'Leave them alone, and pay them what the turnaround was worth', fx: { cashPct: -4, morale: 5 }, t: 'The other cities hear the number. Two of them ask to be left alone as well.' }] };
      } },
    { id: 'sc_ribbon', arc: ['The photograph', 1, 1], cty: ['in'], when: () => big(54, 40) && (S().hype || 0) >= 30,
      title: 'A minister wants to be photographed with you',
      lines: [['opsl', 'His office wants a stage, a ribbon and forty minutes. They have also asked what colour the backdrop will be.']],
      build: () => ({ text: `An election is a few months away. ${S().co} was started in ${S().city} and gives work to ${people()} people, and that is a good photograph.` }),
      c: [{ l: 'Build the stage, and stand on it with him', fx: { hype: 9, usersPct: 2, morale: -2 }, later: 'ministerPhoto', t: 'The picture is on every front page in the state. He calls you “the pride of this city”. You have met him once.' },
        { l: 'Welcome him on an ordinary working day: no stage, no press', fx: { morale: 4, hype: -2, usersPct: -2 }, t: 'He stays for eleven minutes. A file of yours that had been moving stops moving for a while.' },
        { l: 'Be travelling that day, and let your head of operations host', fx: { hype: 3, morale: -4 }, t: 'Somebody else stands on the stage and smiles for forty minutes on your behalf. You owe a very large favour.' }],
      learn: 'Governments change and photographs do not. A company that is polite to every party and close to none waits longer for favours, and never has to explain an old picture.' },
    { id: 'sc_join1', arc: ['The joining date', 1, 2], cty: ['in'], when: () => big(48, 60) && !growing() && !fl('scJoin'),
      build: () => ({ title: `${G.fmt(Math.max(6, Math.round((G.heads() + G.staffN()) * 0.1)))} graduates are waiting for a joining date`, text: 'There is no work for them until the numbers turn. Each of them is at home, telling relatives that it is only a formality.' }),
      lines: [['hr', 'We made the offers on campus in the good months. They turned down other jobs. Their parents have told the neighbours.']],
      c: [{ l: 'Bring them all in on the day you promised', fx: { opsPct: 3, morale: 4 }, flag: { scJoin: 'kept' }, t: 'There are not enough chairs for a week. On day three one of them fixes something that had been broken since before they applied.' },
        { l: 'Push the date by six months, and pay a stipend until then', fx: { cashPct: -2, hype: -3 }, pro: ['no new salaries for six months'], flag: { scJoin: 'late' }, t: 'Most of them wait. The best few do not have to, and do not.' },
        { l: 'Withdraw the offers, with a letter you sign yourself', fx: { hype: -5, morale: -3 }, pro: ['no new salaries'], flag: { scJoin: 'withdrew' }, t: 'It is a kind letter. One of them posts it. It is still a kind letter.' }],
      learn: 'An offer made on campus is read by the whole batch and remembered by the next five. Offer fewer than you could carry in a bad year.' },
    { id: 'sc_join2', arc: ['The joining date', 2, 2], cty: ['in'], when: () => S().phase === 'hq' && ['late', 'withdrew'].includes(fl('scJoin')) && ago('scJoin') >= 9,
      title: 'The colleges have a long memory',
      lines: [['hr', 'Three placement offices have moved us to the last day. By the last day, the people we want have gone.']],
      build: () => ({ text: fl('scJoin') === 'withdrew' ? 'The letter you signed is still the first thing anyone finds when they search for a job here.' : 'You kept your word, six months late. On campus it is told as a story about the six months.' }),
      c: [{ l: 'Go back to each college yourself, and take the questions', get odds() { return fl('scJoin') === 'late' ? 0.65 : 0.35; }, win: { fx: { hype: 6, morale: 3 }, t: 'The hardest question comes from a student in the back row. You offer her a job from the stage.' }, lose: { fx: { hype: -4, morale: -2 }, t: 'They are polite. The hall is half empty, and the half that came already knows the story.' } },
        { l: 'Stop hiring from campuses, and take people with two years behind them', fx: { opsPct: 2, usersPct: 3 }, t: 'They cost more and need less. Nobody under twenty-five has joined in a year, and it is starting to show at lunch.' },
        { l: 'Pay the best students to spend a summer with you first', fx: { cashPct: -3, hype: 4 }, t: 'Twelve come. Nine go back and tell their batch what it was actually like.' }] },
  ];
}
