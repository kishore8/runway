/*
 * Pricing the listing: who wants shares, what each price would bring, and how much of the company to offer.
 *
 * The rules are lib/engine/roadshow.ts and the view is E.bookInfo(). It shows what each room asked for and whether it has
 * signed; what that is worth on the day is the founder's to judge (docs/hard-choices.md). Words and layout only. Styles:
 * `.pricebook` in app/monsoon.css.
 */
type Kit = { esc: (s: any) => string; money: (n: number) => string };
const times = (n: number) => n.toFixed(n < 10 ? 1 : 0) + ' times';
export function priceBook(v: any, at: number, co: string, own: number, { esc, money }: Kit): string {
  const p = v.prices[at] || v.prices[1], big = Math.max(0.01, ...v.orders.map((o: any) => o.x));
  return `<h2>What is ${esc(co)} worth?</h2>${v.orders.length ? `<div class="pricebook"><b>Your book of orders</b>${v.orders.map((o: any) => `<div class="pb-row${o.said ? ' said' : ''}"><span>${esc(o.n)}</span><i aria-hidden="true"><em style="width:${Math.max(5, Math.round((o.x / big) * 100))}%"></em></i><small>${o.said ? 'Said yes. Has not signed.' : 'Signed'}</small></div>`).join('')}</div>` : ''}
  <div class="pb-prices" role="group" aria-label="Price">${v.prices.map((x: any) => `<button type="button" class="btn ${x.i === p.i ? '' : 'alt'}" data-act="pricePick" data-v="${x.i}" aria-pressed="${x.i === p.i}"><b>${esc(x.n)}</b><small>${money(x.value)}</small></button>`).join('')}</div>
  <p>At this price they have asked for <b>${times(p.asked)}</b> the shares on offer. All of them must be taken on the day, or there is no listing.</p>
  <div class="choices">${[10, 20].map((n) => `<button type="button" class="btn alt" data-act="term" data-v="${n}|${p.i}">Offer ${n}% to the public<small>Raises ${money((p.value * n) / 100)} · you keep ${Math.round(own * (1 - n / 100) * 10) / 10}%</small></button>`).join('')}</div>`;
}
