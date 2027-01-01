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
/** What the panel calls the job, and the move its buttons send. The works' own words unless told otherwise. */
export type Job = {
  title: string;
  nobody: string;
  /** when someone put in now would start, and what shows that they are there */
  when: string;
  shows: string;
  waits: string;
  act: string;
  /** put before the person in what a button sends: which office it is */
  key: string;
  put: (name: string) => string;
};
const WORKS = (info: Info, month: number): Job => ({
  title: 'In charge here',
  nobody: 'Nobody. Each month’s result is the plan’s alone.',
  when: info.from > month ? 'from next month, since this month’s plan is already booked' : 'from this month',
  shows: 'The kind of person they are shows in every month’s result.',
  waits: 'Starts next month: this month’s plan was already booked.',
  act: 'inCharge',
  key: '',
  put: (name) => `Put ${name} in charge`,
});
/* The head of the sales office or of marketing (lib/engine/office-heads.ts). Their job covers every building of that
   kind, so the panel says so in each of them. */
export const headJob = (office: 'sales' | 'mkt', place: string): Job => ({
  title: `Head of ${place}`,
  nobody: 'Nobody. The building makes what its people make.',
  when: 'and starts on the first of next month',
  shows: `They run every ${place} the company has. Taken off before a month ends, they leave that month’s cost behind.`,
  waits: 'Starts on the first of next month.',
  act: 'officeHead',
  key: office + '|',
  put: (name) => `Put ${name} at the head`,
});

/** How much of what they can give a person gives, in words. `heart` is 0, 0.5 or 1, or a quarter more once seasoned. */
export function heartWords(heart: number): string {
  if (heart <= 0) return 'gives none of it while they are losing faith in you';
  const base = heart < 1 ? 'gives half of it while they are unsure of you' : 'gives it in full';
  return heart === 0.5 || heart === 1 ? base : base + ', and a quarter more for their time in the job';
}

const months = (n: number) => (n === 1 ? '1 month' : n + ' months');

export function chargeHere(info: Info | null | undefined, month: number, kit: Kit, as?: Job): string {
  if (!info) return '';
  const job = as || WORKS(info, month);
  const { esc } = kit,
    h = info.holder,
    deal = (p: Row) =>
      `<p><i>Gives:</i> ${esc(p.give)} <span class="incharge-how">(${esc(heartWords(p.heart ?? 0))})</span></p><p><i>Costs:</i> ${esc(p.take)}</p>`,
    able = info.people.filter((p) => !p.lock && p.give),
    not = info.people.filter((p) => p.lock || !p.give);
  const holder = h
    ? `<div class="incharge-on"><b>${esc(h.name)}</b><span>${esc(h.n)}</span>${deal(h)}<p class="muted">${
        !h.started
          ? esc(job.waits)
          : h.months >= info.seasoned
            ? `${months(h.months)} in the job.`
            : h.months === 0
              ? `New in the job. Better at it after ${months(info.seasoned)}.`
              : `${months(h.months)} in the job. Better at it after ${info.seasoned}.`
      }</p><button type="button" class="btn alt sm" data-act="${job.act}" data-v="${job.key}">Take ${esc(h.name)} off this</button></div>`
    : `<p>${esc(job.nobody)}</p>`;
  const list = able.length
    ? `<ul>${able
        .map(
          (p) =>
            `<li><b>${esc(p.name)}</b><span>${esc(p.n)}</span>${deal(p)}<button type="button" class="btn alt sm" data-act="${job.act}" data-v="${job.key}${esc(p.pid)}">${esc(job.put(p.name))}</button></li>`,
        )
        .join('')}</ul>`
    : '';
  const others = not.length
    ? `<p class="muted">${not.map((p) => `${esc(p.name)}: ${esc((p.lock || 'cannot hold this').toLowerCase())}`).join(' · ')}</p>`
    : '';
  const intro = `<p class="muted">Whoever is in charge stays until you take them off, ${job.when}. ${esc(job.shows)}</p>`;
  const choose = !able.length
    ? others
    : h
      ? `<details><summary>Put someone else in charge</summary>${intro}${list}${others}</details>`
      : `${intro}${list}${others}`;
  return `<section class="incharge" aria-label="${esc(job.title)}"><small>${esc(job.title)}</small>${holder}${choose}</section>`;
}
