/*
 * What the founder has found out about their rival, on the market map and the rival's page: what is known and how it
 * stands today, and, for the rest, what would have to happen first. `fileInfo()` in lib/engine/systems/rival-file.ts;
 * what is not known is not sent. Words and layout only. Styles: `.aim` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string };
export type Info = {
  rival: string;
  known: { n: string; t: string; ago: number }[];
  left: { n: string; how: string }[];
};
export function rivalFileHere(x: Info | null | undefined, { esc }: Kit): string {
  if (!x) return '';
  const all = x.known.length + x.left.length,
    known = x.known.map((f) => `<h3>${esc(f.n)}</h3><p>${esc(f.t)}</p>`).join(''),
    left = x.left.length
      ? `<details><summary>${x.known.length ? 'What you still do not know' : 'What there is to find out'}</summary><ul>${x.left.map((f) => `<li><b>${esc(f.n)}</b>. ${esc(f.how)}</li>`).join('')}</ul></details>`
      : '';
  return `<section class="aim" aria-label="What you know about ${esc(x.rival)}"><small>What you know about ${esc(x.rival)} · ${x.known.length} of ${all}</small>${known || '<p>Nothing yet that they have not told everybody.</p>'}${left}</section>`;
}
