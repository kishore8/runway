/*
 * In charge here: who runs the company's works, shown inside that building, with a way to put a named person in
 * charge or take them off.
 *
 * The rule is lib/engine/in-charge.ts and `chargeInfo()` in lib/engine/systems/operations.ts: each kind of person
 * gives one thing and costs another, what they give follows their trust in the founder, and they are better at it
 * after six months. This says all of that for each person before the founder chooses, in the same words for the one
 * in charge and for the ones who could be. It says what each person changes and never which company they suit.
 *
 * Words and layout only. The move is `{ type: 'inCharge', id }` (no id takes them off). Styles: `.incharge` in
 * app/monsoon.css.
 */
export type Row = {
  pid: string;
  name: string;
  tr: string;
  trust: number;
  /** what this kind of person is like in the job, what they give and what they cost; absent for someone who cannot hold it */
  n?: string;
  give?: string;
  take?: string;
  /** how much of what they can give they give now: 0, 0.5, 1, or a quarter more once seasoned */
  heart?: number;
  /** why they cannot be put in charge, or '' */
  lock?: string;
};
export type Info = {
  /** the month someone put in charge now would start */
  from: number;
  /** months in the job after which they are better at it */
  seasoned: number;
  holder: (Row & { from: number; months: number; started: boolean }) | null;
  people: Row[];
};
type Kit = { esc: (s: any) => string };

/** How much of what they can give a person gives, in words. `heart` is 0, 0.5 or 1, or a quarter more once seasoned. */
export function heartWords(heart: number): string {
  if (heart <= 0) return 'gives none of it while they are losing faith in you';
  const base = heart < 1 ? 'gives half of it while they are unsure of you' : 'gives it in full';
  return heart === 0.5 || heart === 1 ? base : base + ', and a quarter more for their time in the job';
}

const months = (n: number) => (n === 1 ? '1 month' : n + ' months');

export function chargeHere(info: Info | null | undefined, month: number, kit: Kit): string {
  if (!info) return '';
  const { esc } = kit,
    h = info.holder,
    deal = (p: Row) =>
      `<p><i>Gives:</i> ${esc(p.give)} <span class="incharge-how">(${esc(heartWords(p.heart ?? 0))})</span></p><p><i>Costs:</i> ${esc(p.take)}</p>`,
    able = info.people.filter((p) => !p.lock && p.give),
    not = info.people.filter((p) => p.lock || !p.give);
  const when = info.from > month ? 'from next month, since this month’s plan is already booked' : 'from this month';
  const holder = h
    ? `<div class="incharge-on"><b>${esc(h.name)}</b><span>${esc(h.n)}</span>${deal(h)}<p class="muted">${
        !h.started
          ? 'Starts next month: this month’s plan was already booked.'
          : h.months >= info.seasoned
            ? `${months(h.months)} in the job.`
            : h.months === 0
              ? `New in the job. Better at it after ${months(info.seasoned)}.`
              : `${months(h.months)} in the job. Better at it after ${info.seasoned}.`
      }</p><button type="button" class="btn alt sm" data-act="inCharge" data-v="">Take ${esc(h.name)} off this</button></div>`
    : `<p>Nobody. Each month’s result is the plan’s alone.</p>`;
  const list = able.length
    ? `<ul>${able
        .map(
          (p) =>
            `<li><b>${esc(p.name)}</b><span>${esc(p.n)}</span>${deal(p)}<button type="button" class="btn alt sm" data-act="inCharge" data-v="${esc(p.pid)}">Put ${esc(p.name)} in charge</button></li>`,
        )
        .join('')}</ul>`
    : '';
  const others = not.length
    ? `<p class="muted">${not.map((p) => `${esc(p.name)}: ${esc((p.lock || 'cannot hold this').toLowerCase())}`).join(' · ')}</p>`
    : '';
  const intro = `<p class="muted">Whoever is in charge stays until you take them off, ${when}. The kind of person they are shows in every month’s result.</p>`;
  const choose = !able.length
    ? others
    : h
      ? `<details><summary>Put someone else in charge</summary>${intro}${list}${others}</details>`
      : `${intro}${list}${others}`;
  return `<section class="incharge" aria-label="In charge here"><small>In charge here</small>${holder}${choose}</section>`;
}
