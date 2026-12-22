/*
 * What is the rival really up to?
 *
 * Twice a year the rival picks a plan, and it is not random: it goes for the weakest thing about your company. It cannot
 * hide everything it does, so three things reach you: two are signs of the plan and one means nothing. You choose what to
 * protect. Three months later the plan happens. Read it right and it fails; read it wrong and it lands.
 *
 * The plan itself never leaves the server. Pure rules: core.ts measures the company and applies the result.
 */
export type Plot = 'price' | 'people' | 'accounts' | 'product' | 'city';
export type Weak = Record<Plot, number>;
type Def = { signs: string[]; guard: string; share: number; gfx: Record<string, number>; gpro: string; gt: string; did: string; hit: Record<string, number>; hitSat?: number };
export const PLOTS: Record<Plot, Def> = {
  price: { signs: ['{r} signed a supply deal twice the size it needs.', 'Their finance head told a podcast that margin is “a choice”.', 'They have stopped offering annual plans.', 'Their website now asks visitors what they pay today.'],
    guard: 'Prepare a cheaper plan you can launch overnight', share: 0.2, gfx: { hype: -1 }, gpro: 'ready if they cut prices', gt: 'The cheaper plan sits in a drawer, tested and priced.', did: 'cut prices by a third overnight', hit: { usersPct: -3 } },
  people: { signs: ['{r} posted fourteen jobs this week. You have people in every one of those roles.', 'Their recruiter has started following your team online.', 'They rented two more floors and have nobody to put on them.', 'Someone on your team asked how notice periods work.'],
    guard: 'Sit down with your best people, one by one', share: 0.12, gfx: { morale: 3, hype: -2 }, gpro: 'ready if they come for your team', gt: 'Three of them had already been called. All three told you.', did: 'made offers to five of your best people in one day', hit: { morale: -6 } },
  accounts: { signs: ['{r}’s sales head has flown to the same city three times this month.', 'They hired someone who used to buy from you.', 'One of your key customers has asked for a copy of the contract.', 'They are giving a talk on “switching without pain”.'],
    guard: 'Extend your key customers’ contracts early, on better terms', share: 0.25, gfx: {}, gpro: 'ready if they go for your customers', gt: 'Two customers sign the same week. One admits why they hesitated.', did: 'offered your key customers six months free to switch', hit: { usersPct: -2 }, hitSat: -18 },
  product: { signs: ['{r} has gone quiet. No launches, no posts, no price changes for two months.', 'They are asking a few customers to sign a secrecy agreement.', 'Their engineers’ cars are still outside at midnight.', 'They cancelled their stand at the trade fair.'],
    guard: 'Bring your next release forward', share: 0.2, gfx: { morale: -3 }, gpro: 'ready if they launch something big', gt: 'You ship early. It is rough in two places and right in the rest.', did: 'launched a product that makes yours look a year old', hit: { usersPct: -2, hype: -5 } },
  city: { signs: ['{r} is hiring people who speak a language nobody in their office speaks.', 'They registered a new branch address for tax.', 'A property agent says they are looking at shopfronts, but not here.', 'They have bought radio ads for next month, only local stations.'],
    guard: 'Strengthen your weakest city before anyone else does', share: 0.2, gfx: { morale: -1 }, gpro: 'ready if they open next to you', gt: 'Two good people move there, and the phones get answered.', did: 'opened across the road from your weakest office', hit: { usersPct: -2, hype: -2 } },
};
export const NOISE = ['{r} sponsored a half marathon.', 'Their founder was photographed with a cricketer.', '{r} repainted its office.', 'They changed the colour of their logo, and then changed it back.', 'Their founder posted a long note about waking up at 4 am.', '{r} won an award nobody had heard of.'];

/** The plan: the weakest thing about the company, now and then the second weakest, so the signs still matter. `u` is 0..1. */
export function choose(w: Weak, last: Plot | null, u: number): Plot {
  const L = (Object.keys(w) as Plot[]).filter((k) => w[k] > 0 && k !== last).sort((a, b) => w[b] - w[a]);
  return L[u < 0.75 || L.length < 2 ? 0 : 1] || 'product';
}
const pick = <T,>(a: T[], h: number) => a[Math.abs(h) % a.length];

/** The message. `h` gives a stable number for each question it is asked. Nothing in it says which answer is right. */
export function letter(plot: Plot, w: Weak, x: { rival: string; cost: (share: number) => number; money: (n: number) => string; h: (k: string) => number }) {
  const fill = (s: string) => s.replace(/\{r\}/g, x.rival), D = PLOTS[plot];
  const a = pick(D.signs, x.h('s1')), b = pick(D.signs.filter((s) => s !== a), x.h('s2')), signs = [a, b, pick(NOISE, x.h('n'))];
  const order = [[0, 1, 2], [2, 0, 1], [0, 2, 1], [1, 2, 0]][Math.abs(x.h('o')) % 4];
  const others = (Object.keys(PLOTS) as Plot[]).filter((k) => k !== plot && w[k] > 0).sort((p, q) => w[q] - w[p]).slice(0, 2);
  const guards = [plot, ...others].sort((p, q) => x.h('g' + p) - x.h('g' + q));
  return {
    title: `${x.rival} is planning something`, from: 'Market news', plot: 1,
    text: `Three things you heard this month. ${order.map((i) => fill(signs[i])).join(' ')} One of them probably means nothing. You can protect one thing before they move.`,
    learn: 'You rarely see a competitor’s plan, but you often see what it needs. Ask what each sign would be for, and which of your weak spots it fits.',
    c: [
      ...guards.map((k) => { const cost = x.cost(PLOTS[k].share); return { l: `${PLOTS[k].guard} (${x.money(cost)})`, fx: { cash: -cost, ...PLOTS[k].gfx }, pro: [PLOTS[k].gpro], con: ['leaves everything else open'], mind: { a: 'guard', k }, t: PLOTS[k].gt }; }),
      { l: 'Ignore them and keep working', fx: { morale: 1 }, con: ['whatever it is will land'], mind: { a: 'guard', k: 'none' }, t: 'You do not look up. They might not matter.' },
    ],
  };
}
export function reveal(plot: Plot, guard: string, x: { rival: string; signs?: string }) {
  const D = PLOTS[plot], ok = guard === plot;
  return ok
    ? { ok, title: `You read ${x.rival} right`, fx: { usersPct: 5, hype: 5, morale: 3 } as Record<string, number>, rival: -0.14, text: `${x.rival} ${D.did}. You were ready. It cost them a great deal, and some of their own customers came to see why you were not worried.` }
    : { ok, title: `So that was ${x.rival}’s plan`, fx: { ...D.hit } as Record<string, number>, sat: D.hitSat, rival: 0.02, text: `${x.rival} ${D.did}. ${guard === 'none' ? 'You had decided not to look.' : `You had protected something else (“${PLOTS[guard as Plot]?.guard.toLowerCase() || ''}”).`} Look back at the signs: that is what they were for, and it went straight at a weak spot of yours.` };
}
