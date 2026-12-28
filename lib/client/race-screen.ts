/*
 * The race to the campus: the end of a garage month, in the same two parts as every decision (decide-fit.ts). On one side what
 * happened and where both founders are on the road; on the other the rival's next move and the three ways to spend the month.
 * Words and layout only: the rules are lib/engine/race.ts, the view is E.raceView(). Styles: app/turf.css.
 */
import { FOCUS } from '../engine/turf.ts';
type Kit = { esc: (s: any) => string; money: (n: number) => string; face: (id: string, size: number, name: string) => string };
/** `short` leaves out the two bars where the page already shows the streets. */
export function raceRoad(v: any, co: string, { esc }: Kit, short = false) {
  const at = (n: number) => Math.max(1, Math.min(100, n)), who = v.founder || v.rival;
  const say = v.arrived ? `${v.rival} is on its campus already. Keep going.` : v.isNew ? `${who} wants a campus too. Whoever is first takes something from the other.` : Math.round(v.you) === v.them ? `You and ${v.rival} are neck and neck.` : v.you > v.them ? `You are ahead of ${v.rival}.` : `${v.rival} is ahead of you.`;
  const l = v.isNew ? null : v.last, word = !l ? '' : l.won ? 'Your answer worked' : l.users < 0 ? 'Your answer did not work' : 'You rested';
  const bars = short ? `<p class="rc-say rc-both">To the campus: <b>you ${Math.round(v.you)}%</b>, <b>${esc(v.rival)} ${v.arrived ? 'there' : v.them + '%'}</b></p>` : `<div class="rc-road" role="img" aria-label="You are ${Math.round(v.you)}% of the way to the campus. ${esc(v.rival)} is ${v.them}% of the way."><span class="rc-lane you"><b>${esc(co)}</b><i><em style="width:${at(v.you)}%"></em></i><strong>${Math.round(v.you)}%</strong></span><span class="rc-lane them"><b>${esc(v.rival)}</b><i><em style="width:${at(v.them)}%"></em></i><strong>${v.arrived ? 'There' : v.them + '%'}</strong></span></div>`;
  return `${bars}
  <p class="rc-say">${short && !v.isNew ? '' : esc(say)}${l ? ` <span class="${l.won ? 'won' : l.users < 0 ? 'lost' : ''}">${word}${l.users ? `: ${l.users > 0 ? '+' : '−'}${Math.abs(l.users)}% customers` : ''}.</span>${l.why ? ` ${esc(l.why)}` : ''}` : ''}${v.row >= 2 ? ` <b>${v.row} in a row${v.row % v.roll === v.roll - 1 ? ', one more and you are on a roll' : ''}.</b>` : ''}</p>`;
}
export function racePick(v: any, { esc, money, face }: Kit) {
  const who = v.founder || v.rival;
  const target = v.hand[0]?.score?.target;
  const goal = target ? `<span class="rv-goal">${v.district ? esc(v.district.n) + ' rewards ' + esc(FOCUS[v.district.f as keyof typeof FOCUS]) + ' · ' : ''}Reach ${target} points</span>` : '';
  return `<div class="rc-move">${v.face ? face(v.face, 40, who) : ''}<div><b>${esc(who)} is planning ${esc(v.now.a)}</b>${goal}<p>${esc(v.now.t)} After that: ${esc(v.then.toLowerCase())}.</p></div></div>
  <div class="choices" aria-label="How do you spend the month?">${v.hand
    .map((p: any) => {
      if (p.score) {
        const delta = (n: number, what: string) => n ? ` · ${n > 0 ? '+' : ''}${Math.round(n * 10) / 10}${what}` : '';
        const cost = p.cost ? money(p.cost) : 'Free';
        const effects = cost + delta(p.users, '% customers') + delta(p.morale, ' morale') + delta(p.hype, ' hype');
        const detail = p.id === 'hold' ? 'Let them advance and reset your streak' : p.score.parts;
        return `<button type="button" class="btn alt rc-play rv-card" data-act="next" data-v="play:${p.id}" ${p.ok ? '' : 'disabled'}>
          <span class="rv-line"><b>${esc(p.n)}</b><strong>${p.id === 'hold' ? 'Rest' : p.score.points + ' pts'}</strong></span>
          <span class="rv-calc">${esc(detail)}</span><span class="rv-cost">${esc(effects)}${p.ok ? '' : ' · Short of cash'}</span>
          ${p.street ? `<span class="rv-street">${esc(p.street)}</span>` : ''}</button>`;
      }
      const pro = `<span class="pv-up"><b class="pv-side">For</b> ${esc(p.pro.join(', '))}</span>`, con = `<span class="pv-dn"><b class="pv-side">Against</b> ${esc(p.ok ? p.con.join(', ') : 'you cannot pay for it')}</span>`, top = `${p.cost ? money(p.cost) : 'Free'} · ${p.t}`;
      return `<button type="button" class="btn alt rc-play" data-act="next" data-v="play:${p.id}" ${p.ok ? '' : 'disabled'}><span>${esc(p.n)}</span><small class="pv-gist"><span>${esc(top)}</span>${pro}${con}</small><small class="pv"><span class="rc-top">${esc(top)}</span>${pro}${con}</small></button>`;
    })
    .join('')}</div>`;
}

/* ---- the streets outside the door (lib/engine/home-ground.ts, E.homeView()) ---- */
/** One street in a sentence, for a tap on the map. */
export function streetSays(h: any, i: number): string {
  const d = h?.list?.[i];
  if (!d) return '';
  if (!d.in) return `${d.n}: nobody is fighting over it yet. Win the street you are on first.`;
  return d.theirs ? `${d.n}: ${d.mine}% yours, ${d.theirs}% ${h.rival}` : `${d.n}: ${d.mine}% yours. The rest belongs to nobody yet.`;
}
export function streetLine(h: any, { esc }: Pick<Kit, 'esc'>) {
  if (!h) return '';
  const on = h.list.filter((d: any) => d.in), l = h.last, pays = `+${h.pays}% customers every month`;
  const say = l?.to === 'you' ? `<b class="won">${esc(l.n)} is yours: ${pays}.</b>${l.opened ? ` ${h.rival ? `${esc(h.rival)} is already in` : 'Next is'} ${esc(l.opened)}.` : ''}`
    : l?.to === 'rival' ? `<b class="lost">${esc(h.rival)} holds ${esc(l.n)} now.</b> It costs you ${h.takes}% of your customers every month.`
    : h.rival ? `You both want ${esc(h.at)}. Half of it makes it yours, and brings ${pays}.`
    : `Nobody owns ${esc(h.at)} yet. Half of it makes it yours, and brings ${pays}.`;
  return `<div class="st-line"><span class="tf-k">Your streets in ${esc(h.city)}</span>${on
    .map((d: any) => `<span class="st-row ${d.side}${d.next ? ' next' : ''}"><b>${esc(d.n)}</b><i role="img" aria-label="${d.mine}% yours, ${d.theirs}% theirs"><em class="you" style="width:${d.mine}%"></em><em class="them" style="width:${d.theirs}%"></em></i><strong>${d.side === 'you' ? 'Yours' : d.side === 'rival' ? 'Theirs' : d.mine + '%'}</strong></span>`)
    .join('')}<p>${say}</p></div>`;
}
