/*
 * The screens of the fight for the city: the strip over the dock, the map, the showdown and the board's vote.
 * Words and layout only. What anything means is decided in lib/engine/turf.ts and lib/engine/systems/turf-war.ts, which
 * hand over a view (E.turfView()); game-ui.ts calls these and puts the result on the page. Styles: app/turf.css.
 */
import { FATIGUE, EXTRA } from '../engine/turf.ts';
import { PLACES } from './city-geo.ts';
type Kit = { esc: (s: any) => string; money: (n: number) => string; face: (id: string, size: number, name: string) => string };
type View = any;

/* a ring of eight districts around the campus, seen from above with north at the top: the same slices as the 3D city */
function ring(v: View, { esc }: Kit) {
  const P = (a: number, r: number) => `${(160 + Math.cos(a) * r).toFixed(1)} ${(160 + Math.sin(a) * r).toFixed(1)}`,
    step = Math.PI / 4;
  const slot = PLACES[v.city]?.slot;
  const parts = v.list.map((d: any, at: number) => {
    const i = slot ? slot.indexOf(at) : at, a = i * step - step / 2 + 0.025, b = (i + 1) * step - step / 2 - 0.025, m = i * step, words = d.n.split(' ');
    const y = 160 + Math.sin(m) * 112 - (words.length - 1) * 6;
    return `<g class="tf-seg ${d.side}${d.next ? ' next' : ''}"><path d="M${P(a, 66)} L${P(a, 152)} A152 152 0 0 1 ${P(b, 152)} L${P(b, 66)} A66 66 0 0 0 ${P(a, 66)}Z"/>${words
      .map((w: string, k: number) => `<text x="${(160 + Math.cos(m) * 112).toFixed(1)}" y="${(y + k * 13).toFixed(1)}">${esc(w)}</text>`)
      .join('')}</g>`;
  });
  return `<svg class="tf-ring" viewBox="0 0 320 320" aria-hidden="true">${parts.join('')}<circle cx="160" cy="160" r="56"/><text class="tf-hub" x="160" y="156">${v.you} of ${v.n}</text><text class="tf-hub2" x="160" y="174">yours</text></svg>`;
}

const SIDE: Record<string, string> = { you: 'Yours', open: 'Contested' };
/* what the streets bring in, in money: yours add to the month's sales, theirs take from it (lib/engine/turf.ts, earn) */
const signed = (n: number, money: Kit['money'], per = ' a month') => `<span class="${n > 0 ? 'up' : n < 0 ? 'dn' : ''}">${n > 0 ? '+' : n < 0 ? '−' : ''}${money(Math.abs(n))}${per}</span>`;
const total = (v: View) => v.you * v.pays - v.them * v.takes;
export function turfStrip(v: View, k: Kit) {
  const { esc, money } = k;
  const when = v.in <= 0 ? 'any day now' : v.in === 1 ? 'next month' : `in ${v.in} months`;
  return `<button type="button" class="tf-strip${v.in <= 1 ? ' hot' : ''}" data-act="turf"><span class="tf-pips" aria-hidden="true">${v.list.filter((d: any) => !d.locked).map((d: any) => `<i class="${d.side}${d.next ? ' next' : ''}"></i>`).join('')}</span><span class="tf-say"><b>${v.home ? '' : `${esc(v.city)}: `}${v.you} of ${v.n} districts yours${v.pays && total(v) ? ` · ${signed(total(v), money)}` : ''}</b> <span>${esc(v.rival)} comes for ${esc(v.next)} ${when}</span></span><span class="tf-go">Map</span></button>${
    v.low > 0
      ? `<p class="tf-low" role="status"><b>Service is failing.</b> Customers leave every month it stays under 30.${v.voteIn ? ` The board votes in ${v.voteIn} month${v.voteIn === 1 ? '' : 's'}.` : ' The board has lost patience.'}</p>`
      : ''
  }`;
}
/* one call only a founder can make, between two showdowns */
/* the last things that pushed a district, and who did it: you, the rival or the market (lib/engine/link.ts) */
function movedList(v: View, { esc }: Kit) {
  if (!v.moved?.length) return '';
  const who: Record<string, string> = { you: 'You', rival: v.rival, market: 'The market' };
  return `<div class="tf-moved"><span class="tf-h">What moved the city</span>${v.moved.map((x: any) => `<p><b>${esc(x.t)}</b><span class="${x.up ? 'up' : 'dn'}">${esc(x.d)} ${/ and /.test(x.d) ? 'lean' : 'leans'} to ${x.up ? 'you' : esc(v.rival)}</span><small>${esc(who[x.by] || 'You')} · ${esc(x.w)} · ${x.ago ? `${x.ago} month${x.ago === 1 ? '' : 's'} ago` : 'this month'}</small></p>`).join('')}</div>`;
}
function founderMoves(v: View, { esc, money }: Kit) {
  if (!v.moves.length) return '';
  const closed = v.moves.every((m: any) => m.bar) ? v.moves.map((m: any) => m.bar) : [], same = closed.length && new Set(closed).size === 1;
  return `<div class="tf-moves"><h3>Your move, before they come</h3><p class="muted">${same ? esc(closed[0]) : 'One of these for every showdown. Choosing one means not choosing the others.'}</p>${
    same
      ? ''
      : `<div class="choices tf-stances">${v.moves
          .map(
            (m: any) =>
              `<button type="button" class="btn alt" data-act="turfMove" data-v="${m.id}" ${m.bar ? 'disabled' : ''}><span class="tf-c"><b>${esc(m.n)}</b><em>${m.cost ? money(m.cost) : 'Free'}</em></span>${m.need && !m.bar ? `<span class="tf-o">${esc(m.need)}</span>` : ''}${m.bar ? `<span class="dn">${esc(m.bar)}</span>` : `<span class="up"><em>For</em> ${esc(m.pro)}</span><span class="dn"><em>Against</em> ${esc(m.con)}</span>`}</button>`,
          )
          .join('')}</div>`
  }</div>`;
}
export function turfMap(v: View, k: Kit, become = '', seeIt = '') {
  const { esc, money } = k,
    arrow = (n: number) => (n > 0 ? '<span class="up">moving to you</span>' : n < 0 ? '<span class="dn">slipping away</span>' : '<span>holding</span>');
  return `<h2>The fight for ${esc(v.city)}</h2><p class="muted">${v.n < 8 ? `${v.n} of the eight districts are in play. Every headquarters level brings in more, and ${esc(v.rival)} opens another after every third showdown, or when you hold them all. At level 7 the whole city is, and you can drive ${esc(v.rival)} out for good.` : `Hold all eight and beat ${esc(v.rival)} three times to drive them out. Beaten ${v.beat} of ${v.need} so far.`}${v.crowns ? ` You have driven out ${v.crowns} rival${v.crowns === 1 ? '' : 's'}.` : ''}</p>${v.real ? `\n  <p class="tf-real"><b>${esc(v.rival)} is ${v.friend ? `${esc(v.friend)}’s` : 'another player’s'} company.</b> It fights the way its founder does${v.habit ? `, and that is often ${esc(v.habit)}` : ''}. If you take a district, they will hear about it.</p>` : ''}
  ${v.pays ? `<p class="tf-pays">Every district you hold brings in <b>${money(v.pays)} a month</b>. Every one ${esc(v.rival)} holds takes ${money(v.takes)} away. Today: <b>${signed(total(v), money)}</b>.</p>` : ''}
  <p class="tf-next">${v.peace ? `<b>Peace for ${v.peace} more month${v.peace === 1 ? '' : 's'}.</b> Then ` : ''}<b>${esc(v.rival)} comes for ${esc(v.next)} ${v.in <= 1 ? 'next month' : `in ${v.in} months`}.</b> It starts with ${esc(v.move)}.${v.chest ? ' Your war chest pays for every play.' : ''}</p>
  ${seeIt ? `<button type="button" class="btn alt sm tf-see" data-act="cityView">${seeIt}</button>` : ''}${v.home ? become : ''}<div class="tf-map">${ring(v, k)}<div class="tf-list">${v.list
    .filter((d: any) => !d.locked)
    .map(
      (d: any) =>
        `<div class="tf-row ${d.side}"><span class="tf-n"><b>${esc(d.n)}</b><small>wants ${esc(d.wants)}</small></span><span class="tf-bar" role="img" aria-label="${d.share}% yours"><i style="width:${d.share}%"></i></span><span class="tf-s"><b>${d.side === 'rival' ? esc(v.rival) : SIDE[d.side]}</b><small>${v.pays && d.side !== 'open' ? `${signed(d.side === 'you' ? v.pays : -v.takes, money, '')} · ` : ''}${arrow(d.trend)}</small></span></div>`,
    )
    .join('')}${v.list.some((d: any) => d.locked) ? `<p class="tf-later">${v.list.filter((d: any) => d.locked).map((d: any) => `${esc(d.n)} <span>HQ ${d.locked}</span>`).join(' · ')}</p>` : ''}</div></div>
  ${movedList(v, k)}${founderMoves(v, k)}<div class="tf-str"><span class="tf-h">What you bring to a fight</span>${[
    ['price', 'Price'],
    ['service', 'Service'],
    ['product', 'Product'],
    ['name', 'Name'],
  ]
    .map(([id, n]) => `<span class="${v.strength[id] < 40 ? 'weak' : v.strength[id] >= 65 ? 'strong' : ''}"><b>${v.strength[id]}</b>${n}${v.theirs ? `<small>${esc(v.friend)} ${v.theirs[id]}</small>` : ''}</span>`)
    .join('')}</div>${v.others.length ? `<div class="tf-others"><span class="tf-h">Your other cities</span>${v.others.map((o: any) => `<button type="button" class="btn alt sm" data-act="turfCity" data-v="${esc(o.city)}">${esc(o.city)} · ${o.you} of 8</button>`).join('')}</div>` : ''}`;
}

const pips = (b: any) => `<div class="tf-rounds" role="img" aria-label="${b.rounds.filter((r: any) => r.won).length} rounds won, ${b.rounds.filter((r: any) => !r.won).length} lost">${[0, 1, 2].map((i) => `<i class="${b.rounds[i] ? (b.rounds[i].won ? 'won' : 'lost') : i === b.no && b.st && !b.over ? 'now' : ''}">${b.rounds[i] ? (b.rounds[i].won ? '✓' : '×') : i + 1}</i>`).join('')}</div>`;
export function turfBattle(v: View, k: Kit) {
  const { esc, money, face } = k, b = v.battle;
  if (!b) return '';
  const side = (cls: string, word: string, list: string[]) => (list.length ? `<span class="${cls}"><em>${word}</em> ${list.map(esc).join(', ')}</span>` : '');
  if (b.over) {
    const o = b.over, where = [...o.took, ...o.lost].map(esc).join(' and ');
    return `<div class="tf-end ${o.won ? 'won' : 'lost'}"><span class="tf-k">${esc(v.city)}</span><h2>${o.crown ? `All of ${esc(v.city)} is yours` : o.won ? `${where} is yours` : b.st === 'yield' ? `You gave up ${where}` : `${esc(v.rival)} took ${where}`}</h2>${b.rounds.length ? `${pips(b)}<div class="tf-why">${b.rounds.map((x: any) => `<p class="${x.won ? 'won' : 'lost'}"><b>${esc(x.play)}</b> ${esc(x.why || `against ${x.mv}.`)}</p>`).join('')}</div>` : ''}
    <p>${o.crown ? `Your old rival is gone. <b>${esc(o.crown)}</b> has moved in, stronger, and wants it all back.` : o.won ? (v.row > 1 ? `${v.row} in a row. They will come harder next time.` : 'By morning the boards are your colour.') : b.st === 'yield' ? 'Nothing spent, nobody hurt. You go into the next one stronger.' : 'By morning the boards are theirs. Somebody has to tell the team.'}</p>
    <div class="tf-fx"><span class="${o.users > 0 ? 'up' : 'dn'}"><b>${o.users > 0 ? '+' : '−'}${Math.abs(o.users)}%</b>customers</span>${v.listed ? `<span class="${o.px > 0 ? 'up' : 'dn'}"><b>${o.px > 0 ? '+' : '−'}${Math.abs(o.px)}%</b>share price</span>` : ''}<span class="${o.hype > 0 ? 'up' : 'dn'}"><b>${o.hype > 0 ? '+' : '−'}${Math.abs(o.hype)}</b>hype</span>${v.pays ? `<span class="${o.won ? 'up' : 'dn'}"><b>${o.won ? '+' : '−'}${money((o.won ? v.pays : v.takes) * Math.max(1, o.took.length + o.lost.length))}</b>every month</span>` : ''}<span><b>${v.you} of ${v.n}</b>districts yours</span></div>
    <button class="btn" data-act="turfPlay" data-v="done">Back to the city</button></div>`;
  }
  const response = b.pressure ? ` Rival reinforcements after ${v.row} straight wins (+${b.pressure} included in target).` : '';
  const head = `<div class="tf-top"><div><span class="tf-k">${v.friend ? `Showdown with ${esc(v.friend)}` : v.real ? 'Showdown with another player’s company' : 'Showdown'}${v.tier > 1 ? ` · rival ${v.tier}` : ''}</span><h2>${esc(v.rival)} is in ${esc(b.at)}</h2><p>${esc(b.why)}${v.pays ? ` <b>Worth ${money(v.pays)} a month to you.</b>` : ''}</p></div>${pips(b)}</div>`;
  if (!b.st)
    return `${head}<div class="tf-them"><span class="tf-k">Their first move</span><b>${esc(b.now.n)}</b><p>${esc(b.now.t)}</p></div><h3>Win two rounds to take ${esc(b.at)}</h3><p class="rv-goal">Local customers reward ${esc(b.wants)}. Each repeat in your last five plays costs 6 points.${response}</p><div class="choices tf-stances">${b.stances
      .map((s: any) => `<button class="btn alt" data-act="turfPlay" data-v="${s.id}"><b>${esc(s.n)}${s.id === 'all' && b.second ? ` for ${esc(b.at)} and ${esc(b.second)}` : ''}</b>${side('up', 'For', [s.pro])}${side('dn', 'Against', [s.con])}</button>`)
      .join('')}</div>`;
  const last = b.rounds[b.rounds.length - 1];
  return `${head}${last ? `<p class="tf-last ${last.won ? 'won' : 'lost'}" role="status"><b>${last.won ? 'You won that round.' : 'They won that round.'}</b> ${esc(last.why || `${last.play} against ${last.mv}.`)}</p>` : ''}
  <div class="tf-face"><div class="tf-them"><span class="tf-k">${esc(v.rival)}, now</span><b>${esc(b.now.n)}</b><p>${esc(b.now.t)}</p></div>${b.then ? `<div class="tf-them then"><span class="tf-k">Then</span><b>${esc(b.then.n)}</b></div>` : ''}${b.lead ? `<div class="tf-lead">${face(b.lead.id, 44, b.lead.n)}<span><span class="tf-k">In front for you</span><b>${esc(b.lead.n)}</b></span></div>` : ''}</div>
  <div class="rv-goal">Reach ${b.hand[0]?.score?.target ?? 0} points · ${esc(b.at)} rewards ${esc(b.wants)} · First to two wins${response ? " ·" + response : ""}</div>
  <div class="choices tf-hand">${b.hand.map((p: any) => {
    const rest = p.id === 'hold', fee = p.cost ? money(p.cost) : 'Free';
    const effects = [fee, p.morale && p.morale + ' morale', p.hype && (p.hype > 0 ? '+' : '') + p.hype + ' hype'].filter(Boolean).join(' · ');
    const detail = rest ? p.con[0] + ' · ' + p.pro[0] : p.score.parts;
    const cost = p.ok ? effects : fee + ' · Keep one month of costs in reserve';
    const extra = p.rally ? `<button type="button" class="btn alt rv-extra" data-act="turfPlay" data-v="push:${p.id}">Overtime · ${esc(p.n)} · ${p.score.points + EXTRA} pts<span>${esc(fee)} · ${p.morale - FATIGUE} morale total · once per showdown</span></button>` : '';
    return `<div class="rv-option"><button type="button" class="btn alt rv-card" data-act="turfPlay" data-v="${p.id}" ${p.ok ? '' : 'disabled'}>
      <span class="rv-line"><b>${esc(p.n)}</b><strong>${rest ? 'Rest' : p.score.points + ' pts'}</strong></span>
      <span class="rv-calc">${esc(detail)}</span><span class="rv-cost">${esc(cost)}</span></button>${extra}</div>`;
  }).join('')}</div>`;
}
export function turfVote(v: View, { esc, money }: Kit) {
  const o = v.vote;
  if (!o) return '';
  const opt = (id: string, n: string, up: string, dn: string, ok = true) =>
    `<button class="btn alt" data-act="turfPlay" data-v="${id}" ${ok ? '' : 'disabled'}><b>${n}</b><span class="up"><em>For</em> ${up}</span><span class="dn"><em>Against</em> ${dn}</span></button>`;
  return `<span class="tf-k">Board meeting</span><h2>They want to vote on you</h2><p>Service has been failing for ${o.months} months. ${esc(v.rival)} holds ${v.them} of the eight districts. Nobody at this table is angry. That is the worrying part.</p><div class="choices tf-stances">${opt('plan', `Put ${money(o.cost)} into fixing it`, 'four months of extra hands, and they put the vote away', 'the money is gone, and the team works weekends', o.ok)}${opt('share', 'Let them put their own person in charge of it', 'eight months of help at no cost today', 'the board gets one more seat, which counts against you when results are bad')}${opt('face', 'Ask for the vote now', 'win it, and the team sees you stand up. It rests on how much of the company you own, and on what you have won', 'lose, and you are out of your own company. The run ends')}</div>`;
}
