/*
 * While you wait: three things, all about your own company.
 *
 * 1. Prepare for next month. When the months run out, the brain plants a teaser (S.hook: a pressure about to bite or
 *    a strength about to pay off). Here the player picks how to prepare. A preparation can stop a threat from coming at
 *    all (dodge), and when an event of that kind does come, it makes the risky calls in it likelier to work (boost).
 *    Costs are paid now, as a share of a month's costs (cashF) or in morale.
 * 2. Team chat. Real people on your team (and a few outsiders) message you during the day. Small asks, one-tap
 *    replies, small real results, and their trust in you moves.
 * 3. Call your numbers. Guess next month's revenue (or customers, before there is revenue). When the month closes the
 *    game shows how close you were. Founders who read their own company well build a streak.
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
export const PREP_NONE = { id: 'none', l: 'Wait and see', d: 'Keep the money and the energy' };

/** A team message. role: who sends it (one of their roles, 'any' for anyone on the team, or 'out' for an outsider). */
export type Reply = { l: string; fx?: Record<string, number>; trust?: number; say: string; odds?: number; lose?: { fx?: Record<string, number>; say: string } };
export type Chat = { id: string; role: string[] | 'any' | 'out'; who?: string; when?: (x: ChatCtx) => boolean; t: (x: ChatCtx) => string; r: Reply[] };
export type ChatCtx = { morale: number; runway: number; hype: number; capTight: boolean; phase: string; rival: string; users: number; rev: number; garage: boolean };

export const CHATS: Chat[] = [
  { id: 'scale', role: ['eng'], when: x => x.capTight, t: () => 'We hit 90% of capacity at peak last night. Can I spend the weekend moving us to bigger machines?',
    r: [{ l: 'Yes, and take Monday off after', fx: { opsPct: 1, morale: 1 }, trust: 8, say: 'Done by Sunday. Peak load is fine now.' },
      { l: 'Not now, money is tight', trust: -3, say: 'Okay. Fingers crossed for the weekend.' }] },
  { id: 'debt', role: ['eng', 'pm'], t: () => 'Can we spend one week fixing old code instead of building new things? It is slowing everything down.',
    r: [{ l: 'Yes, take the week', fx: { morale: 2, usersPct: -.5 }, trust: 6, say: 'Thank you. Everything will ship faster after this.' },
      { l: 'After the next launch', trust: -4, say: 'Sure. I will keep a list.' }] },
  { id: 'bug', role: ['sup', 'eng', 'any'], t: () => 'The same bug was reported 40 times today. Customers are getting angry.',
    r: [{ l: 'Pull an engineer onto it now', fx: { usersPct: 1, morale: -1 }, trust: 5, say: 'Fixed in two hours. Three customers wrote back to say thanks.' },
      { l: 'Post a workaround in the help pages', fx: { usersPct: .3 }, say: 'About half of them stopped writing in.' }] },
  { id: 'disc', role: ['rep'], when: x => x.rev > 0, t: () => 'A big customer will sign this week if we give them 20% off.',
    r: [{ l: 'Offer 10% and close it', fx: { cashM: .12, usersPct: .5 }, trust: 3, say: 'They signed at 10% off. Contract is in.' },
      { l: 'Full price, or no deal', odds: .5, fx: { cashM: .25 }, say: 'They signed at full price.', lose: { say: 'They went quiet. Maybe next quarter.' } }] },
  { id: 'creator', role: ['mkt', 'des'], t: () => 'A creator with 200,000 followers wants to try our product. How do we play it?',
    r: [{ l: 'Send it free, no strings', fx: { hype: 3, cashF: -.02 }, say: 'They posted about it. Nice comments.' },
      { l: 'Pay for a proper post', fx: { hype: 6, cashF: -.1 }, say: 'The post did well. Signups jumped for a day.' },
      { l: 'Skip it', trust: -2, say: 'Okay. I thought it was a good one.' }] },
  { id: 'signup', role: ['des', 'pm'], t: () => 'Half of new people give up at signup. Can I redesign it this week?',
    r: [{ l: 'Yes, go', fx: { usersPct: 1.5 }, trust: 6, say: 'New signup is live. Drop-off is down a lot.' },
      { l: 'Later', trust: -3, say: 'Noted.' }] },
  { id: 'tired', role: 'any', when: x => x.morale < 55, t: () => 'I am exhausted. Can I take Friday off?',
    r: [{ l: 'Of course. Rest properly', fx: { morale: 2 }, trust: 10, say: 'Thank you. Back on Monday, properly.' },
      { l: 'We really need you this week', fx: { morale: -2 }, trust: -10, say: 'Okay.' }] },
  { id: 'lunch', role: 'any', when: x => x.morale < 70 && !x.garage, t: () => 'Team lunch on the company this Friday?',
    r: [{ l: 'Yes, my treat', fx: { morale: 2, cashF: -.01 }, trust: 3, say: 'The team is already arguing about where to go.' },
      { l: 'Not this month', fx: { morale: -1 }, say: 'Fair enough.' }] },
  { id: 'runway', role: 'any', when: x => x.runway < 6, t: () => 'People are worried about money. Will you say something at the morning meeting?',
    r: [{ l: 'Share the real numbers and the plan', fx: { morale: 2 }, trust: 8, say: 'That helped. People know where we stand now.' },
      { l: 'Say everything is fine', fx: { morale: 1 }, trust: -8, say: 'Nobody quite believed it.' }] },
  { id: 'bills', role: ['ops', 'fin', 'cfo'], t: () => 'Our cloud and software bills went up 30%. Shall I go through them?',
    r: [{ l: 'Yes, cancel what we do not use', fx: { opsPct: -1.5 }, trust: 5, say: 'Found three tools nobody uses. Cancelled.' },
      { l: 'No time for that now', say: 'Okay.' }] },
  { id: 'idea', role: 'any', t: () => 'Customers keep asking for an export button. I can build it in two days.',
    r: [{ l: 'Build it', fx: { usersPct: 1, morale: 1 }, trust: 6, say: 'Shipped. Customers are already using it.' },
      { l: 'Add it to the list', trust: -3, say: 'Okay.' }] },
  { id: 'rivalcut', role: 'any', when: x => !!x.rival && !x.garage, t: x => `${x.rival} just cut their prices by 15%. Do we respond?`,
    r: [{ l: 'Explain why we are worth more', fx: { hype: 2 }, trust: 2, say: 'Our post got shared around. Most customers stayed.' },
      { l: 'Match their price', fx: { usersPct: .5, cashM: -.1 }, say: 'Nobody left, but margins are thinner.' },
      { l: 'Ignore it', fx: { usersPct: -.5 }, say: 'A few customers left for the cheaper option.' }] },
  { id: 'mentor', role: 'out', who: 'Your old manager', t: () => 'Saw what you are building. Want me to share it with my network?',
    r: [{ l: 'Yes please', fx: { hype: 3 }, say: 'Shared. A few people already asked for a demo.' },
      { l: 'Not yet, it is not ready', say: 'Fair. Tell me when.' }] },
  { id: 'pricey', role: 'out', who: 'A customer', when: x => x.users > 0, t: () => 'We love it, but it is a bit pricey for a team our size.',
    r: [{ l: 'Give them three months at a discount', fx: { usersPct: .5, cashF: -.02 }, say: 'They renewed for a year.' },
      { l: 'Explain what they get for the price', fx: { hype: 1 }, odds: .6, say: 'They stayed.', lose: { fx: { usersPct: -.3 }, say: 'They left for something cheaper.' } }] },
  { id: 'office', role: 'out', who: 'A friend', when: x => x.garage, t: () => 'Half my office wants to try your product. Can you send something?',
    r: [{ l: 'Send them a signup link', fx: { usersPct: 2 }, say: 'Twelve of them signed up this afternoon.' },
      { l: 'Give them a demo yourself', fx: { usersPct: 3, morale: -1 }, say: 'You lost an evening, but most of them signed up.' }] },
  { id: 'quote', role: 'out', who: 'A journalist', when: x => x.hype >= 30, t: () => 'I need a quote on the startup scene by 6pm. Can you help?',
    r: [{ l: 'Give a sharp, honest quote', fx: { hype: 4 }, say: 'You are in tomorrow\'s story, quoted well.' },
      { l: 'Politely decline', say: 'No problem. Next time.' }] },
];

/** Forecast ranges for "Call your numbers": change from now to the end of next month. */
export const CALLS = [
  { id: 'down', l: 'Down', d: 'falls by more than 3%', lo: -Infinity, hi: -3 },
  { id: 'flat', l: 'About the same', d: 'within 3% either way', lo: -3, hi: 3 },
  { id: 'up', l: 'Up', d: 'grows 3% to 15%', lo: 3, hi: 15 },
  { id: 'big', l: 'Up a lot', d: 'grows more than 15%', lo: 15, hi: Infinity },
];
export const callOf = (pct: number) => CALLS.findIndex(c => pct >= c.lo && pct < c.hi);
