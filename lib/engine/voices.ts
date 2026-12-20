/*
 * Named voices.
 *
 * The garage introduces three people: the first buyer, the co-founder and the first hire. Later the game spoke
 * through "your sales team", "your team" and "your accountant". When one of those three is still around, the
 * message comes from them, by name, and says who they are to the founder. When they are not, it falls back to
 * the role, so nobody speaks who has left.
 *
 * Pure: the engine says who is still there.
 */
export type Cast = {
  /** the co-founder, if there is one and they are still in the company */
  cofounder?: string | null;
  /** the first person hired, if still in the company */
  firstHire?: string | null;
  /** the first customer who paid */
  buyer?: string | null;
  /** the lead investor, once there is one */
  investor?: string | null;
  /** the finance adviser */
  adviser?: string | null;
};
export type Line = { from: string; text: string };
const first = (n: string) => String(n).trim().split(/\s+/)[0];

/** Who tells the founder when the cash will end: the co-founder, else the finance adviser, else the accountant. */
export function accountant(c: Cast): { from: string; opens: string } {
  if (c.cofounder) return { from: c.cofounder, opens: `${first(c.cofounder)} ran the last six months forward.` };
  if (c.adviser) return { from: c.adviser, opens: `${first(c.adviser)} ran the last six months forward.` };
  return { from: 'Your accountant', opens: 'Your accountant ran the last six months forward.' };
}

/** Who brings the news when caution has cost something: the first customer, the first hire, the lead investor. */
export function caution(id: string, c: Cast, base: Line): Line {
  if (id === 'rival' && c.buyer) return { from: `${c.buyer}, your first customer`, text: `${first(c.buyer)} forwarded you the offer they were sent. ${base.text}` };
  if (id === 'talent' && c.firstHire) return { from: c.firstHire, text: `${first(c.firstHire)}, your first hire, told you before the rest of the office heard. ${base.text}` };
  if (id === 'board' && c.investor) return { from: c.investor, text: base.text };
  return base;
}
