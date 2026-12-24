/*
 * The same problem, again.
 *
 * A message that returns is not a new decision. When it comes back, it says what you did last time and offers two
 * better answers: turn your usual answer into a rule, so the company handles it without you, or pay to fix the
 * cause, so it stays away for a long time. A rule runs even when it is wrong, and it stops to ask when the bill is large.
 *
 * Pure rules: core.ts keeps the counts, runs the rules and applies the fixes.
 */
export type Family = 'city' | 'unhappy' | 'more' | 'capacity' | 'stretched' | 'refer' | 'desks' | 'wants' | 'supply' | 'cost' | 'poach' | 'fan';
type Def = { re: RegExp; n: string; fix: string; share: number; t: string; quiet: number; heal?: 'customers' | 'ops' | 'morale'; nap?: number };
/** share: what fixing the cause costs, as a part of a month's costs. quiet: how many months it stays away. nap: a good story told once every so many months, with no rule to make. */
export const FAMILIES: Record<Family, Def> = {
  city: { re: / is short of people$/, n: 'Cities short of people', fix: 'Give every city lead their own hiring budget', share: 0.35, t: 'City leads hire without asking. You find out who they hired at the party.', quiet: 24, heal: 'morale' },
  unhappy: { re: / is unhappy$/, n: 'Unhappy key customers', fix: 'Put one senior person in charge of key customers', share: 0.3, t: 'Someone now visits before the complaint, not after it.', quiet: 15, heal: 'customers' },
  more: { re: / wants to do more with you$/, n: 'Customers who want more', fix: 'Build a proper plan for growing each key customer', share: 0.2, t: 'Every key customer has a plan and a name next to it.', quiet: 15, heal: 'customers' },
  capacity: { re: /% of capacity$/, n: 'Running out of capacity', fix: 'Plan capacity half a year ahead', share: 0.3, t: 'The team now sees the wall six months before you hit it.', quiet: 15, heal: 'ops' },
  stretched: { re: / are stretched thin$/, n: 'Stretched operations staff', fix: 'Redesign the shift, with the people who work it', share: 0.25, t: 'They cut two steps that only existed because someone once asked for them.', quiet: 15, heal: 'ops' },
  refer: { re: / knows someone great$/, n: 'Referred candidates', fix: 'Start a referral programme with clear rules', share: 0.12, t: 'Candidates now go through the same door, whoever sent them.', quiet: 18, heal: 'morale' },
  desks: { re: / has \d+ empty desks?$/, n: 'Empty desks', fix: 'Agree a hiring plan for the year', share: 0.12, t: 'Everyone can see which seats matter and which can stay empty.', quiet: 12 },
  wants: { re: / is asking for /, n: 'Feature requests', fix: 'Publish a roadmap customers can vote on', share: 0.15, t: 'Customers now argue with each other instead of with you.', quiet: 15, heal: 'customers' },
  supply: { re: /^A supplier let you down$/, n: 'Supplier trouble', fix: 'Sign a second supplier before you need one', share: 0.3, t: 'The next late truck is someone else’s problem.', quiet: 18, heal: 'ops' },
  cost: { re: / is costing too much$/, n: 'Rising unit costs', fix: 'Give one person the job of watching unit costs', share: 0.2, t: 'Waste now has someone who takes it personally.', quiet: 15, heal: 'ops' },
  poach: { re: / is poaching /, n: 'Rivals calling your people', fix: 'Pay your key people at the top of the market', share: 0.4, t: 'The next recruiter who calls hears a very short answer.', quiet: 20, heal: 'morale' },
  fan: { re: /^A customer you won (with .+ )?is back/, n: 'Returning customers', fix: 'Keep in touch with every early customer', share: 0.1, t: 'A letter goes out twice a year.', quiet: 24, nap: 24 },
};
export function familyOf(title: any): Family | null {
  const t = String(title || '');
  return (Object.keys(FAMILIES) as Family[]).find((f) => FAMILIES[f].re.test(t)) || null;
}
export type Seen = { n: number; first: number; mi: number; i?: number; l?: string };
const nth = (v: number) => (v % 10 === 1 && v % 100 !== 11 ? `${v}st` : v % 10 === 2 && v % 100 !== 12 ? `${v}nd` : v % 10 === 3 && v % 100 !== 13 ? `${v}rd` : `${v}th`);

/** The message as the founder should see it, given what happened before. `cost` is what fixing the cause costs in cash. */
export function dress(m: any, f: Family, seen: Seen, cost: number, money: (n: number) => string) {
  const again = seen.n + 1, D = FAMILIES[f], last = seen.l && seen.i != null && m.c[seen.i] ? seen.l : '';
  const o = { ...m, text: `${m.text || ''} This is the ${nth(again)} time something like this has come up${last ? `. Last time you chose “${last}”` : ''}.` };
  if (again < 2) return o;
  const extra: any[] = [];
  if (last) {
    const src = m.c[seen.i!];
    extra.push({ ...src, l: `Make it a rule: “${src.l}”`, rule: { f, i: seen.i }, pro: [...(src.pro || []), 'you are not asked again'], con: [...(src.con || []), 'the rule runs even when it is wrong'], t: `${src.t || 'Done.'} From now on the company does this without asking you.` });
  }
  extra.push({ l: `${D.fix} (${money(cost)})`, fx: { cash: -cost }, cure: f, pro: [`this stays away for over a year`], t: D.t });
  /* the last answer is what happens when nobody decides, so the new ones go before it */
  return { ...o, c: [...m.c.slice(0, -1), ...extra, m.c[m.c.length - 1]] };
}
