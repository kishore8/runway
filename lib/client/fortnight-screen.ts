/*
 * The founder's fortnight on the player's screen: a strip under the city while one is on the calendar or has just
 * ended, and the page it opens. Words and layout only: the rules are lib/engine/fortnight.ts, each business's own
 * words are in its scenario file, and the view is E.fortnightInfo(). Styles: app/fortnight.css.
 *
 * An option shows what it takes (the founder's half-days, who else, the money) and what it is for and against, in
 * words. It never shows a size, a chance or which one to pick (docs/hard-choices.md).
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
/** "Monday morning, week one" */
export const slotName = (s: number) => `${FULL[Math.floor(s / 2) % 5]} ${s % 2 ? 'afternoon' : 'morning'}, week ${s < 10 ? 'one' : 'two'}`;
const halfDays = (n: number) => (n === 1 ? '1 half-day' : `${n} half-days`);
const days = (from: number, to: number) => (from === 1 && to === 10 ? 'both weeks' : from === to ? `day ${from}` : `days ${from} to ${to}`);

export function fortnightStrip(v: any, { esc }: Kit) {
  if (!v) return '';
  const c = v.cur;
  let say = '', hot = false, go = 'Open';
  if (v.follow) [say, hot, go] = [`<b>${esc(v.follow.from)}</b> <span>is waiting for an answer</span>`, true, 'Answer'];
  else if (c?.hold) [say, hot, go] = ['<b>You learnt something on the calls</b> <span>The fortnight is waiting for you</span>', true, 'Read'];
  else if (v.st === 'plan') [say, go] = [`<b>Two weeks to plan</b> <span>${halfDays(c.halfDays - c.used)} of your own time free</span>`, 'Plan'];
  else if (v.st === 'run') say = `<b>${FULL[(c.day - 1) % 5]}, week ${c.day <= 5 ? 'one' : 'two'}</b> <span>${c.open} ${esc(c.cases)} open</span>`;
  else if (v.last && v.fresh) say = '<b>The fortnight is over</b> <span>See what happened</span>';
  else return '';
  return `<button type="button" class="tf-strip fn-strip${hot ? ' hot' : ''}" data-act="fortnightOpen"><span class="tf-say">${say}</span><span class="tf-go">${go}</span></button>`;
}

/** Which option is being placed on the calendar. A trailing "+" means it is being handed to the lead. */
const placing = (picked: string) => ({ id: picked.replace(/\+$/, ''), handing: picked.endsWith('+') });

function option(a: any, c: any, pickedRaw: string, { esc, money }: Kit) {
  const { id: picked, handing } = placing(pickedRaw);
  const takes = [halfDays(a.halfDays), ...a.with, ...(a.cash ? [money(a.cash)] : [])].map(esc).join(' · ');
  const sides = `<span class="fn-for"><b>For</b> ${a.pro.map(esc).join(', ')}</span><span class="fn-against"><b>Against</b> ${a.con.map(esc).join(', ')}</span>`;
  let foot = '';
  // handing it over is its own choice, with its own cost: it is said in words under the option it belongs to
  const handed = a.hand
    ? `<span class="fn-hand"><span class="fn-hand-k">Or ${esc(a.hand.to)} does it without you</span><span class="fn-sides"><span class="fn-for"><b>For</b> your own time</span><span class="fn-against"><b>Against</b> ${a.hand.con.map(esc).join(', ')}</span></span>${
        a.hand.slots.length
          ? picked === a.id && handing
            ? ''
            : `<button type="button" class="btn alt sm" data-act="fnPick" data-v="${esc(a.id)}+">Hand it over</button>`
          : `<span class="fn-no">${esc(a.hand.why)}</span>`
      }</span>`
    : '';
  if (a.item)
    foot = `<span class="fn-on">${a.item.by ? esc(a.item.by) + ' has it. ' : ''}${a.item.st === 'set' ? 'Starts ' + esc(slotName(a.item.s)) : a.item.st === 'on' ? 'Under way' : 'Done'}</span>${
      a.item.st === 'set' ? `<button type="button" class="btn alt sm" data-act="fnDrop" data-v="${esc(a.id)}">Take off</button>` : ''
    }`;
  else if (picked === a.id)
    foot = `<span class="fn-on">${handing ? `Pick when ${esc(a.hand?.to || 'they')} starts` : 'Pick a half-day on the calendar'}</span><button type="button" class="btn alt sm" data-act="fnPick" data-v="">Not now</button>`;
  else if (a.slots.length) foot = `<button type="button" class="btn sm" data-act="fnPick" data-v="${esc(a.id)}">Choose when</button>`;
  else if (a.why)
    foot = `<span class="fn-no">${esc(a.why)}${a.blockedBy.map((b: any) => ` ${esc(b.n)} has them for ${days(b.from, b.to)}.`).join('')}</span>`;
  return `<li class="fn-opt${a.item ? ' on' : ''}${picked === a.id ? ' picking' : ''}"><b>${esc(a.n)}</b><span class="fn-t">${esc(a.t)}</span><span class="fn-takes">${takes}</span><span class="fn-sides">${sides}</span><span class="fn-foot">${foot}</span>${a.item ? '' : handed}</li>`;
}

function calendar(c: any, pickedRaw: string, { esc }: Kit) {
  const { id: picked, handing } = placing(pickedRaw);
  const chosen = c.actions.find((a: any) => a.id === picked);
  const free = new Set<number>((handing ? chosen?.hand?.slots : chosen?.slots) || []);
  const cell = (s: number) => {
    const what = c.calendar[s], past = s < c.at, meet = c.meeting?.slot === s;
    const label = `${slotName(s)}${what ? ': ' + what : ''}${meet ? ': meeting with ' + c.meeting.who : ''}`;
    const body = what ? `<i>${esc(what)}</i>` : meet ? `<i class="meet">${esc(c.meeting.who)}</i>` : '';
    return free.has(s)
      ? `<button type="button" class="fn-cell free" data-act="fnAdd" data-v="${s}" aria-label="Start ${esc(slotName(s))}">${body || '+'}</button>`
      : `<span class="fn-cell${past ? ' past' : ''}${what ? ' mine' : ''}${meet ? ' meet' : ''}" title="${esc(label)}">${body}</span>`;
  };
  const week = (w: number) =>
    `<div class="fn-week"><span class="fn-wk">Week ${w ? 'two' : 'one'}</span>${DAYS.map((d) => `<span class="fn-day">${d}</span>`).join('')}${[0, 1]
      .map((half) => `<span class="fn-half">${half ? 'pm' : 'am'}</span>${DAYS.map((_, d) => cell(w * 10 + d * 2 + half)).join('')}`)
      .join('')}</div>`;
  const teams = c.teams.filter((t: any) => t.booked.length).map((t: any) => `<li><b>${esc(t.n)}</b> ${t.booked.map((b: any) => `${esc(b.n)}, ${days(b.from, b.to)}`).join('; ')}</li>`).join('');
  return `${chosen ? `<p class="fn-placing" role="status">${handing ? `When does ${esc(chosen.hand?.to || 'the lead')} start` : 'When do you start'}: <b>${esc(chosen.n)}</b>?</p>` : ''}<div class="fn-cal" role="group" aria-label="Your two weeks">${week(0)}${week(1)}</div>${teams ? `<ul class="fn-teams">${teams}</ul>` : ''}`;
}

function receipt(last: any, { esc, money }: Kit) {
  const rows = last.numbers
    .map(
      (r: any) =>
        `<tr><th scope="row">${esc(r.n)}</th><td>${r.n === 'Money spent' ? esc(money(r.v)) : r.v}</td><td class="fn-days">${r.days.map((d: any) => `${DAYS[(d.day - 1) % 5]} ${d.day <= 5 ? 1 : 2}: ${r.n === 'Money spent' ? esc(money(d.n)) : d.n}`).join(' · ')}</td></tr>`,
    )
    .join('');
  const people = (last.people || []).map((p: any) => `<li><b>${esc(p.n)}</b> ${esc(p.m)}.</li>`).join('');
  return `<p class="fn-receipt">${esc(last.line)}</p>${people ? `<ul class="fn-people" aria-label="What your people will remember">${people}</ul>` : ''}${last.carry.length ? `<ul class="fn-carry">${last.carry.map((l: string) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}<details class="fn-numbers"><summary>The numbers, day by day</summary><table><tbody>${rows}</tbody></table></details>`;
}

export function fortnightPage(v: any, picked: string, kit: Kit) {
  const { esc } = kit;
  if (!v) return '<h2>Two weeks</h2><p>Nothing on the calendar.</p>';
  const c = v.cur;
  const follow = v.follow
    ? `<section class="fn-found"><small>${esc(v.follow.from)}</small><p>${esc(v.follow.text)}</p><ul class="fn-opts">${v.follow.c
        .map((o: any) => `<li class="fn-opt"><b>${esc(o.n)}</b><span class="fn-sides"><span class="fn-for"><b>For</b> ${o.pro.map(esc).join(', ')}</span><span class="fn-against"><b>Against</b> ${o.con.map(esc).join(', ')}</span></span><span class="fn-foot"><button type="button" class="btn sm" data-act="fnAnswer" data-v="${o.k}">Say this</button></span></li>`)
        .join('')}</ul></section>`
    : '';
  if (!c)
    return `<span class="tf-k">Two weeks</span><h2>${v.last ? 'What happened' : 'Nothing on the calendar'}</h2>${follow}${v.last ? receipt(v.last, kit) : ''}${
      v.trial ? `<p class="muted">${v.trial.n} came on trial. They count if they pay again next month.</p>` : ''
    }`;
  const plan = v.st === 'plan';
  const head = plan ? 'Monday morning' : `${FULL[(c.day - 1) % 5]}, week ${c.day <= 5 ? 'one' : 'two'}`;
  const opening = plan
    ? c.opening.lines.map((l: any) => `<blockquote class="fn-say"><small>${esc(l.from)}</small><p>${esc(l.text)}</p></blockquote>`).join('') + (c.opening.notes.length ? `<p class="fn-notes">${c.opening.notes.map(esc).join(' ')}</p>` : '')
    : '';
  const hold = c.hold
    ? `<section class="fn-found"><small>${esc(c.hold.from)}</small><p>“${esc(c.hold.text)}”</p><button type="button" class="btn" data-act="fnGo">Carry on</button></section>`
    : '';
  // once it is running, what can no longer be done is one short line, not a card each
  const out = plan ? [] : c.actions.filter((a: any) => !a.item && !a.slots.length && !a.hand?.slots.length);
  const leftOut = out.length ? `<p class="fn-no">Not this fortnight: ${out.map((a: any) => esc(a.n)).join('; ')}.</p>` : '';
  const freeHalf = c.halfDays - c.used;
  const dots = Array.from({ length: c.halfDays }, (_, i) => `<i class="${i < c.used ? 'used' : ''}"></i>`).join('');
  return `<span class="tf-k">Two weeks · ${esc(head)}</span><h2>${plan ? 'Where does your time go?' : 'The fortnight is under way'}</h2>${hold}${opening}
 <div class="fn-status"><span><span class="fn-dots" aria-hidden="true">${dots}</span>${halfDays(freeHalf)} of your time free</span><span><b>${c.open}</b> ${esc(c.cases)} open</span>${
   c.meeting && !plan ? `<span>${esc(c.meeting.who)}: ${esc(FULL[Math.floor(c.meeting.slot / 2) % 5])}, week ${c.meeting.slot < 10 ? 'one' : 'two'}${c.meeting.owes ? `. You owe them the ${esc(c.meeting.owes)}` : ''}</span>` : ''
 }</div>
 ${calendar(c, picked, kit)}
 ${c.voided.length ? `<p class="fn-no">${c.voided.map((x: any) => esc(x.n) + (x.why === 'gone' ? ' did not happen: the person it was handed to has left.' : ' did not start: the money was not there.')).join(' ')}</p>` : ''}
 <ul class="fn-opts">${c.actions.filter((a: any) => plan || a.item || a.slots.length || a.hand?.slots.length).map((a: any) => option(a, c, picked, kit)).join('')}</ul>${leftOut}
 <div class="fn-end">${
   plan
     ? `<button type="button" class="btn" data-act="fnBegin">Begin the fortnight</button><span class="muted">Time you leave free stays free. You can add work to days that have not come yet.</span>`
     : `<span class="muted">${c.hold ? 'Waiting for you.' : `About ${c.secondsLeft} seconds left.`}</span>`
 }</div>`;
}
