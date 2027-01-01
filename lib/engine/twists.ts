/*
 * Personal twists: every new game draws two from the run's seed, so two players who pick the same
 * background, country and idea still live different stories. Each twist changes how you start
 * (a line in chapter 1 and a nudge to money, buzz or morale) and brings its own short storyline
 * later, which only fires when the game state makes it fit (the month, your cash, what you chose).
 *
 * Cast ids: friend, amma (mother), dad, vikram (old boss / mentor figure), priya (possible co-founder).
 * fx keys follow core.ts: cash (game units), cashPct, users, usersPct, hype, morale, own.
 * `not` lists backgrounds a twist would not make sense for.
 */
import { paidPlace } from './first-place.ts';

export const TWISTS: Record<string, any> = {
  loan: {
    n: 'A personal loan', start: { cashPct: 30, morale: -3 },
    line: () => [['you', 'I also signed for a personal loan this morning. It buys a few more months. It also has my name on it.']],
  },
  rivalmate: {
    n: 'A rival from your past', not: ['student'],
    line: () => [['friend', 'Did you hear? Your old teammate is starting something too. Same space, apparently.']],
  },
  firstclient: {
    n: 'A first customer waiting', start: { users: 40, hype: 2 }, not: ['student', 'sidehustle'], // your boss does not know yet
    line: () => [['vikram', 'Off the record: one of our clients liked working with you. If you build something, they will try it.']],
  },
  viralpost: {
    n: 'A post that took off', start: { hype: 10 },
    line: () => [['friend', 'Your post about starting up has fifty thousand likes. Your inbox is going to be a mess.']],
  },
  partnerabroad: {
    n: 'A partner with a big offer',
    line: () => [['you', 'And at home, my partner is waiting to hear about a job offer in another country.']],
  },
  mentor: {
    n: 'A mentor in your corner', start: { morale: 4 },
    line: () => [['you', 'One good thing: a founder I met years ago said to call her any time. I am going to take her up on it.']],
  },
  prize: {
    n: 'A pitch-competition win', start: { cashPct: 10, hype: 4 },
    line: () => [['friend', 'You actually won that weekend pitch competition. Small prize, big trophy, and an incubator wants to talk.']],
  },
  sibling: {
    n: 'Family counting on you', start: { morale: -2 }, not: ['heir'], off: true,
    line: () => [['amma', 'Your sister starts college this year. We will manage the fees. Do not worry about it.']],
  },
  officespace: {
    n: 'A free room to work from', start: { morale: 3 },
    line: () => [['dad', 'Your uncle has an empty room above his shop. Use it until you can pay for an office.']],
  },
  coldstart: {
    n: 'Starting from zero', start: { hype: -6, morale: 2 },
    line: () => [['you', 'No following, no network in this industry, no warm introductions. Just the idea and the work.']],
  },
};
export const TWIST_KEYS = Object.keys(TWISTS);

/* Two different twists for a run, chosen by its seed and fitting the background. */
export function pickTwists(seed: any, origin: any, country = 'in') {
  // a returnee abroad has just arrived and knows no one, so there is no family room to borrow
  const ok = TWIST_KEYS.filter((k) => !TWISTS[k].off && !(TWISTS[k].not || []).includes(origin)
    && !(k === 'officespace' && origin === 'returnee' && country !== 'in'));
  let h = (seed >>> 0) || 1;
  const r = () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
  const a = ok[Math.floor(r() * ok.length)];
  const rest = ok.filter((k) => k !== a && !(a === 'viralpost' && k === 'coldstart') && !(a === 'coldstart' && k === 'viralpost'));
  return [a, rest[Math.floor(r() * rest.length)]];
}

/* The storylines. Built with the engine's helpers (G = { S, fl, ago, money, ... }). */
export function twistArcs(G: any) {
  const S = G.S, has = (k: any) => !!S().clim && (S().twists || []).includes(k), mi = () => S().mi || 0, fl = G.fl;
  return [
    { id: 'tw_loan1', arc: ['The loan', 1, 2], when: () => has('loan') && mi() >= 5 && mi() <= 13,
      title: 'The loan payment bounces',
      lines: [['you', 'The bank says this month\'s loan payment did not go through. A late fee, and a polite warning.']],
      c: [
        { l: 'Pay it off early from company cash', fx: { cashPct: -12, morale: 6 }, flag: { loanpaid: 1 }, t: 'Gone. Your runway is shorter, but you sleep through the night again.' },
        { l: 'Refinance over a longer term', fx: { cashPct: -3, morale: -2 }, pro: ['smaller payments from now on'], flag: { loanlong: 1 }, t: 'Smaller payments for longer. The interest adds up, but cash stays in the business.' },
        { l: 'Skip it for now and hope for revenue', fx: { morale: -6 }, pro: ['the cash stays with you this month'], con: ['the bank will be back'], flag: { loanlate: 1 }, t: 'You put the letter in a drawer.' }] },
    { id: 'tw_loan2', arc: ['The loan', 2, 2], when: () => has('loan') && fl('loanlate') && G.ago('loanlate') >= 3,
      title: 'A collections agent calls',
      lines: [['you', 'Three missed payments. The agent knows where you work, and that you are raising money.'], ['friend', 'If an investor runs a credit check, this comes up. Fix it before your next pitch.']],
      c: [
        { l: 'Settle in full today', fx: { cashPct: -18, morale: 4 }, t: 'Expensive, but it is over and nobody has to know.' },
        { l: 'Negotiate a settlement', odds: 0.55, win: { fx: { cashPct: -9, morale: 2 }, t: 'They take less than you feared.' }, lose: { fx: { cashPct: -20, hype: -6 }, t: 'They refuse, add fees, and an investor hears about it.' } }] },

    { id: 'tw_rival1', arc: ['The old teammate', 1, 2], when: () => has('rivalmate') && mi() >= 3 && mi() <= 11,
      title: 'Your old teammate launches',
      lines: [['friend', 'They launched today, with a slick video and a waitlist. Same customers as you.'], ['you', 'We sat next to each other for years.']],
      c: [
        { l: 'Call them and compare notes', fx: { morale: 3, users: 40 }, flag: { rivalcall: 1 }, t: 'An awkward, honest hour. You are not really chasing the same customer after all. Yet.' },
        { l: 'Race them: ship faster and louder', fx: { hype: 7, morale: -4, cashPct: -5 }, flag: { rivalrace: 1 }, t: 'A launch week of your own. The team is tired, but you are in the conversation.' },
        { l: 'Ignore them and keep building', fx: { usersPct: 4, hype: -5 }, t: 'Head down. You ship two features while they make noise. Some customers ask if you are the same product.' }] },
    { id: 'tw_rival2', arc: ['The old teammate', 2, 2], when: () => has('rivalmate') && (fl('rivalcall') || fl('rivalrace')) && mi() >= 10 && mi() <= 24,
      title: 'They want to talk',
      lines: [['friend', 'Your old teammate is struggling to raise. They are asking if you would consider merging.']],
      c: [
        { l: 'Merge: one team, one product', fx: { usersPct: 25, own: -8, morale: -3 }, t: 'Two teams, one roadmap, and a lot of meetings about whose code stays.' },
        { l: 'Offer to hire their best engineers', fx: { morale: 4, cashPct: -6, hype: 3 }, t: 'Three of them join you within a month.' },
        { l: 'Wish them luck', fx: {}, t: 'They shut down quietly two months later. Their users start looking for you.' }] },

    { id: 'tw_client1', arc: ['The first customer', 1, 1], when: () => has('firstclient') && mi() >= 2 && mi() <= 10,
      title: 'Your first customer asks for a favour',
      lines: [['you', 'The client who promised to try you is live. Now they want something made just for them, free, by the end of the month.']],
      c: [
        { l: 'Build it, keep them happy', fx: { usersPct: 10, morale: -4, cashPct: -3 }, t: 'They love it, and tell two friends. Your roadmap slips a month.' },
        { l: 'Quote them a fair price', odds: 0.6, win: { fx: { cashPct: 6, hype: 2 }, t: 'They pay. Your first real invoice.' }, lose: { fx: { users: -30, morale: -3 }, t: 'They leave for someone cheaper.' } },
        { l: 'Say no, nicely', fx: { morale: 2 }, t: 'They stay, grumbling. Your team builds what everyone needs instead.' }] },

    { id: 'tw_viral1', arc: ['The post', 1, 1], when: () => has('viralpost') && mi() >= 2 && mi() <= 10,
      title: 'A journalist wants your story',
      lines: [['friend', 'A big business paper wants a profile. They have read your post. They also asked about your numbers.']],
      c: [
        { l: 'Do the interview, share real numbers', odds: 0.6, win: { fx: { hype: 12, users: 120 }, t: 'A warm profile. Signups jump.' }, lose: { fx: { hype: -6, morale: -4 }, t: 'The headline calls you "another founder with a pitch deck". It stings.' } },
        { l: 'Do it, but only talk about the mission', fx: { hype: 5 }, t: 'A nice piece that nobody remembers next week.' },
        { l: 'Decline until you have traction', fx: { morale: 2 }, t: 'Quiet, and no one can quote your numbers back at you.' }] },

    { id: 'tw_partner1', arc: ['Two careers', 1, 1], when: () => has('partnerabroad') && mi() >= 4 && mi() <= 12,
      title: 'The offer comes through',
      lines: [['you', 'My partner got the job abroad. It starts in two months.']],
      c: [
        { l: 'They take it; you do long distance', fx: { morale: -8, cashPct: 6 }, t: 'Two salaries again, and video calls at odd hours.' },
        { l: 'They turn it down to stay', fx: { morale: -2, hype: 0 }, flag: { partnerstay: 1 }, t: 'They say it is fine. You decide this company has to work.' },
        { l: 'Move the company with them', fx: { morale: 4, users: -40, hype: -3 }, t: 'A new city, a remote team, and a lot of time-zone maths.' }] },

    { id: 'tw_mentor1', arc: ['The mentor', 1, 1], when: () => has('mentor') && mi() >= 6 && mi() <= 14,
      title: 'Your mentor offers to invest',
      lines: [['vikram', 'You called. She listened for an hour, then offered a small cheque and a seat on your board.']],
      c: [
        { l: 'Take the money and the board seat', fx: { cashPct: 20, own: -4 }, later: 'mentorBoardVeto', t: 'Money, and someone who has done this before, at every board meeting. She will also vote.' },
        { l: 'Take the money, keep her as an adviser', fx: { cashPct: 12, own: -4 }, t: 'A smaller cheque for the same stake, but she has no vote.' },
        { l: 'Keep it a friendship', fx: { morale: 4 }, later: 'mentorIntro', t: 'No money, and she still picks up when you call.' }] },

    { id: 'tw_prize1', arc: ['The prize', 1, 1], when: () => has('prize') && mi() >= 2 && mi() <= 10,
      title: 'The incubator\'s terms',
      lines: [['friend', 'The incubator from the competition wants 6% for three months of mentoring, a desk and a demo day.']],
      c: [
        { l: 'Join the programme', fx: { own: -6, hype: 8, cashPct: 8 }, t: 'Demo day gets you in front of every investor in the city.' },
        { l: 'Negotiate the equity down', odds: 0.5, win: { fx: { own: -3, hype: 6 }, t: 'They meet you halfway.' }, lose: { fx: { hype: -2 }, t: 'They give your place to another team.' } },
        { l: 'Keep the trophy and walk away', fx: { morale: 2 }, t: 'You keep all of your company.' }] },

    { id: 'tw_sibling1', arc: ['Family', 1, 1], when: () => false, /* family scenes are off */
      title: 'The college fees are due',
      lines: [['amma', 'The fees are due next week. We are a little short. Only if you can.']],
      c: [
        { l: 'Pay from your own savings', fx: { cashPct: -8, morale: 6 }, t: 'Your sister sends a photo from her first day. Worth it.' },
        { l: 'Pay half, promise the rest', fx: { cashPct: -4, morale: 2 }, t: 'Your mother says it is enough. You know it is not.' },
        { l: 'Explain you cannot right now', fx: { morale: -8 }, t: 'Your father takes a loan. Nobody mentions it at dinner.' }] },

    { id: 'tw_office1', arc: ['The room above the shop', 1, 1], when: () => has('officespace') && mi() >= 8 && mi() <= 16 && !(S().flags && S().flags.office) && !paidPlace(S()),
      title: 'Your uncle needs the room back',
      // told as text, not as a line from 'dad': family speakers are filtered out of arc cards, which left this card blank
      text: 'Your uncle is renting out the room above his shop. He says sorry. You have until the end of the month.',
      c: [
        { l: 'Rent a real office', fx: { cashPct: -6, morale: 5, hype: 2 }, flag: { office: 'rented' }, t: 'A door with your company\'s name on it.' },
        { l: 'Go fully remote', fx: { morale: -3, cashPct: 2 }, t: 'Cheaper. The team misses arguing at the whiteboard.' },
        { l: 'Offer to pay him rent', fx: { cashPct: -3, morale: 1, hype: -1 }, t: 'Family rates. He throws in free tea.' }] },

    { id: 'tw_cold1', arc: ['From zero', 1, 1], when: () => has('coldstart') && mi() >= 4 && mi() <= 24 && (S().users || 0) >= 200,
      title: 'Somebody noticed',
      lines: [['friend', 'A well-known founder just shared your product, with no idea who you are. "Best thing I found this year."']],
      c: [
        { l: 'Thank them publicly and ask to meet', fx: { hype: 9 }, t: 'Coffee turns into introductions. Your network finally exists.' },
        { l: 'Quietly turn it into a case study', fx: { usersPct: 12 }, t: 'Your landing page now has a quote people recognise.' }] },
  ];
}
