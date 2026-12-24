/*
 * How an effect is said on a choice.
 *
 * Arrows told a player which way a number moves and by how many arrows. They did not say whether it matters, so people counted
 * arrows. Morale and hype have a place on a scale, so a choice now shows where you stand and where it would leave you: "tired →
 * steady" is worth a lot, "high, a little better" is not. Everything else is said in words.
 *
 * Pure. preview.ts still writes the arrow form ("morale ↑↑"), which tests and audits read; the screen passes it through here.
 */
export type Level = 'morale' | 'hype';
const BANDS: Record<Level, [number, string][]> = {
  morale: [[20, 'at breaking point'], [40, 'worn out'], [55, 'tired'], [70, 'steady'], [88, 'good'], [101, 'high']],
  hype: [[15, 'unknown'], [35, 'barely known'], [55, 'noticed'], [75, 'talked about'], [101, 'everywhere']],
};
export const LEVEL_NAME: Record<Level, string> = { morale: 'Morale', hype: 'Hype' };
export const band = (k: Level, v: number): string => (BANDS[k].find(([to]) => v < to) || BANDS[k][BANDS[k].length - 1])[1];

export type Meter = { k: Level; from: number; to: number; words: string };
/** Where the company stands and where this would leave it. */
export function meter(k: Level, now: number, change: number): Meter {
  const from = Math.max(0, Math.min(100, now || 0)), to = Math.max(0, Math.min(100, from + change)), a = band(k, from), b = band(k, to);
  const small = Math.abs(to - from) < 5;
  const words = a !== b ? `${a} → ${b}`
    : to > from ? (to === 100 ? 'as good as it gets' : small ? `${a}, a little better` : from >= 55 ? `${a}, and better` : `still ${a}, but better`)
    : small ? `${a}, a little worse` : `${a}, and getting worse`;
  return { k, from, to, words };
}

/** The same move drawn on a scale cut into its named levels: for each level, the share already filled and the share this choice
    moves. A change of level shows as a new block, which a sliver on one long bar never did. */
export function steps(k: Level, now: number, change: number): { up: boolean; segs: { fill: number; move: number }[] } {
  const from = Math.max(0, Math.min(100, now || 0)), to = Math.max(0, Math.min(100, from + change)), lo = Math.min(from, to), hi = Math.max(from, to);
  let a = 0;
  const part = (v: number, w: number) => Math.max(0, Math.min(1, (v - a) / w));
  return { up: to >= from, segs: BANDS[k].map(([end]) => { const e = Math.min(100, end), w = e - a, fill = part(lo, w), move = part(hi, w) - fill; a = e; return { fill, move }; }) };
}

const MOVE = /^(?!you )([A-Za-z][A-Za-z ]*) ([↑]+|[↓]+)$/;
/** "customers ↑↑" as [name, +2]; null when the line is already words. */
export function move(t: string): [string, number] | null {
  const m = MOVE.exec(t);
  return m ? [m[1], m[2][0] === '↑' ? m[2].length : -m[2].length] : null;
}
const COUNT = /^(cash|revenue|marketing budget|running costs|morale|hype|confidence)$/;
/** The same effect in words: what happens. */
export function said(name: string, n: number): string {
  const i = Math.min(3, Math.abs(n)) - 1;
  if (name === 'running costs') return n > 0 ? 'running costs go up' : 'running costs come down';
  if (!COUNT.test(name)) return (n > 0 ? ['a few more ', 'more ', 'many more '] : ['a few ', 'some ', 'a lot of '])[i] + name + (n > 0 ? '' : ' leave');
  return `${name} ${(n > 0 ? ['up a little', 'up', 'up a lot'] : ['down a little', 'down', 'down a lot'])[i]}`;
}
/** Any arrows left inside a longer line ("you avoid morale ↓↓, hype ↓") become words too. */
export const plain = (t: string): string =>
  t.replace(/([A-Za-z][A-Za-z ]*?) ([↑]+|[↓]+)(?=$|[,.) ])/g, (_m, lead: string, a: string) => {
    const known = /(.*?)(morale|hype|cash|revenue|marketing budget|running costs|[a-z]+)$/i.exec(lead)!;
    const n = a[0] === '↑' ? a.length : -a.length, name = known[2], i = Math.min(3, Math.abs(n)) - 1;
    const noun = COUNT.test(name) ? (n > 0 ? ['a small rise in ', 'a rise in ', 'a big rise in '] : ['a dip in ', 'a drop in ', 'a big drop in '])[i] + name
      : (n > 0 ? ['a few more ', 'more ', 'many more '] : ['losing a few ', 'losing some ', 'losing a lot of '])[i] + name;
    return known[1] + noun;
  });
/** How an investor feels after an answer. */
export const warmth = (v: number): string => {
  const a = Math.abs(v) >= 14 ? 2 : Math.abs(v) >= 8 ? 1 : 0;
  return (v > 0 ? ['they warm to you a little', 'they warm to you', 'you win them over'] : ['they cool a little', 'they cool on you', 'you lose them'])[a];
};
