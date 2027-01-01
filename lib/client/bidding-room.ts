/*
 * The bidding room: what the investors who want this round are doing, at the top of the fundraise page, while they do it.
 *
 * The rules are lib/engine/bidding.ts and the view is E.bidInfo(). Each investor's price, the date on it and the last
 * thing they said; what has happened, newest first; and what the founder can do. It never says what an investor is like,
 * what their limit is or what a move will lead to (docs/hard-choices.md). Words and layout only. Styles: `.bidroom` in
 * app/monsoon.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
const days = (n: number) => (n <= 0 ? 'today' : n === 1 ? '1 day left' : `${n} days left`);
export function biddingRoom(v: any, { esc, money }: Kit): string {
  if (!v) return '';
  const top = Math.max(1, ...v.offers.map((o: any) => o.now));
  const state = v.last ? `Last offers. Sign one by <b>${esc(v.ends)}</b> · ${days(v.endsIn)}` : v.call ? `Last offers are due by <b>${esc(v.call)}</b>` : v.offers.length > 1 ? `${v.offers.length} investors want this round` : 'One investor is left';
  return `<section class="bidroom" aria-label="Who wants your round"><header><b>${state}</b><span>${esc(v.today)}</span></header>
  ${v.offers.map((o: any) => `<article class="bid${o.lead ? ' lead' : ''}"><div class="bid-h"><b>${esc(o.n)}</b><strong>${money(o.now)}</strong></div>
    <i aria-hidden="true"><em style="width:${Math.max(6, Math.round((o.now / top) * 100))}%"></em></i>
    ${o.dated ? `<p class="bid-date">${money(o.now)} if you sign by <b>${esc(o.dated.by)}</b> · ${days(o.dated.days)}. After that, ${money(o.pre)}.</p>` : ''}
    ${o.walks ? `<p class="bid-date">Gone if you have not signed by <b>${esc(o.walks.by)}</b> · ${days(o.walks.days)}.</p>` : ''}
    <p class="bid-say">“${esc(o.say)}”</p>
    <div class="row">${o.tell ? `<button type="button" class="btn alt sm" data-act="bid" data-v="tell|${o.k}|${o.tell.i}">Tell them ${esc(o.tell.n)} is at ${money(o.tell.pre)}</button>` : ''}${o.bluff ? `<button type="button" class="btn alt sm" data-act="bid" data-v="bluff|${o.k}">Name a better offer you do not have</button>` : ''}${o.dated?.more ? `<button type="button" class="btn alt sm" data-act="bid" data-v="days|${o.k}">Ask for more days</button>` : ''}<button type="button" class="btn sm" data-act="sign" data-v="${o.k}">Sign at ${money(o.now)}</button></div></article>`).join('')}
  ${!v.last && !v.call && v.offers.length > 1 ? '<button type="button" class="btn alt" data-act="bid" data-v="last|0">Ask everybody for one last offer</button>' : ''}
  ${v.feed.length ? `<ol class="bid-feed">${v.feed.slice(0, 5).map((f: any) => `<li><time>${esc(f.when)}</time> ${esc(f.t)}</li>`).join('')}</ol>` : ''}</section>`;
}
/** Changes when somebody has moved; the days ticking by do not count. */
export const roomKey = (v: any) => (v ? v.feed.map((f: any) => f.t).join('|') + v.offers.length + !!v.call + v.last : '');
