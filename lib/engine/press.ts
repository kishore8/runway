/*
 * Press and social media, caused by what the founder did.
 *
 * Every month the engine hands this file the founder's recent decisions (the trail) and the
 * company's state. A story only runs when something happened that a reporter would actually
 * write about: a funding round, a layoff, a launch that landed or flopped, a key customer
 * leaving, a run of fast growth, support so thin that complaints go viral. At most one story
 * every three months, so the press reacts to the biggest thing, not everything.
 */

import { launchBare } from './accounts.ts';

/* Every outlet here is made up. A real paper must never be shown saying something this game invented about a company:
   that puts words in its mouth. Before adding a name, search for it and make sure no real publication uses it.
   tests/press-names.test.ts keeps the real ones out. */
export const OUTLET: Record<string, string[]> = {
  in: ['The Tiffin Ledger', 'Chowk Business', 'The Mandi Ledger', 'Bazaar Byte', 'Gully Business Post'],
  us: ['The Garage Ledger', 'The Founder Wire', 'Main Street Byte', 'The Whiteboard Ledger', 'Demo Day Dispatch'],
  uk: ['The Roundabout Post', 'Thames Ledger', 'The Shilling Wire', 'Britbyte', 'High Street Byte'],
  sg: ['The Merlion Ledger', 'Orchard Business Post', 'Hawker Wire', 'The Shophouse Post', 'Void Deck Wire'],
  ae: ['Souk Wire', 'The Dhow Dispatch', 'Corniche Business Post', 'Creek Capital Post', 'The Dune Ledger'],
  ng: ['The Lagos Ledger', 'The Okada Dispatch', 'Harmattan Wire', 'The Suya Ledger', 'Jollof Capital'],
};

export function pressStep(S: any, api: any) {
  if (!S.clim || S.phase !== 'hq') return;
  const mi = S.mi || 0;
  if (mi - (S.pressAt ?? -99) < 5) return;
  if ((S.inbox || []).some((m: any) => m.press && !m.res)) return;
  const since = S.pressSeen ?? -1, recent = (S.trail || []).filter((t: any) => t.mi > since && t.mi >= mi - 2);
  const O = OUTLET[api.ctry] || OUTLET.in, out = O[api.hh('press', mi) % O.length], co = S.co;
  const story = pick(S, api, recent, out, co);
  S.pressSeen = mi;
  if (!story) return;
  /* the same kind of story at most once a year */
  const K = (S.pressK = S.pressK || {}), kind = story.title.replace(/^\S+ (\S+ )?/, '').slice(0, 18);
  if (mi - (K[story.k || kind] ?? -99) < 12) return;
  K[story.k || kind] = mi;
  S.pressAt = mi;
  api.inboxAdd({ press: 1, from: out, exp: mi + 2, ...story });
}

function pick(S: any, api: any, recent: any, out: any, co: any) {
  const has = (re: RegExp, k?: string) => recent.find((t: any) => (!k || t.k === k) && re.test(t.t));
  const M = api.money;
  const raise = recent.find((t: any) => t.k === 'term');
  if (raise && !S.listed) return { // a listing is not a round
    title: `${out} wants the story of your round`, k: 'raise', learn: 'Announce a round when it helps you hire and sell. Share only numbers you are happy to see quoted forever.',
    text: `${out} heard about the round before your announcement went out. They want an interview this week, with numbers.`,
    c: [
      { l: 'Give the interview and share your growth numbers', fx: { hype: 9 }, rivalHeat: 1, t: 'A big story. Candidates and customers call. So does your rival, in a way: they start hiring from your team.' },
      { l: 'Confirm the round, keep the numbers private', fx: { hype: 4 }, t: 'A short piece. Investors respect the discretion.' },
    ],
  };
  const cut = has(/cut \d+%|layoff|let .* go/i);
  if (cut) return {
    title: `${out} is asking about your layoffs`, k: 'layoff', learn: 'Be honest, fast and generous with the people you let go. People remember how a layoff was handled longer than the layoff itself.',
    text: `A reporter at ${out} has messages from people you let go and wants a comment before the story runs tomorrow.`,
    c: [
      { l: 'Give an honest statement: what happened and what you did for them', fx: { hype: -4, morale: 4 }, t: 'The story is fair. Your team reads it and feels you stood up for them.' },
      { l: 'No comment', fx: { morale: -4 }, t: 'The story is short, because there is nothing to quote. Your team notices you said nothing for them.' },
      { l: 'Call it a "restructuring for growth"', odds: 0.4, win: { fx: { hype: -1 }, t: 'It lands as a routine business story.' }, lose: { fx: { hype: -10, morale: -8 }, t: 'Former employees post screenshots that contradict you. The internet enjoys it.' } },
    ],
  };
  const landed = has(/^Launched .*: it landed/);
  if (landed) { const n = 'your ' + launchBare(landed.t.replace(/^Launched (.*): it landed$/, '$1')); return {
    title: `${out} reviewed ${n}`, k: 'review', learn: 'Good press comes from good product. Use the moment to recruit and sell, not to celebrate.',
    text: `${out} tried ${n} and liked it. They want a quote from you for the piece.`,
    c: [
      { l: 'Credit the team by name', fx: { hype: 2, morale: 6 }, t: 'A good review, and a team that reads its own names in print.' },
      { l: 'Talk about what is coming next', fx: { hype: 8, usersPct: 2 }, t: 'The review ends with your roadmap. Customers start asking when.' },
    ],
  }; }
  const flop = has(/^Launched .*: it flopped/);
  if (flop) { const n = 'your ' + launchBare(flop.t.replace(/^Launched (.*): it flopped$/, '$1')); return {
    title: `${out} called ${n} "a misfire"`, k: 'flop', learn: 'Answer criticism in public with specifics: what you learned and what changes. Silence lets the review speak for you.',
    text: `${out} published a harsh review of ${n}. It is the top post in two founder groups.`,
    c: [
      { l: 'Reply publicly: what you learned and what you will fix', odds: 0.65, win: { fx: { hype: 3, morale: 2 }, t: 'Founders share your reply more than the review. Owning it works.' }, lose: { fx: { hype: -6 }, t: 'Your reply reads as defensive, and now it is the story.' } },
      { l: 'Ignore it', fx: { hype: -4, morale: 1 }, t: 'The team keeps building. The review becomes the first result when people search for you.' },
    ],
  }; }
  if ((S.acctLost || 0) > (S.pressLost || 0)) {
    S.pressLost = S.acctLost;
    return {
      title: `${out} reports that a big customer dropped ${co}`, k: 'lost', learn: 'Be candid with the press about bad news. Reporters and customers both forgive a straight answer faster than spin.',
      text: `${out} learned that one of your key customers left. They ask whether others are leaving too.`,
      c: [
        { l: 'Share what went wrong and what changed since', fx: { morale: 3, usersPct: -1 }, t: 'A short, fair item. Two customers ask whether it could happen to them too.' },
        { l: 'Point to your newest customers instead', fx: { hype: -4 }, t: 'The reporter notices you did not answer the question.' },
      ],
    };
  }
  if (api.supCov() < 0.55 && S.users > 3000) return {
    title: 'A customer’s angry post is going viral', k: 'viral', learn: "Fix the person's problem first, in public. Then fix the cause, which is usually not enough support for the number of customers.",
    text: `A customer waited ${Math.max(3, Math.round((1 - api.supCov()) * 12))} days for a reply and posted about it. It has been shared thousands of times, and ${out} picked it up.`,
    c: [
      { l: `Apologise publicly and fix their problem today (${M(Math.max(50000, Math.round(api.mrr() * 0.01)))})`, fx: { cash: -Math.max(50000, Math.round(api.mrr() * 0.01)), hype: 2 }, t: 'Your reply gets more likes than the complaint. Now hire support before it happens again.' },
      { l: 'Reply privately and wait for it to blow over', fx: { hype: -7, usersPct: -2 }, t: 'It does blow over, slowly, taking some customers with it.' },
    ],
  };
  const h = S.hist || [];
  if (h.length > 4 && h[h.length - 4] > 0 && h[h.length - 1] / h[h.length - 4] > 1.3) return {
    title: `${out} wants to profile you`, k: 'profile', learn: 'Credit the team in public. Founders who make it only about themselves pay for it in hiring and morale.',
    text: `Revenue is up ${Math.round((h[h.length - 1] / h[h.length - 4] - 1) * 100)}% in three months, and ${out} noticed. They want a founder profile with photos at the office.`,
    c: [
      { l: 'Do it, and bring the team into the photos', fx: { hype: 10, morale: 5, usersPct: -1 }, t: 'A week of interviews and photos. Your team shares it everywhere, and recruiting gets easier for months.' },
      { l: 'Do it alone, as the face of the company', fx: { hype: 12, morale: -3 }, t: 'A great piece about you, done in an afternoon. The team notices it is only about you.' },
      { l: 'Decline: heads down', fx: { morale: 2 }, t: 'Your rival takes the slot the next month.' },
    ],
  };
  return null;
}
