/*
 * What a founder does between two showdowns: the calls no team can make for them.
 *
 * One of these for every showdown, so choosing one means not choosing the others. Each buys something in the fight for
 * the city and costs something outside it, and two require enough credibility. Tricks are the same calls made by the rival:
 * they arrive as a decision, about a month before a showdown.
 *
 * Pure rules: systems/turf-war.ts applies them.
 */
export type FounderMove = 'hire' | 'client' | 'chest' | 'leak' | 'peace' | 'buy';
export const FM: Record<FounderMove, { n: string; t: string; pro: string; con: string; /** share of a month's revenue, or of the bank */ cost: number }> = {
  hire: { n: 'Hire their best engineer', t: 'You have dinner with the person who built what they sell.', pro: 'they get weaker for good, and your product stands out more', con: 'your own team sees what you paid, costing 4 morale', cost: 0.12 },
  client: { n: 'Win a big customer yourself', t: 'Four trips, nine meetings, one signature.', pro: '4% more customers this month', con: 'the big one is served first, and service slips in the districts that want it', cost: 0.03 },
  chest: { n: 'Raise a war chest', t: 'You take new money, for one reason only.', pro: 'every play in the next showdown is free', con: 'you give up 3% of your own share for good, and a listed share price drops 4%', cost: 0 },
  leak: { n: 'Let a bad story about them get out', t: 'A journalist asks if you have heard anything. You have.', pro: 'their name suffers, and districts that want a big name lean to you', con: 'you spend 5 hype calling attention to the rival', cost: 0 },
  peace: { n: 'Offer them peace for six months', t: 'You meet halfway, in a hotel neither of you likes.', pro: 'no showdown for six months, and districts stop slipping', con: 'they use the time to get stronger, and the times you beat them no longer count', cost: 0 },
  buy: { n: 'Buy them out of the city', t: 'Your lawyer, their lawyer, one very long night.', pro: 'their districts are yours, and they are gone', con: 'the most expensive thing you can do here, and two teams who hated each other now share a kitchen', cost: 0 },
};
/** Getting a meeting is visible before committing. The same check is made on the server. */
export function leverage(id: FounderMove, strength: { product: number; name: number }, morale: number, rival: number) {
  if (id !== 'hire' && id !== 'leak') return null;
  const hire = id === 'hire';
  const points = hire ? Math.round((strength.product + morale) / 2) : strength.name;
  const target = 35 + Math.round(25 * rival);
  const basis = hire ? 'Product and morale average' : 'Local reach';
  return { ready: points >= target, label: `${basis} ${points} · need ${target}` };
}
/** What it takes to buy a rival out: they must be beaten back first, and every district they still hold makes them dearer. */
export const BUY_AT = 5;
export const buyPrice = (theirs: number, str: number, revenue: number, cash: number) => Math.max(1_000_000, Math.round((Math.max(revenue * 1.5, cash * 0.3) * (1 + theirs * 0.15 + str)) / 100000) * 100000);
export const CHEST = { own: 0.03, px: -4 }, PEACE = 6;

export type TrickId = 'offer' | 'story' | 'client';
type Side = { rival: string; person: string; users: string; money: (n: number) => string; pay: number };
/** The rival's own founder move, as a decision. `turf` moves every district that wants that thing. */
export function trick(id: TrickId, w: Side): { title: string; text: string; nomore: 1; why: string; c: any[] } {
  const why = `Why now: ${w.rival} comes for one of your districts soon, and this is how it begins.`;
  if (id === 'offer')
    return { title: `${w.rival} made ${w.person} an offer`, text: `It is twice the pay and a bigger title. ${w.person} told you before answering, which says something.`, nomore: 1, why, c: [
      { l: `Match it (${w.money(w.pay)})`, fx: { cash: -w.pay, morale: -4 }, pro: [`${w.person} stays, and so does what they know`], con: ['everyone hears the number'], t: `${w.person} stays. By Friday two more people ask for a word.` },
      { l: 'Say what you are building, and leave it there', odds: 0.5, win: { fx: { morale: 8 }, t: `${w.person} turns it down in front of the whole team.` }, lose: { fx: { morale: -10 }, turf: { f: 'product', v: -10 }, t: `${w.person} goes. The next release is late.` }, pro: ['no money'], con: ['if it fails, districts that want a better product lean to them'] },
      { l: 'Shake hands and let them go', fx: { morale: -3 }, turf: { f: 'product', v: -7 }, pro: ['no money spent, no surprises'], t: 'You write the reference yourself. The product team is one short for a while.' },
    ] };
  if (id === 'story')
    return { title: 'A bad story about you is spreading', text: `One customer, one terrible day, forty thousand shares. It is mostly true. ${w.rival} did not write it, and has not stopped smiling.`, nomore: 1, why, c: [
      { l: 'Say it is true, and say what you changed', fx: { hype: -5 }, turf: { f: 'service', v: 6 }, pro: ['districts that want service trust you more'], con: ['you confirm it to people who had not read it'], t: 'It hurts for a week. Then people start quoting your answer.' },
      { l: 'Prove who has been pushing it', odds: 0.45, win: { fx: { hype: 9 }, turf: { f: 'name', v: 9 }, t: `The accounts lead back to an agency ${w.rival} pays.` }, lose: { fx: { hype: -11 }, turf: { f: 'name', v: -9 }, t: 'You cannot prove it. Now it is a story about you being bitter.' }, pro: ['if you can show it, the story becomes theirs'], con: ['if you cannot, it doubles'] },
      { l: 'Say nothing and let it burn out', fx: { usersPct: -2 }, turf: { f: 'name', v: -4 }, pro: ['you do not make it bigger'], t: 'It is gone in ten days. So are some of your people.' },
    ] };
  return { title: `${w.rival} is in your biggest customer’s office`, text: 'Their founder flew in for it. Your customer thought you should know, which means they want you to do something.', nomore: 1, why, c: [
    { l: 'Give them a better price', fx: { cash: -w.pay, usersPct: 1 }, turf: { f: 'price', v: -5 }, pro: ['they stay, and bring a friend'], con: ['other customers hear about it and ask for the same'], t: 'They sign again before lunch.' },
    { l: 'Get on a plane tonight', fx: { morale: -5 }, turf: { f: 'service', v: 6 }, pro: ['they stay, and the story travels'], con: ['three days away from everything else'], t: 'You are in their lobby when it opens. Nobody mentions price.' },
    { l: 'Let the work speak', odds: 0.5, win: { fx: { usersPct: 3 }, t: 'They compare the two, and stay. Then they tell people why.' }, lose: { fx: { usersPct: -5 }, t: 'They compare the two, and go.' }, pro: ['nothing spent'], con: ['you could lose them'] },
  ] };
}
