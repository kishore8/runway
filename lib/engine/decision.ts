/** The story sets difficulty, the company model supplies readiness. No draw at click time.
 * External events such as who approaches the company still vary by run.
 */
export function clears(readiness: number, requirement = 0.5): boolean {
  return Number.isFinite(readiness) && readiness >= requirement;
}

/** Higher valuation requires stronger leverage. An adjustment to preferences needs a smaller margin.
 * Weak leverage on its own keeps the original offer. Walking away also takes material friction.
 */
export function counterResult(terms: { accept: number; walk: number }, valuation: boolean) {
  if (terms.accept >= (valuation ? 55 : 49)) return 'accept';
  if (terms.walk >= (valuation ? 23 : 28) && terms.accept < 40) return 'walk';
  return 'hold';
}

/** Salary, price and other commitments never get random offsets. This describes evidence after a decision. */
export function verdict(won: boolean, evidence: { t: string; s: number }[]) {
  const reasons = evidence.filter(item => won ? item.s > 0 : item.s < 0).slice(0, 2).map(item => item.t);
  const headline = won ? 'It paid off.' : 'It did not pay off.';
  if (!reasons.length) return headline;
  return headline + (won ? ' What helped was that ' : ' What hurt was that ') + reasons.join(' and ') + '.';
}
