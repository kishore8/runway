// Real-time decisions: moments that play out in real hours, not game months. A customer decides by 9 pm,
// a term sheet lapses at noon, your best engineer has another offer until today. You answer whenever you
// like before the deadline; if you don't, the last option (doing nothing) happens. They arrive when the
// game's months run out, so there is always something real to come back to.
//
// Each builder gets a small context and returns an inbox message: title, from, d (the situation),
// c (choices: l = label, fx = effects, t = what happened, optional odds via a {w, fx, t} list in `r`).

export type LiveCtx = {
  co: string; mrr: number; users: number; /** customers per base customer (effects are written in base units) */ reach?: number; cash: number; hype: number; morale: number;
  rival: string; staff: number; hq: boolean; money: (n: number) => string; cust: string; mentor: string; rng: () => number;
};
type Fx = Record<string, number | undefined>;
/* `owe`: a promise this answer makes that comes due later (owed.ts), on the option or on one of its outcomes */
type Owe = { months: number; k: string; off?: number; who?: string };
type Choice = { l: string; fx?: Fx; t: string; owe?: Owe; r?: { w: number; fx: Fx; t: string; owe?: Owe }[] };
export type LiveMsg = { kind: string; title: string; from: string; d: string; c: Choice[] };

const big = (n: number, x: number) => Math.max(10000, Math.round((n * x) / 1000) * 1000);

export const LIVE: Record<string, (x: LiveCtx) => LiveMsg | null> = {
  // a large customer wants a discount for a longer contract
  deal: (x) => {
    if (x.mrr <= 0) return null;
    const v = big(x.mrr, 2.2), u = Math.max(20, Math.round(x.users / (x.reach || 1) * 0.06));
    return {
      kind: 'deal', title: 'A big customer decides today', from: 'Head of sales',
      d: `A large ${x.cust} wants a two-year contract worth about ${x.money(v)} if you give 15% off. Their team decides today; they want your answer before then.`,
      c: [
        { l: 'Accept 15% off for two years', fx: { cash: Math.round(v * 0.85 * 0.3), users: u }, owe: { months: 24, k: 'term', off: 15, who: 'large' }, t: 'They signed. Lower price, but two years of steady revenue.' },
        { l: 'Counter at 7% off', t: 'You held your ground.', r: [
          { w: 55, fx: { cash: Math.round(v * 0.93 * 0.3), users: u, morale: 3 }, owe: { months: 24, k: 'term', off: 7, who: 'large' }, t: 'They took the 7%. The sales team is thrilled.' },
          { w: 45, fx: { hype: -2 }, t: 'They went with a cheaper rival instead.' },
        ] },
        { l: 'Let it go', fx: {}, t: 'The deal went to someone else.' },
      ],
    };
  },
  // your best engineer has an offer from the rival
  poach: (x) => {
    if (x.staff < 3) return null;
    const raise = big(x.mrr || 200000, 0.08);
    return {
      kind: 'poach', title: `Your best engineer has an offer from ${x.rival}`, from: 'Your best engineer',
      d: `"${x.rival} offered me 40% more. I like it here, but I need an answer from you today."`,
      c: [
        { l: `Match it (${x.money(raise)} a month more)`, fx: { cash: -raise * 3, morale: 4 }, t: 'They stayed, and the team noticed you back your people.' },
        { l: 'Offer shares instead of cash', fx: { own: -0.5, morale: 6 }, t: 'They stayed for a bigger stake in what you are building.' },
        { l: 'Wish them well', fx: { morale: -8, hype: -1 }, t: `They joined ${x.rival}. Two others are now looking around.` },
      ],
    };
  },
  // a journalist writing about your industry
  press: (x) => ({
    kind: 'press', title: 'A journalist wants a comment before deadline', from: 'A business journalist',
    d: `"I'm writing about companies like ${x.co} and file my story today. Can I quote you on where the industry is going?"`,
    c: [
      { l: 'Give a thoughtful interview', t: 'You spoke on the record.', r: [
        { w: 70, fx: { hype: 8, users: Math.max(10, Math.round(x.users / (x.reach || 1) * 0.03)) }, t: 'The story made you look like the one to watch.' },
        { w: 30, fx: { hype: 2 }, t: 'They used one line, out of context. Still, your name was in it.' },
      ] },
      { l: 'Send a short written statement', t: 'You sent a statement.', r: [{ w: 80, fx: { hype: 3 }, t: 'A safe quote made the story.' }, { w: 20, fx: { hype: -2 }, t: 'They printed one line of it, out of context.' }] },
      { l: 'No comment', fx: {}, t: 'The story ran without you. Your rival was quoted instead.' },
    ],
  }),
  // a distributor or partner offers a bigger launch
  partner: (x) => {
    if (!x.hq) return null;
    const cost = big(Math.max(x.mrr, 100000), 1.5);
    return {
      kind: 'partner', title: 'A partner offer expires today', from: 'A large partner',
      d: `A national partner can put ${x.co} in front of their customers next month, for a fee of ${x.money(cost)}. Their slot goes to someone else if you don't confirm today.`,
      c: [
        { l: `Pay ${x.money(cost)} and launch with them`, t: 'You signed.', r: [
          { w: 60, fx: { cash: -cost, usersPct: 12, hype: 5 }, t: 'Their customers came in big numbers.' },
          { w: 40, fx: { cash: -cost, usersPct: 3 }, t: 'Fewer sign-ups than promised. A lesson in testing partners small first.' },
        ] },
        { l: 'Ask for a small pilot first', t: 'You asked for a pilot.', r: [
          { w: 50, fx: { cash: -Math.round(cost * 0.25), usersPct: 3 }, t: 'They agreed to a small pilot. It went well.' },
          { w: 50, fx: {}, t: 'They passed. They only do full launches.' },
        ] },
        { l: 'Pass', fx: {}, t: 'The slot went to another company.' },
      ],
    };
  },
  // the mentor offers an introduction that won't wait
  intro: (x) => ({
    kind: 'intro', title: `${x.mentor} can introduce you today`, from: x.mentor,
    d: `"An investor I trust is in town only today. I can set up coffee if you can prepare a one-page update by this evening. Want me to?"`,
    c: [
      { l: 'Yes, I will send the update', t: 'You prepared the update and met them.', r: [
        { w: 60, fx: { hype: 5, morale: 2 }, t: 'They liked your numbers and asked to stay in touch for your next round.' },
        { w: 40, fx: { hype: 1 }, t: 'Polite interest. You learned what they look for.' },
      ] },
      { l: 'Not this time', fx: {}, t: 'No meeting this time.' },
    ],
  }),
};

export const LIVE_KINDS = Object.keys(LIVE);
