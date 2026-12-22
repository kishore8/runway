/*
 * Three ways to answer an investor, and none of them is the right one.
 *
 *   plan     answer straight and show the plan. Certain. It helps more when the real number is good, and admitting a
 *            weak one costs a little of the price they offer.
 *   promise  commit to a target. It convinces more, at full price, but the team has to deliver it, and a company that is
 *            not growing or has broken its word before is likely to hear about it again.
 *   bold     sell the upside. A gamble: the odds follow how strong the company really is on this question.
 *
 * So a strong company can be bold, a company near the line needs the certain answer, and one that must protect its
 * price has to promise something. Pure rules: core.ts passes the company in, rolls the dice and applies the result.
 */
export type Stance = 'plan' | 'promise' | 'bold';
export type PitchWhere = {
  /** how good the company really is on this question, 0..1 */
  s: number;
  /** the partner's focus, when it is a partner meeting */
  focus?: string;
  /** how well the founder has kept promises, 0..1 (0.5 = not known) */
  word: number;
  morale: number;
};
export type Outlook = {
  /** confidence if it lands, and if it does not (the same for a certain answer) */
  win: number; lose: number;
  /** 0..1; 1 for a certain answer */
  odds: number;
  /** percent off the price they offer */
  cut: number;
  morale: number;
  why: string;
};
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : (a + b) / 2));

export function outlook(k: Stance, w: PitchWhere): Outlook {
  const s = cl(w.s), weak = s < 0.4, strong = s >= 0.7;
  if (k === 'plan') {
    const v = Math.round(3 + 8 * s) + (w.focus === 'margin' ? 2 : 0);
    return { win: v, lose: v, odds: 1, cut: Math.round(5 - 4 * s), morale: 0, why: weak ? 'you admit a weak spot' : 'they see the risks too' };
  }
  if (k === 'promise') {
    const v = w.word < 0.35 ? 6 : 12;
    return { win: v, lose: v, odds: 1, cut: 0, morale: w.morale < 45 ? -4 : -2,
      why: w.word < 0.35 ? 'they have heard about promises you did not keep' : w.morale < 45 ? 'the team is already tired' : 'the team has to deliver it' };
  }
  const odds = cl(0.22 + 0.56 * s + (w.focus === 'growth' ? 0.1 : w.focus === 'margin' ? -0.1 : 0), 0.12, 0.85);
  return { win: 18, lose: -13, odds, cut: 0, morale: 0, why: strong ? 'your numbers back it up' : weak ? 'your numbers do not back it up' : '' };
}

/** The chance a promise made in a pitch comes back: likelier when sales are flat or the team is tired. */
export function missChance(x: { growth: number | null; morale: number }): number {
  let p = 0.4;
  if (x.growth != null) p += x.growth >= 0.08 ? -0.2 : x.growth < 0.03 ? 0.2 : 0;
  if (x.morale < 45) p += 0.15;
  return cl(p, 0.1, 0.85);
}
