/* Your energy and the team's morale, as the player sees them (lib/engine/energy.ts). One bar in the garage, two on the campus. */
import type { Page } from '../engine/morale-book.ts';
export type Energy = { two: boolean; you: number; team: number | null; rest: number; why: string; left: number; page: Page | null };
type Esc = (s: any) => string;
export const YOU = 'Your energy', TEAM = 'Team morale';
const signed = (n: number) => (n > 0 ? '+' : '−') + Math.abs(n);
const way = (now: number, rest: number) => (Math.abs(rest - now) < 4 ? 'steady' : rest > now ? 'rising' : 'falling');
/** One bar with its number, and a line under it that says where it is going and why. */
function bar(name: string, now: number, rest: number, why: string, page: string, esc: Esc, cls: string): string {
  const v = Math.round(now), to = way(now, rest);
  return `<div class="en-row ${cls}${v < 30 ? ' low' : ''}"><p class="en-top"><b>${name}</b><b class="en-n">${v}</b></p>
   <div class="en-bar" role="img" aria-label="${name}: ${v} out of 100"><i style="width:${v}%"></i></div>
   <p class="en-why">${to === 'steady' ? 'Steady' : `${to === 'rising' ? 'Rising' : 'Falling'} towards ${Math.round(rest)}`}.${why ? ` ${cls === 'you' ? 'Wearing you down' : 'Holding it down'}: ${esc(why)}.` : ''}</p>${page}</div>`;
}
/** What moved it last month, cause by cause, folded away. */
export function causes(name: string, p: Page | null, esc: Esc, key: string): string {
  if (!p || (p.from === p.to && !p.l.length)) return '';
  return `<details class="lesson" data-lesson="${key}"><summary>Last month: ${p.from} → ${p.to}</summary>${p.l.map(([w, by]) => `<p>${esc(w)} <b>${signed(by)}</b></p>`).join('')}</details>`;
}
/** The Company page: two bars, one under the other, each with its own reasons. */
export function twoBars(e: Energy, team: { rest: number; why: string; page: Page | null }, esc: Esc): string {
  const warn = e.left ? `<p class="en-warn" role="status">You are at the bottom. ${e.left} more ${e.left === 1 ? 'month' : 'months'} like this and you are burned out. Time for yourself and people who share the load bring you back.</p>` : '';
  return `<div class="en-two">${warn}${bar(YOU, e.you, e.rest, e.why, causes(YOU, e.page, esc, 'energy'), esc, 'you')}${bar(TEAM, e.team ?? 0, team.rest, team.why, causes(TEAM, team.page, esc, 'morale'), esc, 'team')}</div>`;
}
/** The slim strip on the main screen: one bar in the garage, two on the campus, red with the months left when it is nearly over. */
export function strip(e: Energy): string {
  const one = (n: string, v: number, cls: string) => `<span class="en-s ${cls}${v < 30 ? ' low' : ''}"><span>${n}</span><b>${Math.round(v)}</b><span class="en-bar" aria-hidden="true"><i style="width:${Math.round(v)}%"></i></span></span>`;
  if (!e.two) return `<div class="en-strip one">${one(YOU, e.you, 'you')}</div>`;
  return `<button type="button" class="en-strip${e.left ? ' hot' : ''}" data-act="energy">${one(YOU, e.you, 'you')}${one(TEAM, e.team ?? 0, 'team')}${e.left ? `<span class="en-left">${e.left} more ${e.left === 1 ? 'month' : 'months'} like this and you are burned out</span>` : ''}</button>`;
}
/** The same two numbers in one line, above a decision. */
export const inLine = (e: Energy): string[] => (e.two ? [`${YOU} ${Math.round(e.you)}`, `${TEAM} ${Math.round(e.team ?? 0)}`] : [`${YOU} ${Math.round(e.you)}/100`]);
/** What a choice did, by name: with two numbers, each says whose it was, and one that did not move is left out. */
export function whose(fx: { morale?: number; you?: number }, e: Energy | null): [string, boolean][] | null {
  if (!e || (fx.morale == null && fx.you == null)) return null;
  if (!e.two) return fx.morale ? [[`${signed(fx.morale)} energy`, fx.morale < 0]] : [];
  const out: [string, boolean][] = [];
  if (fx.you) out.push([`${signed(fx.you)} your energy`, fx.you < 0]);
  if (fx.morale) out.push([`${signed(fx.morale)} team morale`, fx.morale < 0]);
  return out;
}
