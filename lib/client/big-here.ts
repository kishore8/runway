/*
 * The big thing, at headquarters: what the year was given to, how far it is against its time, what it rests on today,
 * and what came of the ones before. The rule is lib/engine/big-thing.ts and `bigInfo()` in lib/engine/systems/big-thing.ts.
 * Words and layout only. The one move here is `{ type: 'bigStop' }`. Styles: `.aim` and `.big-` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
export type Info = {
  now: { n: string; who: string; gone: number; months: number; done: number; pay: number; standing: string; rests: { n: string; v: number }[] } | null;
  past: { n: string; how: 'landed' | 'half' | 'failed' | 'stopped' }[];
};
const HOW = { landed: 'done', half: 'done in part', failed: 'did not work', stopped: 'stopped' };
export const bigLine = (x: Info | null | undefined) => (x?.now ? `${x.now.n} · month ${x.now.gone} of ${x.now.months}` : '');
export function bigHere(x: Info | null | undefined, { esc, money }: Kit): string {
  if (!x) return '';
  const a = x.now, pc = (n: number, of: number) => Math.max(0, Math.min(100, Math.round((100 * n) / of)));
  const now = a
    ? `<h3>${esc(a.n)}</h3>${a.who ? `<p>${esc(a.who)} runs it.</p>` : '<p class="aim-short">Whoever ran it has left.</p>'}
<div class="big-bar"><span>Time</span><div class="aim-bar" role="img" aria-label="${a.gone} of ${a.months} months gone"><i style="width:${pc(a.gone, a.months)}%"></i></div></div>
<div class="big-bar"><span>Work</span><div class="aim-bar" role="img" aria-label="${pc(a.done, a.months)}% of the work done"><i style="width:${pc(a.done, a.months)}%"></i></div></div>
<p>${esc(a.standing)} It costs ${money(a.pay)} a month.</p>
<dl>${a.rests.map((r) => `<div><dt>It rests on ${esc(r.n)}</dt><dd>${r.v} of 100</dd></div>`).join('')}</dl>
<details><summary>End it early</summary><p class="muted">What has been spent stays spent, and the team’s mood falls by 3.</p><button type="button" class="btn alt sm" data-act="bigStop">Stop it</button></details>`
    : '<p class="muted">Nothing just now.</p>';
  const past = x.past.length ? `<p class="muted">Before: ${x.past.map((p) => `${esc(p.n)} (${HOW[p.how]})`).join(' · ')}.</p>` : '';
  return `<section class="aim" aria-label="What the year was given to"><small>What the year was given to</small>${now}${past}</section>`;
}
