/*
 * The dark store while its month is running: what day it is, what has been delivered and missed, what is left, what
 * is holding the store back, and the three moves a founder can make. Words and layout only. What anything means is
 * lib/engine/live-store.ts; E.storeInfo() hands over the view and game-ui.ts puts the result in the works building's
 * sheet. Styles: the `.sl-` rules in app/monsoon.css.
 *
 * It says what is happening and what each move changes. It does not say which move to make, and it shows no
 * forecast for a move: reading the store is the founder's part.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string; fmt: (n: number) => string };

const limit = (v: any, { fmt }: Kit) =>
  v.now.bound === 'stock'
    ? 'The shelves are empty. Every order from here is missed.'
    : v.now.bound === 'dispatch'
      ? `Riders are the limit: at this pace they carry about ${fmt(v.now.riders)} a month, and ${fmt(v.now.orders)} orders a month are coming.`
      : 'Every order that comes is being delivered.';

/** `minder`: whoever has been left to mind the shelves this month, and the last thing they did. */
export function storeLive(v: any, kit: Kit, month: number, minder?: { name: string; note: string } | null): string {
  if (!v) return '';
  const { esc, money, fmt } = kit,
    done = v.now.served + v.now.missed,
    pct = (n: number) => (done > 0 ? Math.round((n / done) * 100) : 0),
    out =
      v.now.bound !== 'stock' && v.now.outByDay
        ? ` The shelves will be empty around day ${v.now.outByDay}.`
        : v.now.outDay
          ? ` They emptied on day ${v.now.outDay}.`
          : '';
  const moves = v.moves
    .map(
      (m: any) =>
        `<button type="button" class="btn alt sl-move" data-act="storeMove" data-v="${esc(m.id)}|${month}" ${m.done || m.lock ? 'disabled' : ''}><b>${esc(m.n)}</b><small>${esc(m.d)}</small><span>${esc(m.done ? 'Done this month' : m.lock || (m.fee ? money(m.fee) + (m.morale ? ` · ${m.morale} morale` : '') : 'No cost'))}</span></button>`,
    )
    .join('');
  return `<section class="sl" aria-label="The dark store today"><h4>Day ${v.day} of 30 <span>${esc(v.booked)}</span></h4>
  <div class="sl-nums"><span><b>${fmt(v.now.served)}</b>delivered</span><span class="${v.now.missed ? 'bad' : ''}"><b>${fmt(v.now.missed)}</b>missed</span><span><b>${fmt(v.now.left)}</b>baskets left</span>${v.now.turned ? `<span><b>${fmt(v.now.turned)}</b>not taken</span>` : ''}</div>
  <div class="sl-bar" role="img" aria-label="${pct(v.now.served)}% of orders delivered so far"><i style="width:${pct(v.now.served)}%"></i></div>
  <p class="sl-say">${esc(limit(v, kit))}${esc(out)}</p>
  <p class="muted">If nothing changes the month ends with ${fmt(v.end.served)} delivered, ${fmt(v.end.missed)} missed and ${fmt(v.end.left)} left on the shelves.</p>
  ${minder && minder.name ? `<p class="sl-who"><b>${esc(minder.name)}</b> is minding the shelves this month.${minder.note ? ' ' + esc(minder.note) : ''}</p>` : ''}
  <div class="sl-moves">${moves}</div></section>`;
}
