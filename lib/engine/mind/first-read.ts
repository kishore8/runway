/*
 * The first rival can be read.
 *
 * The garage version of plot.ts. When the first rival opens, everybody sees the cheap launch offer. It may not be the
 * plan. The rival is after one of three things: your price, your customers or your product. Two of the three things you
 * notice are signs of it and one means nothing, and what the rival founder says fits the plan too. The three answers on
 * the card each protect one of them. A month later the plan happens: before the investor meets you, so it shows in
 * the numbers the investor sees.
 *
 * The card never says which plan it is. Pure rules: core.ts draws the card and applies the result.
 */
export type Aim = 'price' | 'customers' | 'product';
export const AIMS: Aim[] = ['price', 'customers', 'product'];
type Def = {
  signs: string[];
  /** what the founder protected, for the result */
  guard: string;
  did: string;
  ready: string;
  hit: Record<string, number>;
  why: string;
};
export const READ: Record<Aim, Def> = {
  price: {
    signs: [
      'Their launch offer has no end date on it.',
      'Their founder told a reporter that they do not need to make money this year.',
      '{r} pays suppliers months in advance.',
      'Their printed price list has a sticker over every price.',
    ],
    guard: 'matched the price',
    did: 'cut the price a second time',
    ready: 'You had already matched the first cut, so nobody had a reason to leave.',
    hit: { usersPct: -5 },
    why: 'They could afford to lose money for much longer than one launch.',
  },
  customers: {
    signs: [
      'The first person {r} hired was a salesperson.',
      'Somebody has been asking your customers when they last heard from you.',
      'Their founder followed eleven of your customers online in one evening.',
      '{r} offers to do all the work of moving over from another company.',
    ],
    guard: 'called your customers',
    did: 'phoned your customers one by one',
    ready: 'You had called first. Several customers told you what {r} offered them.',
    hit: { usersPct: -4, morale: -2 },
    why: 'They wanted the people who already pay you, and they asked first.',
  },
  product: {
    signs: [
      'One of your newest sign-ups uses a {r} email address.',
      'Someone from {r} asked one of your customers to show them everything you do.',
      '{r} is hiring people who can make what you make.',
      'Their website has a page that says “coming soon” and nothing else.',
    ],
    guard: 'kept building',
    did: 'launched a close copy of what you sell',
    ready: 'You had kept building, so they copied last month’s version of you.',
    hit: { hype: -5, usersPct: -2 },
    why: 'They were studying what you sell, not what you charge.',
  },
};
export const NOTHING = [
  '{r} put up a very large sign.',
  'Their founder wrote a long post about cold showers.',
  '{r} gave away free tote bags.',
  'Their launch party went on until two in the morning.',
];
/** Which plan each answer on the card protects against. */
const PROTECTS: Record<string, Aim> = { price: 'price', service: 'customers', ignore: 'product' };

/* neighbouring numbers are alike in their last digits, so mix them before using one */
const mix = (h: number) => {
  let x = Math.abs(h) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return (x ^ (x >>> 15)) >>> 0;
};

/** The plan follows the rival's character, so the quote on the card is a clue as well. `h` is a stable number. */
export function aim(style: string | undefined, h: number): Aim {
  if (style === 'cutter') return 'price';
  if (style === 'copycat') return 'product';
  if (style === 'poacher') return 'customers';
  /* the one with the most money does not need the cheap offer: it is a distraction */
  if (style === 'deep') return mix(h) % 2 ? 'product' : 'customers';
  return AIMS[mix(h) % 3];
}
const pick = <T>(a: T[], h: number) => a[mix(h) % a.length];

/** Three things the founder noticed: two signs and one that means nothing, in an order that gives nothing away. */
export function signs(a: Aim, rival: string, h: (k: string) => number): string[] {
  const D = READ[a],
    one = pick(D.signs, h('s1')),
    two = pick(
      D.signs.filter((x) => x !== one),
      h('s2'),
    ),
    L = [one, two, pick(NOTHING, h('n'))];
  return [
    [0, 1, 2],
    [2, 0, 1],
    [0, 2, 1],
  ][mix(h('o')) % 3].map((i) => L[i].replace(/\{r\}/g, rival));
}

export type Seen = { ok: boolean; title: string; text: string; fx: Record<string, number> };
/** What the plan was, and what it did. `met` is the answer the founder gave (flags.rivalMet). */
export function outcome(a: Aim, met: string, rival: string): Seen {
  const D = READ[a],
    g = PROTECTS[met],
    say = (s: string) => s.replace(/\{r\}/g, rival);
  if (!g)
    return {
      ok: false,
      title: `What ${rival} was really doing`,
      text: say(`{r} ${D.did}. ${D.why} You had answered in your own way, and it did little harm.`),
      fx: {},
    };
  if (g === a)
    return {
      ok: true,
      title: `You read ${rival} right`,
      text: say(`{r} ${D.did}. ${D.ready} People heard about it.`),
      fx: { usersPct: 6, hype: 4 },
    };
  return {
    ok: false,
    title: `What ${rival} was really doing`,
    text: say(`{r} ${D.did}. ${D.why} You had ${READ[g].guard} instead. Two of the three things you noticed pointed to this.`),
    fx: { ...D.hit },
  };
}
