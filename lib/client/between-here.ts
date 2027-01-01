/*
 * Between the founder and their main rival, on the rival's page: the agreement running now, what could be asked for,
 * and what each side did with the earlier ones.
 *
 * The rule is lib/engine/rivalry.ts and `betweenInfo()` in lib/engine/systems/rivalry.ts. This says what each agreement
 * binds the founder to, costs and gives, in the same words for all three; it never says which the rival will accept,
 * because nobody has asked them yet. Words and layout only. The moves are `{ type: 'pact', id }`, and the same with no
 * id to end one. Styles: `.aim` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string };
type Show = { k: string; n: string; line: string; binds: string; costs: string; gives: string };
export type Info = {
  rival: string;
  boss: string;
  kept: number;
  broke: number;
  theirs: number;
  log: { ago: number; t: string }[];
  now: (Show & { left: number; quiet: boolean }) | null;
  no: { n: string; why: string } | null;
  wait: number;
  open: Show[];
};
const months = (n: number) => (n === 1 ? '1 month' : n + ' months');
const ago = (n: number) => (n <= 0 ? 'this month' : months(n) + ' ago');

export function betweenHere(x: Info | null | undefined, { esc }: Kit): string {
  if (!x) return '';
  const terms = (a: Show) =>
    `<dl><div><dt>Binds you to</dt><dd>${esc(a.binds)}</dd></div><div><dt>Costs</dt><dd>${esc(a.costs)}</dd></div><div><dt>While it lasts</dt><dd>${esc(a.gives)}</dd></div></dl>`;
  const parts = [
    x.kept ? `${x.kept} kept to the end` : '',
    x.broke ? `${x.broke} ended early by you` : '',
    x.theirs ? `${x.theirs} ended early by them` : '',
  ].filter(Boolean);
  const before = parts.length ? `<p class="muted">Agreements so far: ${parts.join(', ')}.</p>` : '';
  const said = x.log.length
    ? `<details><summary>What has happened between you</summary><ul>${x.log.map((l) => `<li>${esc(l.t)} <span class="muted">(${ago(l.ago)})</span></li>`).join('')}</ul></details>`
    : '';
  let body = '';
  if (x.now)
    body = `<h3>${esc(x.now.n)}</h3><p>${esc(x.now.line)} <b>${months(x.now.left)}</b> to go.</p>${x.now.quiet ? `<p class="aim-short">Now: ${esc(x.rival)} has stopped returning calls about it.</p>` : ''}<details><summary>What it binds you to, costs and gives</summary>${terms(x.now)}<p class="muted">Ending it early costs 3 hype, and ${esc(x.rival)} will remember.</p><button type="button" class="btn alt sm" data-act="pact" data-v="">End it early</button></details>`;
  else if (x.wait)
    body = `<p>${esc(x.rival)} said no to “${esc(x.no?.n)}”. ${esc(x.no?.why)}</p><p class="muted">They can be asked again in ${months(x.wait)}.</p>`;
  else
    body = `<p>${esc(x.boss)} can be asked for one agreement at a time. Each runs for a year. They may say no, and either side can walk away early.</p>${x.open
      .map(
        (a) =>
          `<details><summary><b>${esc(a.n)}</b><span>${esc(a.line)}</span></summary>${terms(a)}<button type="button" class="btn alt sm" data-act="pact" data-v="${esc(a.k)}">Ask them</button></details>`,
      )
      .join('')}`;
  return `<section class="aim" aria-label="Between you and ${esc(x.rival)}"><small>Between you and ${esc(x.rival)}</small>${body}${before}${said}</section>`;
}
