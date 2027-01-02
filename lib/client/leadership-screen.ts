/*
 * The leadership table, under Company, People: who sits where, what they have said, what last month came to with them,
 * who could take an empty seat, and the quarrels.
 *
 * The rule is lib/engine/leadership.ts; the view is E.tableInfo(). Before somebody sits down the founder reads what they
 * cost and what they say. What they want is not written beside them (docs/hard-choices.md): it is for the founder to
 * hear, and it becomes plain after three months. Words and layout only. Styles: `.ltable` in app/monsoon.css.
 */
import { READY } from '../engine/leadership.ts';

type Kit = { esc: (s: any) => string; money: (n: number) => string; /** this button has been pressed once and waits for the second press */ armed: (k: string) => boolean };
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

function holder(s: any, { esc, money, armed }: Kit, extra: string): string {
  const h = s.holder;
  const facts = [h.out ? `${money(h.pay)} a month` : 'promoted from inside', `trust ${h.trust}`, h.started ? `${months(h.months)} in the seat` : 'starts next month'];
  return `<p class="lt-who"><b>${esc(h.n)}</b> <span>${esc(facts.join(' · '))}</span></p>
  <p class="lt-said">“${esc(h.said)}”</p>
  ${h.want ? `<p>By now it is plain: ${esc(h.n)} ${esc(h.want)}.</p>` : ''}
  ${h.works ? '' : `<p class="lt-off">Has stopped doing the job. Their trust in you is under 40.</p>`}
  ${h.did ? `<p>Last month: ${esc(h.did)}</p>` : ''}${h.note ? `<p class="muted">${esc(h.note)}</p>` : ''}${extra}
  <button type="button" class="btn alt sm" data-act="seatEmpty" data-v="${s.key}">${armed('unseat:' + s.key) ? 'Press again to confirm' : h.out ? `Let ${esc(h.n)} go · ${money(h.pay)}` : `Take ${esc(h.n)} out of the seat`}</button>`;
}
/** Why somebody with the right job cannot take the seat yet. */
export const notReady = (p: any): string => `${p.n}, ${String(p.role).toLowerCase()}, is not ready for it: trust ${p.trust} of ${READY.trust}, ${p.xp} of ${READY.xp} XP.`;
function empty(s: any, { esc, money, armed }: Kit): string {
  const inside = s.inside.map((p: any) => `<div class="lt-cand"><p class="lt-who"><b>${esc(p.n)}</b> <span>${esc(p.role)} · trust ${p.trust}</span></p><p class="lt-said">“${esc(p.said)}”</p>${p.lock ? `<small class="muted">${esc(p.lock)}</small>` : `<button type="button" class="btn alt sm" data-act="seatIn" data-v="${s.key}|${esc(p.pid)}">Promote ${esc(p.n)}</button>`}</div>`).join('');
  const outside = s.outside.map((c: any) => `<div class="lt-cand"><p class="lt-who"><b>${esc(c.n)}</b> <span>last at ${esc(c.past)}</span></p><p class="lt-said">“${esc(c.said)}”</p><button type="button" class="btn alt sm" data-act="seatOut" data-v="${s.key}|${c.i}|${c.q % 100}" ${c.ok ? '' : 'disabled'}>${armed(`seat:${s.key}|${c.i}|${c.q % 100}`) ? 'Press again to confirm' : `Bring in ${esc(c.n)} · ${money(c.fee)}, then ${money(c.pay)} a month`}</button></div>`).join('');
  const soon = (s.soon || []).map((p: any) => `<p class="muted">${esc(notReady(p))}</p>`).join('');
  return `<details class="lt-fill" data-lesson="seat-${s.key}"><summary>Nobody. You cover it yourself. <u>See who could take it</u></summary>${s.was ? '<p class="muted">Investors count your finance head as your CFO, as they did when you hired them.</p>' : ''}${inside}${soon}${outside}</details>`;
}
/** The quarrels: who, how far it has gone, and the two things a founder can do about it once a month. */
function rows(v: any, { esc }: Kit): string {
  if (!v.rows.length) return '';
  const say = (q: any) => (q.odds ? 'At odds. People are taking sides.' : q.v >= 25 ? 'They argue in front of other people now.' : 'They disagree, and it is still about the work.');
  return v.rows
    .map((q: any) => `<div class="lt-row${q.odds ? ' odds' : ''}"><b>${esc(q.an)} (${q.a.toUpperCase()}) and ${esc(q.bn)} (${q.b.toUpperCase()})</b><i role="img" aria-label="Tension ${q.v} of 100"><em style="width:${q.v}%"></em></i><p>${say(q)}</p>${
      v.did ? '<small class="muted">You have stepped in this month.</small>' : `<div class="row"><button type="button" class="btn alt sm" data-act="seatBack" data-v="${q.a}|${q.b}">Back ${esc(q.an)}</button><button type="button" class="btn alt sm" data-act="seatBack" data-v="${q.b}|${q.a}">Back ${esc(q.bn)}</button><button type="button" class="btn alt sm" data-act="seatTalk" data-v="${q.a}|${q.b}">Give them two of your evenings</button></div>`
    }</div>`)
    .join('');
}
export function leadershipTable(v: any, k: Kit, extra: (key: string) => string = () => ''): string {
  if (!v) return '';
  const { esc } = k, open = v.seats.filter((s: any) => s.open), later = v.seats.filter((s: any) => !s.open), sat = open.filter((s: any) => s.holder).length;
  return `<section class="ltable"><h3>Your leadership team</h3><p class="muted">${sat ? `${sat} of ${open.length} open seats filled.` : 'Nobody yet.'} Everyone who sits here believes the company is for something, and judges you by what it does.</p>
  ${rows(v, k)}${v.same ? '<p class="lt-same">Your meetings are short. Everybody agrees with everybody.</p>' : ''}
  ${open.map((s: any) => `<article class="lt-seat"><header><b>${esc(s.title)}</b><span>${esc(s.name)}</span></header>${s.holder ? holder(s, k, extra(s.key)) : empty(s, k)}</article>`).join('')}
  ${later.length ? `<p class="muted">${later.map((s: any) => `${esc(s.title)} opens with level ${s.opens} of your headquarters${s.key === 'cfo' && s.soon?.length ? `. Until then ${esc(s.soon[0].n)} looks after the money as ${esc(String(s.soon[0].role).toLowerCase())}` : ''}`).join('. ')}.</p>` : ''}</section>`;
}
