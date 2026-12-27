/*
 * The team learns how you do things.
 *
 * By the sixth year two in three decisions were ones the player had already made in the same game. A founder of a big company does
 * not answer the same small question for the ninth time. So once you have answered a routine matter twice, the team handles
 * the next ones the way you last did, and tells you. It still comes to you when it is a gamble, when the bill is large, when it
 * is about a person or a rival's plan, and every so often to check that you have not changed your mind.
 *
 * Pure: systems/mind.ts keeps the memory (S.usual) and applies the answers.
 */
export type Habit = { n: number; mi: number; l: string; t: string; runs: number };
/** Times you answer it yourself, times the team then does before asking again, and how long a habit stays fresh. */
export const YOURS = 2, THEIRS = 4, FRESH = 36;

/** A title or label with names, places and numbers taken out, so "Pune is short of people" and "Surat is short of people" are one matter. */
/* the same matter whoever it is about */
const SAME: [RegExp, string][] = [[/: time to renew$/, 'a supplier: time to renew'], [/: your partner let you down$/, 'a supplier let you down'], [/ contract is up for renewal$/, 'a customer: contract renewal'], [/ has \d+ empty desks?$/, 'empty desks'], [/ is short of people$/, 'a city is short of people'], [/ are stretched thin$/, 'a team is stretched'],
  /* "Runway is 1 month" is the same matter as "Runway is 4 months": the name it had when both were written "months", so what a saved company has learnt still counts */
  [/^Runway is \d+ months? and the board wants cuts$/, '* is #months and the board wants cuts']];
export const shape = (t: any): string => SAME.find(([re]) => re.test(String(t || '')))?.[1] ||
  String(t || '').replace(/[“"][^”"]*[”"]/g, '~').replace(/\([^)]*\)/g, '').replace(/[₹$£€]?\d[\d.,]*\s?(?:%|Cr|lakh|L|k|M|B)?/g, '#')
    .replace(/(^|\s)([A-Z][\w’'&.-]*)(?=\s|$|[:,?])/g, '$1*').replace(/(\*\s?)+/g, '* ').replace(/\s+/g, ' ').trim().slice(0, 80);

type C = { l: string; odds?: number; fx?: any; need?: any; sell?: any; shut?: any; pe?: any; mind?: any; rule?: any; cure?: any; x?: any; stake?: any; hire?: any; raise?: any; buyout?: any; fight?: any; leader?: any; retire?: any };
/** Promises to the board, and prices, are never the team's to give or change. */
const TITLE = /board meeting|wants a plan|prices|price war|discount|-year agreement|bankers|list(ed|ing)?\b|investor|founder|lawsuit|sue|resign|fired|layoff/i;
export const yours = (title: any) => TITLE.test(String(title || ''));
/** What a person must decide, whatever was said before. */
const YOU = (c: C) => !!(c.odds || c.need || c.sell || c.shut || c.pe || c.mind || c.rule || c.stake || (c.hire && !(c as any).fee) || c.raise || c.buyout || c.fight || c.leader || c.retire || (c.x && !/^ch(dm|lk):/.test(String(c.x))));
/** The answer the team would give, or -1 when it is yours to give. `purse`: cash free after overdue bills. */
export function answer(h: Habit | undefined, cs: C[], now: number, purse: number): number {
  if (!h || h.n < YOURS || h.runs >= THEIRS || now - h.mi > FRESH || cs.some((c) => c.sell || c.shut || c.pe || c.mind)) return -1;
  const i = cs.findIndex((c) => shape(c.l) === h.l);
  if (i < 0 || YOU(cs[i])) return -1;
  const f = cs[i].fx || {}, bill = Math.max(0, -(f.cash || 0)) + Math.max(0, -(f.cashPct || 0) / 100) * purse;
  return bill > purse * 0.06 || f.own < 0 || f.layoff ? -1 : i;
}
/** After you answer: the team copies the latest answer, so changing your mind once is enough. */
export function learn(h: Habit | undefined, c: C, title: string, now: number): Habit | null {
  if (YOU(c) || c.cure) return null;
  return { n: h && now - h.mi <= FRESH ? h.n + 1 : 1, mi: now, l: shape(c.l), t: String(title).slice(0, 80), runs: 0 };
}

/** Echoes of an old decision. Each is worth hearing once in a long while; heard every few months it is a form letter. */
const RARE: [RegExp, number][] = [
  [/^The team still talks about /, 40], [/^The team has not forgotten /, 36], [/^(The customers you lost are still out there$|You lost customers over )/, 40], [/^Someone you let go is back/, 40],
  [/angry post is going viral$/, 30], [/ wants to profile you$/, 20], [/ has not forgotten /, 24], [/^Your lead investor wants (faster growth|a finance lead)$/, 24],
  /* news of the same kind about the same people: worth a stop now and then, not every season */
  [/ fixed something nobody noticed$/, 48], [/ knows someone great$/, 30], [/ cut prices to win back customers$/, 18], [/ season is coming/, 0],
];
export const rare = (t: any): number => RARE.find(([re]) => re.test(String(t || '')))?.[1] || 0;
