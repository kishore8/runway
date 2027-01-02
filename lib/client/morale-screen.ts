/* Last month's morale, cause by cause (lib/engine/morale-book.ts). A founder with nobody else reads about themselves. */
import type { Page } from '../engine/morale-book.ts';
const signed = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n);
export function moralePage(p: (Page & { alone: boolean }) | null, esc: (s: any) => string, fold = true, name = ''): string {
  if (!p || (p.from === p.to && !p.l.length)) return '';
  const head = `${name || (p.alone ? 'Your own morale' : 'Morale, yours and the team’s')}: ${p.from} → ${p.to}`, body = p.l.map(([w, by]) => `<p>${esc(w)} <b>${signed(by)}</b></p>`).join('');
  return fold ? `<details class="lesson" data-lesson="morale"><summary>${esc(head)}</summary>${body}</details>` : `<section class="morale-page"><p><b>${esc(head)}</b></p>${body}</section>`;
}
