/*
 * People: the first hires (and a co-founder, if you took one) are named, each with one trait.
 * Every few months one of them comes to you with something, as a message in the inbox. You can
 * answer, or ignore it until it expires (then the last choice happens by default).
 *
 * make(p, ctx) returns {title, text, c:[choices]}. ctx: {sal: their monthly salary, rival: rival name}.
 * Choice extras the engine understands: act:'leave' (they quit), trust: +/- (their trust in you),
 * refer: true (a referral joins after a short notice period, no hiring fee).
 */
export const TRAITS = {
  ambitious: 'Ambitious: wants to grow fast, and to be paid for it.',
  restless: 'Restless: always one good offer away from leaving.',
  perfectionist: 'Perfectionist: brilliant work, burns out if pushed.',
  loyal: 'Loyal: in it for the long run, brings people with them.',
  steady: 'Steady: quietly holds things together.',
};
export const TRAIT_KEYS = Object.keys(TRAITS);

/* The same argument with a co-founder, the second time and after. What was said last time is in what they remember, and it
   is not the same conversation. Null the first time. */
const ARGUED = ['backed my plan over yours', 'overruled me on focus', 'agreed we would review the plan together', 'let me decide about cities', 'asked somebody else to listen to us both'];
export function differed(p: any, x: { why?: string } = {}) {
  const before = (p.mem || []).filter((e: any) => ARGUED.includes(e.m)), last = before[before.length - 1];
  if (!last) return null;
  const then = last.m.replace(/\bmy\b/g, 'their').replace(/\bme\b/g, 'them').replace(/\bI\b/g, 'they').replace('over yours', 'over your own'), why = x.why ? x.why + ' ' : '';
  const focus = { partnerPlan: 'focus', m: 'let me decide about cities', fx: { morale: 2, hype: -3 }, trust: 13 }, grow = { partnerPlan: 'grow', m: 'overruled me on focus', fx: { hype: 4 }, trust: -14 };
  if (before.length % 2) return {
    title: `${p.n} has stopped arguing about cities`,
    text: `${why}Last time you ${then}. Since then ${p.n} says “your call” in every meeting, and means something else by it.`,
    c: [
      { l: 'Say that cities are their decision for six months', ...focus, t: `${p.n} says no to the first one within the week. Launching one yourself before then costs 20 trust.` },
      { l: 'Say it is your call, and say what you are aiming for', ...grow, t: `10% more sales and 50 or more morale in six months. ${p.n} writes both down, and the date.` },
      { l: 'Ask what they would say if they were not being polite', m: 'asked somebody else to listen to us both', fx: { morale: -3 }, trust: 8, t: 'It takes two hours and the door is not as thick as you thought.' },
    ],
  };
  return {
    title: `${p.n} said it in front of everyone`,
    text: `${why}“We have had this argument before, and last time you ${then}.” The whole team heard it. They are looking at their screens now.`,
    c: [
      { l: 'Agree, out loud, and stop opening cities for six months', ...focus, t: `Somebody claps, and then wishes they had not. Launching one before then costs 20 trust.` },
      { l: 'Disagree, out loud, and name the target', ...grow, t: `10% more sales and 50 or more morale in six months. Everybody in the room now knows the number.` },
      { l: 'Take it outside, and bring somebody you both trust', m: 'asked somebody else to listen to us both', fx: { hype: -3 }, trust: 7, t: 'You come back an hour later with one sentence you both signed. It is a short sentence.' },
    ],
  };
}
export const ASKS = {
  ambitious: (p: any, x: any) => ({
    title: `${p.n} wants to talk about pay`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} has an offer that pays about 30% more. They would rather stay, but not for the same money.`,
    c: [
      { l: `Retention bonus: three months' salary`, m: 'paid me a retention bonus to stay', fx: { cash: -3 * x.sal, morale: 2 }, trust: 20, t: `${p.n} stays, and tells the team you look after people.` },
      { l: 'Offer ESOPs instead of cash', m: 'gave me a piece of the company', fx: { own: -0.5 }, trust: 12, t: `${p.n} takes the options. Now they own a piece of the outcome.` },
      { l: 'Promise a raise in six months', m: 'promised me a raise', promise: { in: 6, what: 'a raise', cost: 3 }, fx: { morale: -1 }, trust: 4, t: `${p.n} agrees to wait. They will remember the date.` },
      { l: 'Say the budget is not there', m: 'said the budget was not there', trust: -8, odds: 0.5, win: { fx: { morale: -2 }, t: `${p.n} stays, a little less excited.` }, lose: { fx: { morale: -5 }, t: `${p.n} takes the other offer and leaves.`, act: 'leave', trust: -15 } },
    ],
  }),
  restless: (p: any, x: any) => ({
    title: `${x.rival || 'A rival'} is poaching ${p.n}`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} tells you ${x.rival || 'a rival'} has offered them a bigger title. They have not decided yet.`,
    c: [
      { l: 'Match it with a promotion and a raise', m: 'matched the offer to keep me', fx: { cash: -2 * x.sal }, trust: 15, t: `${p.n} stays with a new title. Others notice.` },
      { l: 'Promise them a bigger role within a year', m: 'promised me a bigger role', promise: { in: 9, what: 'a bigger role', cost: 2 }, odds: 0.55, win: { fx: { morale: 2 }, t: `${p.n} believes you and stays.` }, lose: { fx: { morale: -6 }, t: `${p.n} joins ${x.rival || 'the rival'}, and knows your plans.`, act: 'leave' } },
      { l: 'Wish them well', fx: { morale: -4 }, t: `${p.n} leaves on good terms. You need to hire again.`, act: 'leave' },
    ],
  }),
  perfectionist: (p: any, x: { why?: string } = {}) => ({
    title: `${p.n} is running on empty`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} has been working nights for weeks to get things perfect. Their messages are getting shorter.`,
    c: [
      { l: 'Make them take two weeks off', m: 'made me take a break when I needed one', fx: { morale: 4 }, trust: 15, t: `${p.n} comes back rested and grateful.` },
      { l: 'Ask for one more month, then a proper break', m: 'asked me to push through', promise: { in: 2, what: 'a proper break after the launch', cost: 0 }, odds: 0.5, win: { fx: { hype: 3 }, t: 'The work ships, and it is excellent.' }, lose: { fx: { morale: -8 }, t: `${p.n} burns out and resigns.`, act: 'leave' }, trust: -10 },
    ],
  }),
  loyal: (p: any, x: { why?: string } = {}) => ({
    title: `${p.n} knows someone great`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} wants to refer a former colleague who is exactly what you need, and would join for the mission.`,
    c: [
      { l: 'Hire them on the referral', m: 'hired the friend I referred', refer: true, trust: 10, t: `${p.n}'s friend accepts. They start after their notice period.` },
      { l: 'Thank them, but not now', fx: { morale: 1 }, t: `${p.n} understands.` },
    ],
  }),
  steady: (p: any, x: { why?: string } = {}) => ({
    title: `${p.n} fixed something nobody noticed`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} quietly rebuilt a process that was costing the team hours every week, and did not mention it until you asked.`,
    c: [
      { l: 'Thank them in front of the team', m: 'thanked me in front of everyone', fx: { morale: 7 }, trust: 2, pro: ['everyone sees what you value'], con: [`${p.n} did not want the attention`], t: `The team sees what you value. ${p.n} looks a little embarrassed by the attention.` },
      { l: 'Say thanks in private', fx: {}, trust: 12, con: ['nobody else learns what you value'], t: `${p.n} appreciates that you noticed, and that you did it quietly.` },
    ],
  }),
  cofounder: (p: any, x: { why?: string } = {}) => differed(p, x) || ({
    title: `${p.n} disagrees with your plan`,
    text: `${x.why ? x.why + ' ' : ''}${p.n} thinks you are spreading the company too thin and wants to pause new city launches for six months. You can make the case for growth instead.`,
    c: [
      { l: 'Pause city launches for six months', partnerPlan:'focus', m: 'backed my plan over yours', fx: { morale: 3, hype: -2 }, trust: 15, t: 'You promised six months without a new city campaign. Launching early costs 20 trust, even if the campaign fails.' },
      { l: 'Keep expanding · aim for 10% sales growth and 50+ morale in six months', partnerPlan:'grow', m: 'overruled me on focus', fx: { hype: 3 }, trust: -15, t: `${p.n} will check monthly sales and team morale in six months. Hit both targets to earn back 15 trust.` },
      { l: 'Agree to test both, and review it together in three months', m: 'agreed we would review the plan together', promise: { in: 3, what: 'a proper review of the plan together', cost: 0 }, fx: { morale: 1 }, trust: 5, t: 'A compromise. Nobody is fully happy, but you are still talking.' },
    ],
  }),
};

/*
 * Memory: people remember what you did. Each answer you give someone is kept as a short line
 * (choice.m). Months later they bring it back, warmly if trust is high, sharply if it is low.
 * A promise (choice.promise) comes due on a fixed month: keep it, ask for time, or break it.
 * e: {mi, m, d} (month, what you did, trust change). x: {sal, mi, rival}.
 */
export const REMEMBERS = {
  good: (p: any, e: any, x: any) => ({
    title: `${p.n} has not forgotten ${x.when}`,
    text: `A recruiter from ${x.rival || 'a bigger company'} called ${p.n} this week. ${p.n} said no, and told you why: back in ${x.when}, you ${e.m.replace(/\bme\b/g, 'them').replace(/\bmy\b/g, 'their').replace(/\bI\b/g, 'they')}. "People here look after each other," they said.`,
    c: [
      { l: 'Ask them to help you hire someone like them', refer: true, trust: 5, t: `${p.n} brings in someone they trust.` },
      { l: 'Tell the team the story', fx: { morale: 4 }, trust: 5, t: 'The team hears what loyalty looks like here.' },
    ],
  }),
  bad: (p: any, e: any, x: any) => ({
    title: `${p.n} brings up ${x.when} again`,
    text: `In a one-on-one, ${p.n} says they still think about ${x.when}, when you ${e.m.replace(/\bme\b/g, 'them').replace(/\bmy\b/g, 'their').replace(/\bI\b/g, 'they')}. They are polite about it, but they have stopped volunteering ideas.`,
    c: [
      { l: 'Make it right with a bonus', m: 'made it right', fx: { cash: -Math.max(20000, 2 * (x.sal || 0)), morale: 2 }, trust: 20, t: `${p.n} did not expect that. Something thaws.` },
      { l: 'Say sorry, and mean it', m: 'apologised', fx: {}, trust: 10, t: 'An honest apology costs nothing and buys some goodwill back.' },
      { l: 'Tell them to move on', m: 'told me to move on', fx: { morale: -2, usersPct: 1 }, trust: -15, t: `${p.n} says "sure". The matter is closed and the week goes back to work. The team notices how.` },
    ],
  }),
  due: (p: any, pr: any, x: any) => ({
    title: `${p.n}: "You promised me ${pr.what}"`,
    text: `You promised ${p.n} ${pr.what} by now, and the date has come. They are waiting to see if your word means anything.`,
    c: [
      { l: 'Keep your promise', m: `kept the promise of ${pr.what}`, fx: pr.cost ? { cash: -Math.max(20000, pr.cost * (x.sal || 0)), morale: 3 } : { morale: 3, usersPct: -1 }, trust: 25, t: `You keep your word. ${p.n} tells everyone.` },
      { l: 'Ask for three more months', m: 'asked for more time on a promise', fx: { morale: -1 }, trust: -8, again: 3, pro: ['three months to still keep your word'], t: `${p.n} agrees, without smiling.` },
      { l: 'Explain it is not happening', pro: ['the promise is off your list'], m: 'broke a promise to me', fx: { morale: -5 }, trust: -30, t: `${p.n} goes quiet. Others heard about it too.` },
    ],
  }),
};

/*
 * Passed over: an early hire who was promised more, or who wants more, sees someone new join in their own role and
 * nobody has said who leads. The answer sets their trust, and trust decides what they do months later: turn down a
 * rival's recruiter (REMEMBERS.good) or take the call (the rival poaches people whose trust is low).
 * x: {sal, rival, promised (what you promised them, if anything), role}.
 */
export const PASSED = (p: any, nb: any, x: any) => ({
  title: `${p.n}: "Who does ${nb.n} report to?"`,
  text: x.promised
    ? `"When we started, you promised me ${x.promised}. Now ${nb.n} has joined as a ${x.role}, and nobody has told me whether they report to me." ${p.n} joined in your first months and has been waiting for an answer.`
    : `"I was the first ${x.role} here. ${nb.n} started today, and nobody has told me whether they report to me." ${p.n} wants to know where they stand.`,
  c: [
    { l: `Make ${p.n} the lead, with a raise`, m: 'made me the lead when the team grew', fx: { cash: -(x.sal || 0), morale: 3 }, trust: 25, t: `${p.n} takes ${nb.n} to lunch on their first day. The team sees that early people grow here.` },
    { l: 'Offer more equity instead of the title', m: 'gave me equity instead of the title', fx: { own: -0.5 }, trust: 10, t: `${p.n} takes the options. They still ask, now and then, who decides.` },
    { l: 'Explain they are not ready yet, and when they will be', m: 'told me I was not ready yet', promise: { in: 6, what: 'the lead role', cost: 1 }, trust: -5, t: `${p.n} listens. They will hold you to the date.` },
    { l: 'Say nothing for now', m: 'said nothing when I asked who leads', fx: { morale: -2 }, trust: -20, t: `${p.n} stops asking. ${x.rival ? x.rival + "'s recruiters notice quiet people." : 'Quiet is not the same as happy.'}` },
  ],
});

/*
 * While you were away: when a founder comes back after several hours, one thing has come up that
 * needs a decision soon. x: {sal, rival, co}. Expires after one game month.
 */
export const AWAY = [
  { when: (x: any) => x.users > 50 && x.mrr > 0, make: (x: any) => ({
    title: 'A big customer wants a discount to renew',
    text: `Your largest customer messaged overnight: they will renew today if you give them 20% off.${x.rivalCheaper ? ` ${x.rival} is offering them a lower price.` : ' Their procurement team says competitors offered more.'}`,
    c: [
      { l: 'Give them 15% and a longer contract', fx: { cashPct: -1, hype: 1 }, owe: { months: 24, k: 'term', off: 15 }, t: 'They sign for two years. Your margin takes a small hit.' },
      { l: 'Hold your price', odds: 0.6, win: { fx: { hype: 2 }, t: 'They grumble and renew at full price.' }, lose: { fx: { usersPct: -3 }, t: 'They leave for the cheaper rival, and tell their peers.' } },
    ],
  }) },
  { when: (x: any) => x.campus, make: () => ({
    title: 'Your landlord wants 15% more rent',
    text: 'Your campus lease is up for renewal. The landlord says rents in the area have gone up and wants an answer by tonight, or they will show the space to others.',
    c: [
      { l: 'Negotiate a smaller rise for a longer lease', odds: 0.6, win: { fx: { opsPct: 1 }, t: 'You settle on 5% for three years.' }, lose: { fx: { opsPct: 3 }, t: 'They do not budge. You pay the full rise.' } },
      { l: 'Accept it', fx: { opsPct: 3 }, t: 'Rent goes up. The office stays.' },
    ],
  }) },
  { when: (x: any) => x.hype >= 60, make: (x: any) => ({
    title: 'A journalist wants a quote',
    text: `A business reporter is writing about your industry and asks how ${x.co} plans to beat ${x.rival || 'the bigger players'}. The deadline is tonight.`,
    c: [
      { l: 'Give a bold quote', odds: 0.55, win: { fx: { hype: 8 }, t: 'Your quote leads the story. Investors share it.' }, lose: { fx: { hype: -4 }, t: 'The headline twists your words.' } },
      { l: 'Say something safe', odds: 0.8, win: { fx: { hype: 2 }, t: 'You are in the story, quietly.' }, lose: { fx: { hype: -3 }, t: 'They quote your one dull line next to a rival\'s bold one.' } },
      { l: 'Decline', fx: {}, t: 'The story runs without you.' },
    ],
  }) },
  { when: (x: any) => x.eng >= 2 && x.users > 0, make: () => ({
    title: 'Something broke overnight',
    text: 'A release last night broke payments for some customers. The on-call engineer has a fix, but it has not been tested properly.',
    c: [
      { l: 'Roll back, and hold the release for two weeks', fx: { usersPct: -1, hype: -3, morale: 1 }, t: 'Nothing else breaks. The feature you had announced is two weeks late, and people ask where it is.' },
      { l: 'Ship the quick fix', odds: 0.65, win: { fx: { hype: 1 }, t: 'It works. Customers barely noticed.' }, lose: { fx: { usersPct: -4, hype: -5 }, t: 'The quick fix breaks something else. It is a long day.' } },
    ],
  }) },
  { when: (x: any) => x.growth >= 0.08 && x.mrr > 0, make: (x: any) => ({
    title: 'An investor wants a call today',
    text: `Your revenue grew ${Math.round(x.growth * 100)}% last month, and an investor who passed on you before noticed. They want a call before their partner meeting tomorrow.`,
    c: [
      { l: 'Take the call and share your numbers', odds: 0.65, win: { fx: { hype: 4, boardConf: 2 }, t: 'Good call. They ask to stay in touch before your next round.' }, lose: { fx: { hype: -3 }, t: 'Your numbers are thinner than they hoped. They pass, and investors talk to each other.' } },
      { l: 'Ask them to wait until you raise', fx: {}, t: 'They say they will. Maybe.' },
    ],
  }) },
];
