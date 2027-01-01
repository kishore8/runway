/*
 * The week on Runway: one shared world event a week, the same for every founder playing. It arrives
 * in your inbox the first time you play that week, and stays the talk of the leagues until Monday.
 * Built from things that really move startups: rates, hype waves, outages, talent wars, rules.
 * make(x) gets {co, rival, campus, users}. Choices use the same effects as every other message.
 */
/* the garage version of "big tech is hiring again": one person, by name, or only you */
const hiringAgain = (x: any) => ({
  title: 'This week: big tech is hiring again',
  text: `Large companies reopened hiring with big offers. ${x.mate ? `A recruiter wrote to ${x.mate} twice this week.` : 'A recruiter wrote to you twice this week.'}`,
  c: x.mate
    ? [
        { l: `Pay ${x.mate} a little more`, fx: { salPct: 3, morale: 5 }, t: `${x.mate} deletes the email. Your monthly costs go up a little.` },
        { l: `Ask ${x.mate} what would make them stay`, odds: 0.65, win: { fx: { morale: 3 }, t: `It was never about money. ${x.mate} wants to see this work.` }, lose: { fx: { morale: -4 }, t: `${x.mate} stays, but keeps the recruiter’s number.` } },
        { l: 'Say nothing about it', fx: { morale: -3 }, t: `${x.mate} notices that you did not ask.` },
      ]
    : [
        { l: 'Take one call, to know what you are worth', odds: 0.5, win: { fx: { morale: 4 }, t: 'The offer is good. You turn it down, and it feels good.' }, lose: { fx: { morale: -4 }, t: 'The offer is very good. You think about it all week.' } },
        { l: 'Tell investors what you turned down', fx: { hype: 3, morale: -2 }, t: 'It makes a good story. It is harder to tell on a slow day.' },
        { l: 'Delete the email', fx: {}, t: 'You get back to work.' },
      ],
});
export const WORLD = [
  { id: 'rates', n: 'Interest rates go up', make: (x: any) => ({
    title: 'This week: the central bank raises rates',
    text: 'Borrowing just got more expensive. Investors are already saying "path to profit" in every meeting, and some customers are delaying purchases.',
    c: [
      { l: 'Cut spending now, before you have to', fx: { opsPct: -3, morale: -2 }, t: 'You trim early. It stings, but your runway gets longer.' },
      { l: 'Use it: pitch a cheaper plan', odds: 0.6, win: { fx: { usersPct: 4 }, t: 'Budget-conscious customers switch to you.' }, lose: { fx: { cashPct: -2 }, t: 'The cheaper plan mostly cannibalises your own customers.' } },
      { l: 'Change nothing', fx: { hype: -1 }, t: 'You wait it out.' },
    ],
  }) },
  { id: 'aihype', n: 'An AI hype wave', make: (x: any) => ({
    title: 'This week: everyone wants "AI"',
    text: 'A new AI model went viral. Investors ask every founder what their AI story is, and customers are curious too.',
    c: [
      { l: 'Ship one small, real AI feature', fx: { cashPct: -2, hype: 4 }, t: 'A modest feature that actually works. People notice the honesty.' },
      { l: 'Rebrand as an AI company', odds: 0.4, win: { fx: { hype: 9 }, t: 'The rebrand lands. Inbound doubles for a week.' }, lose: { fx: { hype: -6, morale: -3 }, t: 'Customers see through it, and so does your team.' } },
      { l: 'Ignore the noise', fx: {}, t: 'You keep building what customers asked for.' },
    ],
  }) },
  { id: 'outage', n: 'A big cloud outage', make: (x: any) => ({
    title: 'This week: a major cloud provider goes down',
    text: `Half the internet was down for six hours, including parts of ${x.co}. Customers want to know what happened.`,
    c: [
      { l: 'Write an honest public post-mortem', fx: { hype: 3, morale: -2 }, t: 'Customers appreciate the honesty. A few even share it.' },
      { l: 'Pay for a backup provider', fx: { opsPct: 2, morale: 1 }, t: 'Next time, you will stay up.' },
      { l: 'Say nothing, it was not your fault', fx: { usersPct: -1 }, t: 'Some customers quietly leave.' },
    ],
  }) },
  { id: 'talent', n: 'A talent war', make: (x: any) => (x.small ? hiringAgain(x) : {
    title: 'This week: big tech is hiring again',
    text: `Large companies reopened hiring with big offers. ${x.rival || 'Your rivals'} are losing people. Your team is getting recruiter messages too.`,
    c: [
      { l: 'Give everyone a small raise', fx: { salPct: 3, morale: 5 }, t: 'Nobody leaves. Payroll goes up a little.' },
      { l: 'Hold an honest all-hands about the plan', odds: 0.65, win: { fx: { morale: 3 }, t: 'People stay for the mission.' }, lose: { fx: { morale: -4 }, t: 'Two good people take the offers anyway.' } },
      { l: 'Do nothing', fx: { morale: -3 }, t: 'Your team notices you did not notice.' },
    ],
  }) },
  { id: 'festive', n: 'A shopping season', make: (x: any) => ({
    title: 'This week: the big shopping season starts',
    text: 'Consumer spending jumps for a few weeks. Ad prices jump with it.',
    c: [
      { l: 'Run a short, focused campaign', fx: { cashPct: -2, usersPct: 4 }, t: 'Expensive clicks, but real customers.' },
      { l: 'Offer a festive discount', fx: { usersPct: 3, hype: 1, cashPct: -2 }, t: 'New customers, at a lower price.' },
      { l: 'Sit this one out', fx: {}, t: 'You save your money for a quieter month.' },
    ],
  }) },
  { id: 'rule', n: 'A new data rule', make: (x: any) => ({
    title: 'This week: a new data protection rule',
    text: 'The government published new rules on how companies store personal data. You have a few months to comply.',
    c: [
      { l: 'Do it this quarter, and delay what the team was building', fx: { cashPct: -1, usersPct: -2, hype: 3 }, t: 'The next release slips by six weeks. Bigger customers like that you went first.' },
      { l: 'Leave it until the deadline, and ship first', odds: 0.7, win: { fx: { usersPct: 1, morale: -2 }, t: 'The release goes out. The last week before the deadline is a long one.' }, lose: { fx: { cashPct: -3, hype: -3 }, t: 'An audit finds gaps. A fine and a bad headline.' } },
    ],
  }) },
  { id: 'winter', n: 'A funding winter', make: (x: any) => ({
    title: 'This week: funding dries up',
    text: 'Two big funds paused new investments. Founders everywhere are being told to "extend runway".',
    c: [
      { l: 'Plan for 24 months without new money', fx: { opsPct: -2, morale: -1 }, t: 'Harder now, safer later.' },
      { l: 'Raise from angels before it gets worse', odds: 0.5, win: { fx: { cashPct: 6, own: -2 }, t: 'You close a small round just in time.' }, lose: { fx: { morale: -2 }, t: 'Every meeting ends with "come back later".' } },
      { l: 'Keep your plan', fx: {}, t: 'You hold your course.' },
    ],
  }) },
  { id: 'viral', n: 'A viral founder post', make: (x: any) => ({
    title: 'This week: a founder post goes viral',
    text: 'A founder wrote openly about almost running out of money. Thousands shared it. Everyone is talking about honesty in startups.',
    c: [
      { l: 'Share your own real story', odds: 0.6, win: { fx: { hype: 7 }, t: 'It resonates. People want to work with you.' }, lose: { fx: { hype: -2 }, t: 'It gets a few likes and a few rude replies.' } },
      { l: 'Invite them for a talk with your team', fx: { morale: 4, cash: -50000 }, t: 'Your team leaves inspired.' },
      { l: 'Keep your head down', fx: {}, t: 'You get back to work.' },
    ],
  }) },
];
/** Monday-start week number from a day number (day 0 was a Thursday). */
export const weekOfDay = (d: any) => Math.floor((d + 3) / 7);
export const worldOfWeek = (w: any) => WORLD[((w * 7) % WORLD.length + WORLD.length) % WORLD.length];
