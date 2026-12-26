/*
 * The race to the campus: the end of a garage month, in the same two parts as every decision (decide-fit.ts). On one side what
 * happened and where both founders are on the road; on the other the rival's next move and the three ways to spend the month.
 * Words and layout only: the rules are lib/engine/race.ts, the view is E.raceView(). Styles: app/turf.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string; face: (id: string, size: number, name: string) => string };
export function raceRoad(v: any, co: string, { esc }: Kit) {
  const at = (n: number) => Math.max(1, Math.min(100, n)), who = v.founder || v.rival;
  const say = v.arrived ? `${v.rival} is on its campus already. Keep going.` : v.isNew ? `${who} wants a campus too. Whoever is first takes something from the other.` : Math.round(v.you) === v.them ? `You and ${v.rival} are neck and neck.` : v.you > v.them ? `You are ahead of ${v.rival}.` : `${v.rival} is ahead of you.`;
  const l = v.isNew ? null : v.last, word = !l ? '' : l.won ? 'Your answer worked' : l.users < 0 ? 'Your answer did not work' : 'You rested';
  return `<div class="rc-road" role="img" aria-label="You are ${Math.round(v.you)}% of the way to the campus. ${esc(v.rival)} is ${v.them}% of the way."><span class="rc-lane you"><b>${esc(co)}</b><i><em style="width:${at(v.you)}%"></em></i><strong>${Math.round(v.you)}%</strong></span><span class="rc-lane them"><b>${esc(v.rival)}</b><i><em style="width:${at(v.them)}%"></em></i><strong>${v.arrived ? 'There' : v.them + '%'}</strong></span></div>
  <p class="rc-say">${esc(say)}${l ? ` <span class="${l.won ? 'won' : l.users < 0 ? 'lost' : ''}">${word}${l.users ? `: ${l.users > 0 ? '+' : '−'}${Math.abs(l.users)}% customers` : ''}.</span>` : ''}${v.row >= 2 ? ` <b>${v.row} in a row${v.row % v.roll === v.roll - 1 ? ', one more and you are on a roll' : ''}.</b>` : ''}</p>`;
}
export function racePick(v: any, { esc, money, face }: Kit) {
  const who = v.founder || v.rival;
  return `<div class="rc-move">${v.face ? face(v.face, 40, who) : ''}<div><b>${esc(who)} is planning ${esc(v.now.a)}</b><p>${esc(v.now.t)} After that: ${esc(v.then.toLowerCase())}.</p></div></div>
  <div class="choices" aria-label="How do you spend the month?">${v.hand
    .map((p: any) => {
      const pro = `<span class="pv-up"><b class="pv-side">For</b> ${esc(p.pro.join(', '))}</span>`, con = `<span class="pv-dn"><b class="pv-side">Against</b> ${esc(p.ok ? p.con.join(', ') : 'you cannot pay for it')}</span>`, top = [p.odds, p.cost ? money(p.cost) : p.odds ? '' : 'Free'].filter(Boolean).join(' · ');
      return `<button type="button" class="btn alt rc-play" data-act="next" data-v="play:${p.id}" ${p.ok ? '' : 'disabled'}><span>${esc(p.n)}</span><small class="pv-gist"><span>${esc(top)}</span>${pro}${con}</small><small class="pv"><span class="rc-top">${esc(top)}</span>${pro}${con}</small></button>`;
    })
    .join('')}</div>`;
}
