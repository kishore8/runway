/*
 * The Market on the player's screen: a strip while an event is coming or running, and the page with who came through.
 * Words and layout only: what an event does is lib/engine/the-market.ts, and the view is E.marketView(). Styles: app/turf.css.
 */
type Kit = { esc: (s: any) => string };
const months = (n: number) => (n <= 0 ? 'this month' : n === 1 ? 'in one month' : `in ${n} months`);
const PREP: Record<string, string> = { half: 'You prepared.', turn: 'You changed how you work.', ride: 'You chose not to prepare.', push: 'You went big on it.', lock: 'You locked in the price.', keep: 'You take it as it comes.' };

export function marketStrip(v: any, { esc }: Kit) {
  if (!v) return '';
  const say = v.on ? `${v.left <= 1 ? 'Last month' : `${v.left} months left`}. You are ${v.now >= 0 ? 'up' : 'down'} ${Math.abs(v.now)}% since it began` : `Arrives ${months(v.in)}. ${v.prep ? PREP[v.prep] : 'Everybody has seen the same headline.'}`;
  return `<button type="button" class="tf-strip mk-strip ${v.side}${v.on ? ' on' : ''}" data-act="theMarket"><span class="mk-dot" aria-hidden="true"></span><span class="tf-say"><b>${esc(v.title)}</b> <span>${esc(say)}</span></span><span class="tf-go">See</span></button>`;
}
export function marketPage(v: any, data: any, { esc }: Kit) {
  const e = v || data?.event, b = data?.board;
  if (!e) return `<h2>The Market</h2><p>${data === undefined ? 'Looking…' : 'All quiet. When something big is coming, everybody hears it here first.'}</p>`;
  const what = !v ? '' : v.side === 'none' ? 'Your trade is not touched.' : `${v.on ? 'It moved' : 'When it lands, it moves'} your running costs ${v.costs > 0 ? 'up' : 'down'} ${Math.abs(v.costs)}% and ${v.users < 0 ? (v.on ? 'cost' : 'costs') : v.on ? 'brought' : 'brings'} you ${Math.abs(v.users)}% ${v.users < 0 ? 'of your' : 'more'} customers.`;
  const same = !v || (data?.event && data.event.id === v.id);
  return `<span class="tf-k">${e.kind === 'boss' ? 'Boss event' : 'The Market'}</span><h2>${esc(e.title)}</h2><p>${esc(e.body)}</p>${
    v ? `<p class="tf-next"><b>${v.on ? (v.left <= 1 ? 'This is the last month of it.' : `${v.left} more months of it.`) : `It arrives ${months(v.in)}.`}</b> ${what}${v.because ? ` ${esc(v.because)}` : ''}${v.turf ? ` In the fight for the city, ${esc(v.turf)}.` : ''}</p>` : ''
  }${
    same && b && b.met
      ? `<h3>How everybody did</h3><div class="tf-fx"><span><b>${b.met}</b>companies met it</span><span class="up"><b>${b.grew}</b>grew through it</span><span class="${b.under ? 'dn' : ''}"><b>${b.under}</b>went under</span></div>${b.top.length ? `<ol class="mk-board">${b.top.map((t: any) => `<li><span><b>${esc(t.company)}</b> ${esc(t.city)}</span><em class="${t.pct < 0 ? 'dn' : 'up'}">${t.pct > 0 ? '+' : t.pct < 0 ? '−' : ''}${Math.abs(Number(t.pct))}%</em></li>`).join('')}</ol>` : '<p class="muted">Nobody has come out of the other side yet.</p>'}`
      : same && data === undefined ? '<p class="muted">Looking up how everybody is doing…</p>' : ''
  }`;
}
