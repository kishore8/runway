/* "Because you…": choices that come back months later, named.

   When a decision clearly moved customers or the team, the game remembers it. Months later the brain brings
   it back as a new decision that quotes the original choice: a customer you won now runs buying at a bigger
   company; customers who left after a choice can be won back; the team still talks about how you treated
   them. Which one comes back, and when, is the brain's call (good news when the story is tense, a reckoning
   when it is calm), so the same choice can echo differently in different runs.

   A callback is only data here; core.ts schedules, picks and sends it. */

export type CbKind = 'fan' | 'lost' | 'proud' | 'hurt' | 'gone';
export type CbCtx = { quote: string; when: string; co: string; rival: string; offer: number; money: (n: number) => string; U: string; nth?: number }; // nth: how many of this kind this company has had before
export type CbChoice = { l: string; fx?: Record<string, number | undefined>; odds?: number; win?: any; lose?: any; t?: string; rv?: number };
export type CbDef = {
  ev: string;                 // the event kind the brain's director weighs it as
  good: boolean;              // good news or a reckoning
  in: [number, number];       // months after the choice
  make: (x: CbCtx) => { title: string; text: string; c: CbChoice[]; learn: string };
};

/* The title names the choice that is coming back. All four used to arrive under the same few words every time ("The team still
   talks about it"), so in a long game the inbox looked like the same letter again, though each was about a different day. */
export const short = (s: any): string => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > 38 ? t.slice(0, 36).trimEnd() + '…' : t; };

export const CALLBACKS: Record<CbKind, CbDef> = {
  fan: {
    ev: 'media', good: true, in: [4, 8],
    make: (x) => ({
      title: `A customer you won with “${short(x.quote)}” is back`,
      // a long game meets this several times: each time a different customer
      text: [
        `Because you chose “${x.quote}” in ${x.when}, one of the ${x.U} who joined then became a fan. She now runs buying at a much bigger company and wants ${x.co} for all of it.`,
        `You chose “${x.quote}” in ${x.when}. One of the ${x.U} who came then has told everyone since, and she has just been made head of purchasing at a much larger firm. ${x.co} is the first call she made.`,
        `Remember “${x.quote}”, back in ${x.when}? One of the ${x.U} it won you started a company of her own. It has grown fast, and she wants ${x.co} across every team.`,
      ][(x.nth || 0) % 3],
      learn: 'Early customers you treat well become your best salespeople years later, often at bigger companies.',
      c: [
        { l: 'Take the meeting yourself', odds: 0.65, win: { fx: { usersPct: 6, cash: x.offer }, t: 'She signs. The deal pays for itself in a quarter.' }, lose: { fx: { morale: -2 }, t: 'Her procurement team stalls it for a year.' } },
        { l: 'Send someone from the team', fx: { usersPct: 2 }, t: 'A smaller deal than she hoped for, but a deal.' },
      ],
    }),
  },
  lost: {
    ev: 'support', good: false, in: [4, 9],
    make: (x) => ({
      title: `You lost customers over “${short(x.quote)}”. They are still out there`,
      text: `When you chose “${x.quote}” in ${x.when}, some ${x.U} left. A survey says many of them would come back for the right offer${x.rival ? `, before ${x.rival} locks them in` : ''}.`,
      learn: 'Winning back a customer who left usually costs less than finding a new one, if you fix what made them leave.',
      c: [
        { l: `Win them back: a welcome-back offer (${x.money(x.offer)})`, fx: { cash: -x.offer, usersPct: 4 }, t: 'Many come back. A few tell you exactly why they left.' },
        { l: 'Let them go and focus on new customers', fx: {}, rv: 0.02, pro: ['no money spent'], t: 'They stay gone.' },
      ],
    }),
  },
  proud: {
    ev: 'media', good: true, in: [4, 8],
    make: (x) => ({
      title: `The team still talks about “${short(x.quote)}”`,
      text: `People still mention the day you chose “${x.quote}” in ${x.when}. One of your team has a friend, one of the best in the city, who wants to work for a founder like that.`,
      learn: 'How you treat people in hard moments becomes the story candidates hear before they ever meet you.',
      c: [
        { l: 'Meet the friend this week', fx: { cash: -x.offer, morale: 2, hype: 3 }, t: 'A great hire says yes, and tells everyone why. Their salary starts next month.' },
        { l: 'Thank the team, but no new hires now', fx: { morale: 4 }, t: 'The team is glad you noticed, and that you are careful with money.' },
      ],
    }),
  },
  hurt: {
    ev: 'people', good: false, in: [3, 6],
    make: (x) => ({
      title: `The team has not forgotten “${short(x.quote)}”`,
      text: `Since you chose “${x.quote}” in ${x.when}, the team has been quieter in meetings. Someone finally says it out loud at the all-hands.`,
      learn: 'Teams forgive hard decisions faster when the founder names them, explains them and makes amends where they can.',
      c: [
        { l: `Own it at the all-hands and pay a thank-you bonus (${x.money(x.offer)})`, fx: { cash: -x.offer, morale: 10 }, t: 'The air clears. People start arguing in meetings again, which is good.' },
        { l: 'Say it was the right call and move on', fx: { morale: -5 }, t: 'Nobody argues. Two people update their CVs.' },
      ],
    }),
  },
  gone: {
    ev: 'rival', good: false, in: [6, 12],
    make: (x) => ({
      title: 'Someone you let go is back in the story',
      text: `The person you let go in ${x.when} has joined ${x.rival || 'a rival'}, and knows exactly how ${x.co} works.`,
      learn: 'People you let go still know your plans and your customers. How you part shapes what they do next.',
      c: [
        { l: 'Call them and part on good terms', fx: { morale: 2 }, rv: -0.02, t: 'They tell you they will not poach your customers. Mostly, they do not.' },
        { l: 'Remind them of their contract', odds: 0.5, win: { fx: {}, t: 'They back off.' }, lose: { fx: { hype: -3 }, rv: 0.04, t: 'The letter leaks. It looks petty.' } },
      ],
    }),
  },
};

/** Which callback, if any, a decision should leave behind. `big` is how many customers count as a big swing. */
const OWN = /^(A customer you won |The customers you lost|You lost customers over |The team still talks|The team has not forgotten|Someone you let go)/;
/* Decisions about the founder's own life: a loan in your name, your health, your home. */
const PRIVATE = /^(Your doctor|The loan payment|A collections agent|The offer comes through|The college fees|Your uncle needs|Running on fumes|Founder burnout|The long walk home)/;
export function cbFor(x: { k: string; t: string; du: number; dm: number }, big: number): CbKind | null {
  if (OWN.test(x.t)) return null; // a callback's own answer does not start another one
  if (x.k === 'fire') return 'gone';
  if (!['ev', 'msg', 'scene', 'choose'].includes(x.k)) return null;
  if (x.du >= big) return 'fan';
  if (x.du <= -big) return 'lost';
  if (PRIVATE.test(x.t)) return null; // the team never heard about it, so it cannot still be talking about it
  if (x.dm >= 6) return 'proud';
  if (x.dm <= -6) return 'hurt';
  return null;
}

/** The choice itself, from a trail line like "A process keeps breaking: Fix it properly". `label` is the choice as the
 *  player saw it, when known: it may hold a colon of its own ("Follow the plan: sleep, exercise, real meals"). */
export function quoteOf(t: string, label = ''): string {
  const i = t.lastIndexOf(': ');
  const q = (label && t.endsWith(': ' + label) ? label : i >= 0 ? t.slice(i + 2) : t).trim();
  return q.length > 70 ? q.slice(0, 67) + '…' : q;
}
