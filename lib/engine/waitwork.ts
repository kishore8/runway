/*
 * Getting ready for what is coming. When a financial year closes, the brain plants a teaser for the year ahead
 * (S.hook: a pressure about to bite, or a strength about to pay off) and the year-end card offers ways to prepare.
 * A preparation can stop a threat from coming at all (dodge), and when an event of that kind does come, it makes the
 * risky calls in it likelier to work (boost). Costs are paid now, as a share of a month's costs (cashF) or in morale.
 */
export type Cost = { cashF?: number; morale?: number };
export type PrepOpt = { id: string; l: string; d: string; cost: Cost; boost: number; dodge: number };
export type Prep = { q: string; opts: PrepOpt[] };

export const PREP: Record<string, Prep> = {
  money: { q: 'Money could get tight', opts: [
    { id: 'chase', l: 'Chase every unpaid invoice now', d: 'Takes the team\'s time this week', cost: { morale: -1 }, boost: .1, dodge: .35 },
    { id: 'credit', l: 'Line up a bank credit line', d: 'A fee now, a safety net later', cost: { cashF: -.08 }, boost: .15, dodge: .5 } ] },
  support: { q: 'Unhappy customers are close to boiling over', opts: [
    { id: 'backlog', l: 'Everyone clears the support queue this week', d: 'The team is tired after', cost: { morale: -2 }, boost: .1, dodge: .4 },
    { id: 'temps', l: 'Bring in temporary support help', d: 'Costs money, works fast', cost: { cashF: -.12 }, boost: .15, dodge: .55 } ] },
  outage: { q: 'Your servers are near their limit', opts: [
    { id: 'servers', l: 'Add server capacity now', d: 'A bigger bill this month', cost: { cashF: -.15 }, boost: .15, dodge: .6 },
    { id: 'oncall', l: 'Put an engineer on call every night', d: 'Cheap, but wears them down', cost: { morale: -1 }, boost: .15, dodge: .25 } ] },
  security: { q: 'Your security gaps are a target', opts: [
    { id: 'audit', l: 'Pay for a security audit', d: 'Finds the holes before someone else does', cost: { cashF: -.15 }, boost: .15, dodge: .55 },
    { id: 'twostep', l: 'Make everyone use two-step login', d: 'Free, a little annoying', cost: { morale: -1 }, boost: .1, dodge: .3 } ] },
  reg: { q: 'An official notice is likely', opts: [
    { id: 'expert', l: 'Have an accountant check every filing', d: 'A fee now', cost: { cashF: -.08 }, boost: .15, dodge: .5 },
    { id: 'self', l: 'Pull the paperwork together yourself', d: 'Free, but you might miss something', cost: { morale: -1 }, boost: .1, dodge: .25 } ] },
  rival: { q: 'Your rival is getting ready to move', opts: [
    { id: 'lock', l: 'Lock your best customers into annual deals', d: 'A small discount to keep them', cost: { cashF: -.1 }, boost: .15, dodge: .3 },
    { id: 'ship', l: 'Ship the feature they are about to copy', d: 'A hard week for the team', cost: { morale: -2 }, boost: .15, dodge: .25 } ] },
  people: { q: 'Someone on the team is close to quitting', opts: [
    { id: 'talk', l: 'Have a one-to-one with everyone', d: 'Costs only your time', cost: {}, boost: .1, dodge: .45 },
    { id: 'bonus', l: 'Pay the team a small bonus', d: 'Money now, goodwill now', cost: { cashF: -.15, morale: 2 }, boost: .1, dodge: .6 } ] },
  media: { q: 'The press is starting to notice you', opts: [
    { id: 'kit', l: 'Prepare a press kit and one spokesperson', d: 'Ready for good or bad stories', cost: { cashF: -.04 }, boost: .2, dodge: .2 },
    { id: 'quiet', l: 'Tell the team: no comments to reporters', d: 'Fewer surprises, less upside', cost: {}, boost: .08, dodge: .35 } ] },
};
export const PREP_NONE = { id: 'none', l: 'Wait and see', d: 'Keep the money and the energy, and take what comes' };
