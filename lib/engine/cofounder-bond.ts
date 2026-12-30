/*
 * How much of the company a co-founder carries, from how things stand between the two founders.
 *
 * Before this, a co-founder answered customers and built the product at the same rate whether the two of you had
 * kept every promise to each other or broken them all. And one who had left went on doing both.
 *
 * Now a co-founder you have earned the trust of takes more than half: the calls you miss, the build you did not get
 * to. One who has stopped trusting you does a co-founder's job and no more. One who has left does nothing.
 *
 * Trust is not set here. It moves where it always has: the plans the two of you agreed and whether you kept them
 * (partner-plan.ts), what you answered when they came to you (people.ts), the promises you made them. This file only
 * reads it. The same two lines as a lead's trust in the fortnight (READ in fortnight.ts), so the game means one thing
 * by "trusts you" and "doubts you".
 *
 * Untuned: the two weights are first values.
 */
export const BOND = { trusts: 70, doubts: 40, carries: 1.25, holdsBack: 0.75 };
export type Stance = 'carries' | 'even' | 'back';

export const stance = (trust: number): Stance => (trust >= BOND.trusts ? 'carries' : trust < BOND.doubts ? 'back' : 'even');
/** The co-founder's share of a founder's work: 1 is a founder's worth. */
export const weight = (trust: number): number => ({ carries: BOND.carries, even: 1, back: BOND.holdsBack })[stance(trust)];

/** What the people page says under their name. Nothing when things are ordinary. */
export const LINE: Record<Stance, string> = {
  carries: 'Takes the calls you miss and the work you did not get to.',
  even: '',
  back: "Does a co-founder's job, and no more.",
};
/** One line in the company log when it changes. Null when nothing is worth saying. */
export function turn(n: string, from: Stance | undefined, to: Stance): string | null {
  if (!from || from === to) return null;
  if (to === 'carries') return `${n} has started picking up what you miss.`;
  if (to === 'back') return `${n} has stopped staying late.`;
  return from === 'carries' ? `${n} is back to carrying half, not more.` : `${n} is staying late again.`;
}
