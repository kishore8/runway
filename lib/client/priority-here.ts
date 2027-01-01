/*
 * What a department works for first, inside its building: the academy and marketing in theirs, the finance people at
 * headquarters. The rule is lib/engine/priority.ts and `prioInfo()` in lib/engine/systems/priority.ts. Each way says what it is,
 * what it does and what it costs, as a setting does; none is marked. Words and layout only. The move is
 * `{ type: 'prio', t, id }`, and the same with no id to go back to a bit of everything. Styles: `.aim`.
 */
type Kit = { esc: (s: any) => string };
export type Info = {
  t: string;
  ask: string;
  now: string;
  starts: number;
  held: number;
  ways: { k: string; n: string; line: string; more: string; less: string }[];
};
export function priorityHere(x: Info | null | undefined, { esc }: Kit): string {
  if (!x) return '';
  const on = x.ways.find((w) => w.k === x.now),
    off = x.held > 0 ? ' disabled' : '';
  const ways = x.ways
    .filter((w) => w.k !== x.now)
    .map(
      (w) =>
        `<details><summary><b>${esc(w.n)}</b><span>${esc(w.line)}</span></summary><dl><div><dt>Does</dt><dd>${esc(w.more)}</dd></div><div><dt>Costs</dt><dd>${esc(w.less)}</dd></div></dl><button type="button" class="btn alt sm" data-act="prio" data-v="${esc(x.t)}:${esc(w.k)}"${off}>This comes first</button></details>`,
    )
    .join('');
  const now = on
    ? `<h3>${esc(on.n)}</h3><p>${esc(on.line)}${x.starts ? ' <b>Starts next month.</b>' : ''}</p><p class="muted">${esc(on.more)}. ${esc(on.less)}.</p>`
    : '<p>A bit of everything. It can be told what comes first, and then there is less of something else.</p>';
  const when = x.held
    ? `<p class="muted">It keeps to this for ${x.held} more month${x.held === 1 ? '' : 's'}.</p>`
    : on
      ? `<button type="button" class="btn alt sm" data-act="prio" data-v="${esc(x.t)}:">Back to a bit of everything</button>`
      : '';
  return `<section class="aim" aria-label="${esc(x.ask)}"><small>${esc(x.ask)}</small>${now}${when}${ways}</section>`;
}
