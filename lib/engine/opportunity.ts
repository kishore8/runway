/*
 * Every option gets a reason to pick it and a reason not to.
 *
 * Most options name their own effects. Some have only one side: "leave it for now" helps nothing by itself, and an
 * option that only helps hides what you gave up for it. The missing side is real all the same: it is what the other
 * options on the same card cost, or bring. So it is read from them, never made up.
 *
 * Pure: the caller passes what each option's own card says.
 */
export type Seen = { spend: number; ups: string[]; downs: string[]; bet: boolean; later: boolean };
export type Sides = { pro: string; con: string };

const ARROWS = /\s*[↑↓]+$/;
const name = (t: string) => t.replace(ARROWS, '');
const size = (t: string) => (t.match(/[↑↓]/g) || []).length;
const isMove = (t: string) => ARROWS.test(t);
/* the strongest line for each thing that moves, among the other options */
function strongest(lists: string[][]): string[] {
  const by = new Map<string, string>();
  for (const t of lists.flat()) if (isMove(t) && size(t) > size(by.get(name(t)) || '')) by.set(name(t), t);
  return [...by.values()].sort((a, b) => size(b) - size(a));
}
const and = (a: string[]) => a.slice(0, 2).join(', ');

/** The side this option's own card leaves out, from the other options on the card. '' when the card already says it. */
export function missingSides(me: Seen, others: Seen[], money: (n: number) => string): Sides {
  let pro = '',
    con = '';
  if (!me.ups.length) {
    const mine = new Set(me.downs.map(name)),
      dearest = Math.max(0, ...others.map((o) => o.spend)),
      kept = dearest - me.spend,
      avoided = strongest(others.map((o) => o.downs)).filter((t) => !mine.has(name(t)));
    const out: string[] = [];
    if (kept > 0 && kept >= dearest * 0.1) out.push(`you keep ${money(kept)} the dearest option costs`);
    if (avoided.length) out.push(`you avoid ${and(avoided)}`);
    if (!out.length && !me.bet && others.some((o) => o.bet)) out.push('a sure thing, not a gamble');
    if (!out.length && others.some((o) => o.downs.some((t) => /^you give up /.test(t))) && !me.downs.some((t) => /^you give up /.test(t)))
      out.push('you keep your whole stake');
    if (!out.length && !me.later && others.some((o) => o.later)) out.push('nothing comes back later');
    if (!out.length && me.spend <= 0) out.push('it costs no money today');
    if (!out.length) out.push(me.bet ? 'you may get away with it' : me.later ? 'less to do today' : 'it is settled today');
    pro = out.slice(0, 2).join(', ');
  }
  if (!me.downs.length && me.spend <= 0 && !me.later) {
    const mine = new Set(me.ups.map(name)),
      missed = strongest(others.map((o) => o.ups)).filter((t) => !mine.has(name(t))),
      cash = others.flatMap((o) => o.ups).find((t) => / comes in$/.test(t));
    if (missed.length) con = `you pass up ${and(missed)}`;
    else if (cash) con = `you pass up ${cash.replace(/ comes in$/, '')}`;
    else con = others.some((o) => o.ups.length) ? 'you pass up what the other options fix' : 'nothing about the problem changes';
  }
  return { pro, con };
}
