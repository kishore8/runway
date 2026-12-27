/*
 * What an option says before it is chosen.
 *
 * The cards used to give the answer away: a chance in words, a meter for every gain, and a line naming what matters most.
 * Reading the card was enough, so nobody had to read the company. Now an option says what it costs in money, which things it
 * is good for and which it is hard on, and nothing about how much or how likely. A gamble says what it rests on, so the
 * founder can go and look. How much, how likely and why come with the result.
 *
 * Both sides are always there, and terms of a deal (money coming in, a stake given up) stay exact.
 *
 * Pure: words in, words out. lib/engine/preview.ts still works out every effect with its size, for the engine and the tests.
 */
const MOVE = /^(?!you )([A-Za-z][A-Za-z ]*) ([↑]+|[↓]+)$/;
/** "customers ↑↑", the way preview.ts writes an effect, as [name, +2]; null when the line is already words. */
export function move(t: string): [string, number] | null {
  const m = MOVE.exec(t);
  return m ? [m[1], m[2][0] === '↑' ? m[2].length : -m[2].length] : null;
}

/** What a gamble rests on, by its subject (the same subjects as ODDS in lib/engine2/brain/weights.v1.ts). */
export const RESTS: Record<string, string> = {
  people: 'how the team feels and how you treat them',
  money: 'your cash, and whether sales are growing',
  product: 'how good your product is, and how often you ship',
  market: 'how well people know you, your product and your support',
  legal: 'your filings, and whether you keep your word',
  general: 'your team and your cash',
};
export const gamble = (domain?: string): string => (domain && RESTS[domain] ? `A gamble. It rests on ${RESTS[domain]}` : 'A gamble');

const and = (l: string[]) => (l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const uniq = (l: string[]) => [...new Set(l.filter(Boolean))];
const ARROWS = / ?([↑]+|[↓]+)/g;
/** A line that is already words, without the words that give its size away. */
export function bare(t: string): string {
  /* "it keeps ₹50k in the bank, you avoid morale ↓, hype ↓" */
  const avoid = /^(.*, )?you (avoid|pass up) ([^,]*[↑↓].*)$/.exec(t);
  if (avoid) {
    const names = and(avoid[3].split(', ').map((x) => x.replace(ARROWS, '')));
    return (avoid[1] || '') + (avoid[2] === 'avoid' ? `it spares your ${names}` : `nothing for ${names}`);
  }
  return t
    .replace(/([A-Za-z][A-Za-z ]*?) ([↑]+|[↓]+)/g, (_m, n: string, a: string) => `${n === 'running costs' ? (a[0] === '↑' ? 'higher' : 'lower') : a[0] === '↑' ? 'more' : 'less'} ${n}`)
    .replace(/ (?:a little|much|a lot) (more|less)\b/g, ' $1')
    .replace(/ (improve|improves) (?:a lot|a little)\b/g, ' $1');
}
/** One side of a sure thing: names first ("morale, customers"), then whatever is already words. */
export function side(list: string[]): string {
  const names: string[] = [], rest: string[] = [];
  for (const t of list) {
    const m = move(t);
    if (m) names.push(m[0]);
    else rest.push(bare(t));
  }
  return uniq([...names, ...rest]).join(', ');
}
/** One outcome of a gamble. It can hold both good and bad, so it says which is which: even a win can cost something. */
export function outcome(list: string[], won = false): string {
  const up: string[] = [], dn: string[] = [], rest: string[] = [];
  for (const t of list) {
    const m = move(t);
    if (!m) rest.push(bare(t));
    else {
      /* costs going up are bad, and coming down are good */
      const good = m[0] === 'running costs' ? m[1] < 0 : m[1] > 0;
      (good ? up : dn).push(m[0]);
    }
  }
  const lost = uniq(dn);
  /* a win that only costs less than losing would */
  if (won && !up.length && !rest.length && lost.length) return `only ${and(lost)} ${lost.length > 1 || /s$/.test(lost[0]) ? 'suffer' : 'suffers'}`;
  return [up.length ? `good for ${and(uniq(up))}` : '', dn.length ? `${won ? 'still ' : ''}hard on ${and(lost)}` : '', ...uniq(rest)].filter(Boolean).join(', ');
}
const NAME: Record<string, string> = { morale: 'morale', hype: 'hype', trust: 'trust', bond: 'the friendship' };
/** Both sides of a raw effect ({ users: 8, morale: -3 }) by name. Money is left out: it is always shown exactly. */
export function names(fx: any, users: string): { up: string; dn: string } {
  const up: string[] = [], dn: string[] = [];
  for (const [k, n] of [['users', users], ['usersPct', users], ...Object.entries(NAME)] as [string, string][]) if (fx?.[k]) (fx[k] > 0 ? up : dn).push(n);
  return { up: uniq(up).join(', '), dn: uniq(dn).join(', ') };
}
