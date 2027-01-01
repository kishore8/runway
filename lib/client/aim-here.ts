/*
 * What the company is for, at headquarters: the long aim being kept, how far along it is and what is in the way, the
 * ones behind it, and, when there is none, the ones that could be chosen.
 *
 * The rule is lib/engine/ambition.ts and `aimInfo()` in lib/engine/systems/ambition.ts. This says what each asks, costs
 * and changes, and how the company stands against it today; it never says which one suits. Words and layout only.
 * The moves are `{ type: 'ambition', id }` and the same with no id to give it up. Styles: `.aim` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string };
type Show = { k: string; n: string; line: string; standard: string; costs: string; gives: string; short: string };
export type Info = {
  now: (Show & { since: number; stage: number; good: number; next: number | null; last: string }) | null;
  past: { n: string; stage: number; done: boolean; gives: string }[];
  wait: number;
  open: Show[];
  stages: number[];
};
const months = (n: number) => (n === 1 ? '1 month' : n + ' months');

/** One line for outside the building, or '' when there is nothing to choose or to say. */
export function aimLine(x: Info | null | undefined): string {
  if (!x) return '';
  if (x.now) return `${x.now.n} · ${x.now.stage} of 3`;
  return x.open.length ? 'What is the company for?' : '';
}

export function aimHere(x: Info | null | undefined, { esc }: Kit): string {
  if (!x) return '';
  const terms = (a: Show) =>
    `<dl><div><dt>Every month</dt><dd>${esc(a.standard)}</dd></div><div><dt>Costs</dt><dd>${esc(a.costs)}</dd></div><div><dt>Each stage</dt><dd>${esc(a.gives)}, for good</dd></div></dl>`;
  const past = x.past.length
    ? `<p class="muted">Before: ${x.past.map((p) => `${esc(p.n)} (${p.done ? 'all three stages' : p.stage ? `${p.stage} of 3 stages` : 'given up early'})`).join(' · ')}.</p>`
    : '';
  let body = '';
  if (x.now) {
    const a = x.now,
      end = x.stages[x.stages.length - 1],
      bar = `<div class="aim-bar" role="img" aria-label="${a.good} good months of ${end}"><i style="width:${Math.min(100, Math.round((100 * a.good) / end))}%"></i>${x.stages
        .slice(0, -1)
        .map((s) => `<b style="left:${Math.round((100 * s) / end)}%"></b>`)
        .join('')}</div>`;
    const last =
      a.last === 'met' ? 'Last month counted.' : a.last === 'missed' ? 'Last month did not, and it moved back.' : '';
    body = `<h3>${esc(a.n)}</h3><p>${esc(a.line)}</p>${bar}<p><b>${a.good}</b> good months. ${a.next ? `Stage ${a.stage + 1} of 3 comes at ${a.next}.` : ''} ${last}</p><p class="${a.short ? 'aim-short' : 'muted'}">${a.short ? 'Now: ' + esc(a.short) : 'Now: the company is where it said it would be.'}</p><details><summary>What it asks, costs and changes</summary>${terms(a)}<p class="muted">Giving it up keeps the stages reached, and costs the team’s mood 4.</p><button type="button" class="btn alt sm" data-act="ambition" data-v="">Give it up</button></details>`;
  } else if (x.open.length)
    body = `<p>One aim, kept for years. A month that meets it counts; a month that does not moves it back. Stages come at ${x.stages[0]}, ${x.stages[1]} and ${x.stages[2]} good months, each with a decision of its own. Having none is a choice too.</p>${x.open
      .map(
        (a) =>
          `<details><summary><b>${esc(a.n)}</b><span>${esc(a.line)}</span></summary>${terms(a)}<p class="muted">Today: ${a.short ? esc(a.short) : 'the company would meet it.'}</p><button type="button" class="btn alt sm" data-act="ambition" data-v="${esc(a.k)}">Tell everyone</button></details>`,
      )
      .join('')}`;
  else if (x.wait) body = `<p class="muted">Another can be chosen in ${months(x.wait)}.</p>`;
  return `<section class="aim" aria-label="What the company is for"><small>What the company is for</small>${body}${past}</section>`;
}
