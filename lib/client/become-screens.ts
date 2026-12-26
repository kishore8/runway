/*
 * What the company becomes: the choice, and the page with its landmarks and its house. Words and layout only: the rules
 * are lib/engine/become.ts, and the view is E.becomeView(). Styles: app/turf.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
const both = (pro: string, con: string, esc: Kit['esc']) => `<span class="up"><em>For</em> ${esc(pro)}</span><span class="dn"><em>Against</em> ${esc(con)}</span>`;

export function becomeChoice(v: any, { esc }: Kit) {
  if (!v || v.path) return '';
  return `<span class="tf-k">For good</span><h2>What will ${esc(v.co)} become?</h2><p>The tower is finished and ${esc(v.city)} knows your name. You can be one of these. You cannot be two.</p><div class="choices tf-stances">${v.paths
    .map((p: any) => `<button type="button" class="btn alt" data-act="becomeGo" data-v="${p.id}"><b>${esc(p.n)}</b><span class="bc-line">${esc(p.line)}</span>${both(p.pro, p.con, esc)}</button>`)
    .join('')}</div><button type="button" class="linkbtn" data-act="becomeGo" data-v="later">Not yet. Ask me from the map</button>`;
}
export function becomePage(v: any, pick: string, { esc, money }: Kit) {
  if (!v) return '';
  if (!v.path) return v.ready ? becomeChoice(v, { esc, money }) : `<h2>What will ${esc(v.co)} become?</h2><p>Win two showdowns in ${esc(v.city)} first. Then people will have an opinion about it, and so will you.</p>`;
  const flow = v.pay || v.keep ? `<p class="muted">Every month: ${v.pay ? `${money(v.pay)} in` : ''}${v.pay && v.keep ? ', ' : ''}${v.keep ? `${money(v.keep)} out` : ''}.</p>` : '';
  const next = v.done
    ? `<p class="bc-end"><b>${esc(v.end)}</b></p>`
    : v.coming
      ? `<p class="tf-next"><b>${esc(v.coming)} is in ${esc(v.city)}.</b> Beat them three times and hold all eight districts, and this is finished.</p>`
      : v.left
        ? `<p class="tf-next"><b>${esc(v.house)}: ${v.left} more month${v.left === 1 ? '' : 's'}</b> until the next floor.</p>`
        : v.houseReady
          ? `<button type="button" class="btn" data-act="becomeWork" data-v="house" ${v.houseOk ? '' : 'disabled'}>Add a floor to ${esc(v.house)} · ${money(v.houseCost)}</button>${v.houseOk ? '' : '<p class="muted">Keep one month of costs in the bank.</p>'}`
          : `<p class="tf-next"><b>${v.needs - v.standing} more landmark${v.needs - v.standing === 1 ? '' : 's'}</b> and ${esc(v.house)} can have its next floor.</p>`;
  return `<span class="tf-k">${esc(v.co)} is becoming</span><h2>${esc(v.n)}</h2><p>${esc(v.line)}</p>
  <div class="bc-house"><span class="bc-floors" role="img" aria-label="${v.lvl} of ${v.top} floors">${[3, 2, 1].map((k) => `<i class="${v.lvl >= k ? 'on' : v.left && v.lvl + 1 === k ? 'now' : ''}"></i>`).join('')}</span><span><b>${esc(v.house)}</b><small>in ${esc(v.at)} · floor ${v.lvl} of ${v.top}</small></span></div>${next}${flow}
  <h3>Landmarks</h3><p class="muted">One of each, in a district you hold. Lose the district and it works for nobody until you win it back.</p>
  <div class="bc-marks">${v.marks
    .map((m: any) => {
      const state = m.lost ? `<span class="dn">${esc(m.at)} is not yours. ${m.up ? 'It helps nobody until you win the district back.' : 'Work has stopped.'}</span>` : m.up ? `<span class="${m.mine ? 'up' : ''}">Open in ${esc(m.at)}${m.mine ? '' : ', but the district is contested, so it is not helping you'}</span>` : m.left ? `<span>Going up in ${esc(m.at)}: ${m.left} more month${m.left === 1 ? '' : 's'}</span>` : '';
      const open = pick === m.id && !m.d && !m.bar;
      return `<section class="bc-mark${m.up ? ' up1' : ''}"><div class="tf-c"><b>${esc(m.n)}</b>${m.d ? '' : `<em>${money(v.cost)}</em>`}</div>${m.d ? state : both(m.pro, m.con, esc)}${
        m.d ? '' : m.bar ? `<small class="muted">${esc(m.bar)}</small>` : open ? `<div class="bc-where"><span>Where? ${esc('Your rival will come for it next.')}</span>${v.free.map((d: any) => `<button type="button" class="btn sm" data-act="becomeWork" data-v="${m.id}|${d.i}">${esc(d.n)}</button>`).join('')}</div>` : `<button type="button" class="btn alt sm" data-act="becomePick" data-v="${m.id}">Choose a district</button>`
      }</section>`;
    })
    .join('')}</div>`;
}
/** One line on the map of the city, that leads here. */
export function becomeLine(v: any, { esc }: Kit) {
  if (!v || (!v.path && !v.ready)) return '';
  const say = !v.path ? 'Decide what you become' : v.done ? v.end : `${v.house}, floor ${v.lvl} of ${v.top} · ${v.standing} of 4 landmarks`;
  return `<button type="button" class="tf-strip bc-strip" data-act="become"><span class="tf-say"><b>${esc(v.path ? v.n : v.co)}</b> <span>${esc(say)}</span></span><span class="tf-go">${v.path ? 'Build' : 'Choose'}</span></button>`;
}
