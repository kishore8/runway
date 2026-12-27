/*
 * Stories for years four to ten.
 *
 * By the seventh year more than four decisions in ten had been seen before in the same company, and there were half as many of
 * them as in the second year. These are about what is new when nothing is new: a company that runs without you, an advert that
 * stopped being true, a rival who has become the only person who understands your week.
 *
 * Same shape and rules as scale-stories.ts: each is told once, some in two parts where the second remembers the first, every
 * option is right for some company and none is free. Country neutral, and true for any trade.
 */
export function lateArcs(G: any) {
  const S = () => G.S(), fl = (k: any) => G.fl(k), ago = (k: any) => G.ago(k), mi = () => S().mi || 0;
  const people = () => G.fmt(G.heads() + G.staffN());
  const big = (m: number, n = 25) => S().phase === 'hq' && mi() >= m && G.heads() + G.staffN() >= n;
  const rival = () => S().rival?.n || G.cname('kabir');
  const years = () => Math.max(3, Math.floor(mi() / 12));
  const tired = () => (S().morale || 0) < 50;

  return [
    /* ---------- the only person who understands ---------- */
    { id: 'lt_lunch1', arc: ['Lunch', 1, 2], when: () => big(40) && !fl('ltLunch') && !!S().rival?.n,
      build: () => ({ title: `The person who runs ${rival()} wants to have lunch`, text: `No agenda, no lawyers, a place neither of you would be seen in. The message ends: “I think you are the only other person who knows what this is like.”` }),
      lines: [['intern', 'It could be a trap. It could also be lunch.']],
      c: [{ l: 'Go, and mostly listen', fx: { morale: 5, hype: -3 }, flag: { ltLunch: 'listen' }, t: 'You talk about sleep for an hour. Neither of you mentions prices. You are lighter all week and tell nobody why.' },
        { l: 'Go, and tell everyone that you went', fx: { hype: 5, morale: -4 }, flag: { ltLunch: 'open' }, t: 'By evening there is a photograph. Your sales team wants to know whose side you are on.' },
        { l: 'Say no, kindly', fx: { morale: -2, usersPct: 2 }, flag: { ltLunch: 'no' }, t: 'You work through lunch. It is a very productive Tuesday, and you remember nothing about it.' }],
      learn: 'Founders are often lonely in a way their own team cannot help with. The people who understand are sometimes on the other side.' },
    { id: 'lt_lunch2', arc: ['Lunch', 2, 2], when: () => big(48) && !!fl('ltLunch') && ago('ltLunch') >= 9 && !!S().rival?.n,
      build: () => {
        const how = fl('ltLunch');
        return how === 'listen'
          ? { title: `${rival()} is about to close a whole department, and you hear it first`, text: `The call comes on a Sunday. Good people, all of them, and nobody outside knows yet. “I would rather they went to you.”`, c: [
              { l: 'Take as many as you can', fx: { cashPct: -5, usersPct: 7, morale: -3 }, t: 'They arrive together on a Monday with their own mugs. Your people make room, some of them slowly.' },
              { l: 'Take the best few, and say so', fx: { cashPct: -2, usersPct: 3, morale: -1 }, t: 'You choose five. You remember the faces of the others for longer than you expected.' },
              { l: 'Thank them, and keep it to yourself', fx: { morale: 4, hype: -2 }, t: 'You keep your word. Two months later it is in the news, and nobody ever learns that you knew.' }] }
          : how === 'open'
            ? { title: `${rival()} has told a full room about that lunch`, text: `On a stage, with a microphone. In their version you were tired, and asked how they manage it. It is very nearly true.`, c: [
                { l: 'Tell your version, with a smile', odds: 0.55, win: { fx: { hype: 8 }, t: 'You say: “I was tired. I had just won their biggest customer.” The clip travels.' }, lose: { fx: { hype: -7 }, t: 'It sounds rehearsed, because it is.' } },
                { l: 'Say it is true, and that you were tired', fx: { morale: 6, hype: -4 }, t: 'Three of your managers book their holidays the same afternoon.' },
                { l: 'Say nothing, and go after their customers', fx: { usersPct: 4, morale: -4 }, t: 'Your sales team has waited a year for that sentence.' }] }
            : { title: `${rival()} found somebody else to have lunch with`, text: `It was a company bigger than both of you. They are selling side by side from next month, and there is a photograph of two people laughing.`, c: [
                { l: 'Write to them now, and ask for that lunch', odds: 0.45, win: { fx: { usersPct: 5, hype: 2 }, t: 'You split the coffee and a list of towns. Both of you keep to it, mostly.' }, lose: { fx: { hype: -4, morale: -2 }, t: 'The reply is one line: “It was a good place. You would have liked it.”' } },
                { l: 'Find a partner of your own', fx: { cashPct: -3, usersPct: 4 }, t: 'It takes a quarter and three lawyers. The photograph is less good.' },
                { l: 'Let the product answer', fx: { morale: 4, usersPct: -3 }, t: 'Everybody works late, by choice. You lose some customers to the photograph and keep the ones who read.' }] };
      } },
    /* ---------- a company that runs without you ---------- */
    { id: 'lt_deputy', arc: ['The good week', 1, 1], when: () => big(44, 30),
      title: 'You were ill for a week, and nobody noticed',
      lines: [['opsl', 'We noticed. We just did not need to call.']],
      build: () => ({ text: `Nothing waited for you. Two decisions you would have made were made, and one of them was better than yours. ${S().co} has ${people()} people, and for five days it did not have you.` }),
      c: [{ l: 'Take the hint, and work on what comes next', fx: { usersPct: 4, morale: -3, hype: 2 }, t: 'You move to a small room with a whiteboard. People lower their voices when they pass it.' },
        { l: 'Give the title to the person who ran it', fx: { morale: 7, hype: -3, opsPct: 1 }, t: 'They cry, and then ask for a budget. The first thing they change is something you invented.' },
        { l: 'Go back to checking everything', fx: { opsPct: -2, morale: -6 }, pro: ['small mistakes stop'], t: 'You find eleven small mistakes. You also find that people have started waiting for you again.' }],
      learn: 'A company that runs for a week without its founder is the thing you were trying to build. It rarely feels like it.' },
    { id: 'lt_who', arc: ['New here', 1, 1], when: () => big(52, 40),
      title: 'Somebody in the lift asked what you do here',
      lines: [['intern', 'She was very polite. She held the door for you.']],
      build: () => ({ text: `She joined on Monday. There are ${people()} people now, and most of them have only ever seen you on a slide.` }),
      c: [{ l: 'Have breakfast with every new group', fx: { morale: 7, usersPct: -3 }, t: 'You lose two mornings a week. People begin to finish your sentences, correctly.' },
        { l: 'Write down what this place is for, on one page', fx: { hype: 3, morale: 3, cashPct: -1, usersPct: -1 }, t: 'It takes a month to write one page. Somebody frames it. Somebody else corrects the spelling.' },
        { l: 'Leave it. She will learn', fx: { usersPct: 2, morale: -4 }, t: 'She does. She learns it from the person next to her, who learned it from somebody who left.' }] },
    { id: 'lt_form', arc: ['The form', 1, 1], when: () => big(48, 35),
      title: 'There is now a form for asking for a form',
      lines: [['hr', 'I wrote it as a joke. Forty people have filled it in.']],
      build: () => ({ text: `Every rule at ${S().co} was written the day after something went wrong, by somebody sensible. Together they mean that buying a chair takes nineteen days.` }),
      c: [{ l: 'Burn the rule book, and trust people', odds: 0.6, win: { fx: { morale: 8, usersPct: 3 }, t: 'For a month it is frightening. Then somebody buys a chair, and it is just a chair.' }, lose: { fx: { cashPct: -4, morale: -2 }, t: 'Somebody buys nine hundred chairs.' } },
        { l: 'One new rule: for every rule in, two go out', fx: { morale: 4, opsPct: 1 }, t: 'Meetings about rules become the most popular meetings in the company.' },
        { l: 'Keep them. They were written for a reason', fx: { opsPct: -2, morale: -4 }, pro: ['the same mistakes do not come back'], t: 'Nothing goes wrong, slowly.' }] },
    { id: 'lt_liked', arc: ['Everyone’s favourite', 1, 1], when: () => big(42, 25),
      title: 'The person everybody loves has done nothing since spring',
      lines: [['hr', 'He organised the cricket. He remembers every birthday. I looked for the work, and there is no work.']],
      text: 'He was here when it was hard. Half the building would call him their best friend. The other half does his job, and has started to say so.',
      c: [{ l: 'Tell him the truth, and give him three months', odds: 0.5, win: { fx: { morale: 7, usersPct: 2 }, t: 'He goes quiet, and then he goes back to work. In the autumn he thanks you.' }, lose: { fx: { morale: -8 }, t: 'He tells everyone, one at a time, with tears. You are the villain of a very good story.' } },
        { l: 'Make the birthdays his real job', fx: { morale: 5, opsPct: 1, hype: -1 }, t: 'He is superb at it. The people who did his work ask what their hobbies are worth.' },
        { l: 'Let him go, with a generous goodbye', fx: { cashPct: -2, morale: -5, usersPct: 4 }, t: 'The party is the best one you have ever had. He organised it.' }],
      learn: 'Everyone who carries the extra work already knows. What they are watching is how long you take to notice.' },
    /* ---------- promises that got old ---------- */
    { id: 'lt_old1', arc: ['The first price', 1, 2], when: () => big(38) && !fl('ltOld') && (S().users || 0) > 500,
      title: 'Your oldest customers pay half of what new ones pay',
      lines: [['salesl', 'You promised them that price for life. In an email. With three exclamation marks.']],
      build: () => ({ text: `They came when nobody else did. ${years()} years on they cost more to look after than they bring in, and there are a lot of them.` }),
      c: [{ l: 'Raise it for everyone, and explain why', fx: { cashPct: 6, usersPct: -5, hype: -3 }, flag: { ltOld: 'raise' }, t: 'Most of them stay. The ones who leave write long letters, and the letters are fair.' },
        { l: 'Keep the promise', fx: { cashPct: -3, hype: 3, morale: 3 }, flag: { ltOld: 'keep' }, t: 'Finance shows you the number again every quarter. You keep the email in a drawer.' },
        { l: 'Offer them something better for the new price', fx: { cashPct: 2, usersPct: -2, opsPct: 1 }, flag: { ltOld: 'offer' }, t: 'About half say yes. The other half would like it noted that they were here first.' }],
      learn: 'A lifetime promise is priced by the person you were when you made it. Keeping it is a cost; breaking it is a different one.' },
    { id: 'lt_old2', arc: ['The first price', 2, 2], when: () => big(46) && ['raise', 'keep'].includes(fl('ltOld')) && ago('ltOld') >= 8,
      build: () => fl('ltOld') === 'raise'
        ? { title: 'One of your first customers has framed your old email', text: 'The one with the promise in it. It hangs behind the counter, next to the new bill. People have started sending each other the photograph.', c: [
            { l: 'Give the old price back to the first hundred', fx: { cashPct: -3, hype: 6, usersPct: 1 }, t: 'They put up a second frame. Somebody asks what happened to customer one hundred and one.' },
            { l: 'Go there, and explain it in person', odds: 0.6, win: { fx: { hype: 7, morale: 3 }, t: 'You stay for two hours and fix something that had been broken since the first year.' }, lose: { fx: { hype: -5, morale: -2 }, t: 'Somebody films the part where you look at your watch.' } },
            { l: 'Let it pass', fx: { hype: -6, usersPct: 2 }, t: 'It passes. The frame stays up.' }] }
        : { title: 'Your oldest customers have started bringing their friends', text: 'They tell people the story of the email. New customers arrive already trusting you, and asking for the old price.', c: [
            { l: 'Give it to them too, for a season', fx: { usersPct: 9, cashPct: -5 }, t: 'It is your busiest season, and the least profitable one.' },
            { l: 'Say no, and thank the ones who sent them', fx: { usersPct: 3, hype: 2, cashPct: -1 }, t: 'You send each of them something small with a handwritten card. Your hand hurts for a week.' },
            { l: 'Ask them to tell the story in your adverts', fx: { hype: 8, usersPct: 2, morale: -3 }, t: 'They are wonderful in it. One of them asks, off camera, whether this is work.' }] } },
    { id: 'lt_advert', arc: ['The small print', 1, 1], when: () => big(56),
      title: 'Your own advert is not true any more',
      lines: [['opsl', '“Answered by a person, every time.” That was true when it was you.']],
      text: 'Nobody lied. The line went up years ago and the company grew underneath it. It is still the reason one customer in five gives for choosing you.',
      c: [{ l: 'Make it true again', fx: { cashPct: -5, usersPct: 4, morale: 3 }, t: 'It is the most expensive sentence you have ever bought. People ring just to check.' },
        { l: 'Take the line down', fx: { usersPct: -4, hype: -2, morale: 5 }, t: 'Nobody outside mentions it. Inside, somebody puts the old poster up by the kettle, as a dare.' },
        { l: 'Leave it, and hope', odds: 0.45, win: { fx: { usersPct: 4 }, t: 'Another year goes by. It is a very good line.' }, lose: { fx: { hype: -10, usersPct: -3 }, t: 'A customer counts how long it takes to reach a person, and publishes the number.' } }] },
    /* ---------- the world outside ---------- */
    { id: 'lt_dark', arc: ['Two days', 1, 1], when: () => big(36),
      title: 'The whole city has had no power for two days',
      lines: [['opsl', 'We can run half of it by hand. Choose which half.']],
      build: () => ({ text: `The streets are quiet and very dark. Your people have families at home. Your customers have nobody else to call.` }),
      c: [{ l: 'Send everyone home, on full pay', fx: { morale: 9, usersPct: -5 }, t: 'One of your neighbours stays open and does very well. Your people do not forget which one you were.' },
        { l: 'Keep going for the customers who need it most', fx: { usersPct: 4, hype: 4, morale: -7 }, t: 'There are candles on the desks. It would look romantic if anybody had slept.' },
        { l: 'Open the building to the whole street', fx: { hype: 7, cashPct: -4 }, t: 'The generator charges four hundred phones. By the second night somebody’s grandmother is in charge of the food.' }] },
    { id: 'lt_school', arc: ['The assembly', 1, 1], when: () => big(50),
      title: 'Your old school wants you to speak',
      lines: [['hr', 'The teacher who said you would not amount to much is introducing you. She does not remember saying it.']],
      build: () => ({ text: `Six hundred children, and one question that is not on the list: “Is it worth it?” It has been ${years()} years, and you have not been asked that before.` }),
      c: [{ l: 'Tell them yes', fx: { hype: 5, morale: -2 }, t: 'It is a good speech. On the way home you wonder which part of it you would sign.' },
        { l: 'Tell them what it cost', fx: { morale: 6, hype: -3 }, t: 'The hall is very quiet. That evening somebody from your own team writes to say thank you.' },
        { l: 'Offer three of them a summer job instead of an answer', fx: { cashPct: -1, morale: 3, usersPct: -1, hype: 1 }, t: 'One of them finds a mistake in your prices on her second day.' }] },
    { id: 'lt_apply', arc: ['Two thousand letters', 1, 1], when: () => big(40),
      title: 'Two thousand people applied, and it is the same letter',
      lines: [['hr', 'A machine wrote them. A machine sorted them. I would like to meet a human being.']],
      build: () => ({ text: `${S().co} needs good people, and every one of these letters says so beautifully. Somewhere in the pile are the ten you want.` }),
      c: [{ l: 'Ask everyone to come in and do the work for a day, paid', fx: { cashPct: -3, usersPct: 5, morale: 1 }, t: 'The best one wrote the worst letter. She had written it herself.' },
        { l: 'Hire only through people you already have', fx: { morale: 5, hype: -4 }, t: 'It is quick, and everybody gets on. After a year you notice that everybody also agrees.' },
        { l: 'Let the machine choose', odds: 0.5, win: { fx: { usersPct: 5, opsPct: -1 }, t: 'Eight of the ten are excellent. Nobody can explain how it chose, including the machine.' }, lose: { fx: { morale: -5, cashPct: -2 }, t: 'All ten write beautiful letters. Three of them can also do the job.' } }] },
    /* ---------- the corner nobody looks at ---------- */
    { id: 'lt_corner1', arc: ['The forgotten corner', 1, 2], when: () => big(58, 30) && !fl('ltCorner'),
      title: 'A corner of the company you forgot about is doing very well',
      lines: [['fin', 'Four people. No budget since the second year. They have been paying for the coffee.']],
      text: 'You started it one weekend and never closed it. They stopped asking for things a long time ago. Customers love it, in a small way.',
      c: [{ l: 'Give them money and people', fx: { cashPct: -5, usersPct: 5, morale: -2 }, flag: { ltCorner: 'grow' }, t: 'They thank you. They look the way people look when a quiet beach gets a road.' },
        { l: 'Leave them exactly as they are', fx: { morale: 4, hype: -1 }, flag: { ltCorner: 'leave' }, t: 'You walk past sometimes, slowly. They pretend not to see you.' },
        { l: 'Sell it to the four of them', fx: { cashPct: 4, usersPct: -3, morale: 2 }, flag: { ltCorner: 'sell' }, t: 'They pay with their savings and a promise. On the first day they paint the door.' }],
      learn: 'What grows without attention tells you something about the market, and something about attention.' },
    { id: 'lt_corner2', arc: ['The forgotten corner', 2, 2], when: () => big(66) && ['grow', 'sell'].includes(fl('ltCorner')) && ago('ltCorner') >= 10,
      build: () => fl('ltCorner') === 'grow'
        ? { title: 'The corner has forty people, and has stopped being special', text: 'It has a manager, a plan and a weekly report. Two of the original four have resigned. The numbers are fine. They are only fine.', c: [
            { l: 'Give the last two a new room and no plan', fx: { cashPct: -2, morale: 6, usersPct: -1 }, t: 'They choose the one with no window. Nobody has asked them for a report yet, and it is killing you.' },
            { l: 'Fold it into the rest of the company', fx: { opsPct: -2, usersPct: -4 }, t: 'It is tidy. A few hundred customers write to ask where it went.' },
            { l: 'Push it until it is as big as everything else', odds: 0.4, win: { fx: { usersPct: 12, hype: 4 }, t: 'By winter there are two companies in the building, and one of them is the corner.' }, lose: { fx: { cashPct: -6, morale: -4 }, t: 'It was the right size before.' } }] }
        : { title: 'The four of them have come back with an offer', text: 'They have eleven people and a queue. They would like to use your name again, and they are prepared to pay for it.', c: [
            { l: 'Lend them the name, for a share of every sale', fx: { cashPct: 5, hype: -3 }, t: 'It arrives every month, small and exactly on time.' },
            { l: 'Ask to buy it back', odds: 0.35, win: { fx: { cashPct: -6, usersPct: 11 }, t: 'They ask for twice what they paid, and for the door to stay that colour.' }, lose: { fx: { hype: -3, morale: -2 }, t: 'They laugh, kindly. “We were free for a reason.”' } },
            { l: 'Let them have it for nothing', fx: { morale: 6, hype: 2, usersPct: -2 }, t: 'There is a small sign by their door that says who believed in them. It is not entirely accurate.' }] } },
    { id: 'lt_tenyear', arc: ['The same desk', 1, 1], when: () => big(80, 30) && tired(),
      title: 'You have started counting the days',
      lines: [['hr', 'You asked me how much holiday you have left. It is all of it. Since the beginning.']],
      build: () => ({ text: `Nobody has done anything wrong. You drive to ${S().co}, sit in the car for a few minutes, and then go in. It has been like that since the rains.` }),
      c: [{ l: 'Take two months off, properly', fx: { morale: 11, usersPct: -5, hype: -2 }, t: 'By the third week you dream about something else. On the first morning back you do not sit in the car.' },
        { l: 'Change your job, not your company', fx: { morale: 7, opsPct: 2 }, t: 'You go back to talking to customers all day. Somebody else has your calendar, and is welcome to it.' },
        { l: 'Say nothing. It will pass', fx: { usersPct: 2, morale: -5 }, t: 'You are very efficient that quarter. People stop bringing you ideas.' }] },
  ];
}
