// @ts-nocheck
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

export const ASKS = {
  ambitious: (p, x) => ({
    title: `${p.n} wants to talk about pay`,
    text: `${p.n} has an offer that pays about 30% more. They would rather stay, but not for the same money.`,
    c: [
      { l: `Retention bonus: three months' salary`, fx: { cash: -3 * x.sal, morale: 2 }, trust: 20, t: `${p.n} stays, and tells the team you look after people.` },
      { l: 'Offer ESOPs instead of cash', fx: { own: -0.5 }, trust: 12, t: `${p.n} takes the options. Now they own a piece of the outcome.` },
      { l: 'Say the budget is not there', odds: 0.5, win: { fx: { morale: -2 }, t: `${p.n} stays, a little less excited.` }, lose: { fx: { morale: -5 }, t: `${p.n} takes the other offer and leaves.`, act: 'leave' }, trust: -15 },
    ],
  }),
  restless: (p, x) => ({
    title: `${x.rival || 'A rival'} is poaching ${p.n}`,
    text: `${p.n} tells you ${x.rival || 'a rival'} has offered them a bigger title. They have not decided yet.`,
    c: [
      { l: 'Match it with a promotion and a raise', fx: { cash: -2 * x.sal }, trust: 15, t: `${p.n} stays with a new title. Others notice.` },
      { l: 'Tell them the bigger story here', odds: 0.55, win: { fx: { morale: 2 }, t: `${p.n} believes you and stays.` }, lose: { fx: { morale: -6 }, t: `${p.n} joins ${x.rival || 'the rival'}, and knows your plans.`, act: 'leave' } },
      { l: 'Wish them well', fx: { morale: -4 }, t: `${p.n} leaves on good terms. You need to hire again.`, act: 'leave' },
    ],
  }),
  perfectionist: (p) => ({
    title: `${p.n} is running on empty`,
    text: `${p.n} has been working nights for weeks to get things perfect. Their messages are getting shorter.`,
    c: [
      { l: 'Make them take two weeks off', fx: { morale: 4 }, trust: 15, t: `${p.n} comes back rested and grateful.` },
      { l: 'Ask them to push for one more month', odds: 0.5, win: { fx: { hype: 3 }, t: 'The work ships, and it is excellent.' }, lose: { fx: { morale: -8 }, t: `${p.n} burns out and resigns.`, act: 'leave' }, trust: -10 },
    ],
  }),
  loyal: (p) => ({
    title: `${p.n} knows someone great`,
    text: `${p.n} wants to refer a former colleague who is exactly what you need, and would join for the mission.`,
    c: [
      { l: 'Hire them on the referral', refer: true, trust: 10, t: `${p.n}'s friend accepts. They start after their notice period.` },
      { l: 'Thank them, but not now', fx: { morale: 1 }, t: `${p.n} understands.` },
    ],
  }),
  steady: (p) => ({
    title: `${p.n} fixed something nobody noticed`,
    text: `${p.n} quietly rebuilt a process that was costing the team hours every week, and did not mention it until you asked.`,
    c: [
      { l: 'Thank them in front of the team', fx: { morale: 4 }, trust: 10, t: 'The team sees what you value.' },
      { l: 'Say thanks in private', fx: { morale: 1 }, trust: 5, t: `${p.n} appreciates it.` },
    ],
  }),
  cofounder: (p) => ({
    title: `${p.n} disagrees with your plan`,
    text: `${p.n} thinks you are spreading the company too thin and wants to focus on one market for the next six months.`,
    c: [
      { l: 'Back their plan', fx: { morale: 3, hype: -2 }, trust: 15, t: 'You focus. Growth slows, quality goes up.' },
      { l: 'Stick to your plan', fx: { hype: 3 }, trust: -15, t: `You win the argument. ${p.n} goes quiet in meetings.` },
      { l: 'Agree to test both for a month', fx: { morale: 1 }, trust: 5, t: 'A compromise. Nobody is fully happy, but you are still talking.' },
    ],
  }),
};
