/*
 * Turns what the news reader wrote into events that could really be sent. Anything out of range is brought back into it,
 * anything that makes no sense is dropped. Pure, so it can be tested with the strangest answers.
 */
import { LIMIT, LOANS, marketProblems, type MarketEvent } from './the-market.ts';
export type NewsIdea = Omit<MarketEvent, 'id'> & { headline: string; why: string };
const line = (v: unknown, max: number) => {
  const s = String(v ?? '').replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '));
  return end > max * 0.5 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
};
const int = (v: unknown, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, Math.round(Number(v)) || a));
export function fitIdeas(raw: any, trades: string[]): NewsIdea[] {
  const out: NewsIdea[] = [];
  for (const x of (Array.isArray(raw?.ideas) ? raw.ideas : []).slice(0, 6)) {
    if (!x || typeof x !== 'object') continue;
    const kind = x.kind === 'boss' ? 'boss' : 'twist', L = LIMIT[kind], ids = (v: any) => [...new Set((Array.isArray(v) ? v : []).filter((t: any) => trades.includes(t)))].slice(0, 8) as string[];
    const down = ids(x.down), up = ids(x.up).filter((t) => !down.includes(t)), loans = Math.max(-LOANS, Math.min(LOANS, Math.round(Number(x.loans)) || 0));
    const url = String(x.source_url || ''), source = /^https:\/\/[^\s"'<>]{4,400}$/.test(url) ? url : null;
    /* a story nobody can look up is not from the news */
    if (!source) continue;
    const idea: NewsIdea = { kind, title: line(x.title, 70), body: line(x.body, 300), up, down, pct: int(x.pct, L.pct), months: int(x.months, L.months), warn: kind === 'boss' ? 2 : 1, turf: null, aim: 'all', loans, source, headline: line(x.headline, 200), why: line(x.why, 220) };
    const { headline, why, ...draft } = idea;
    if (!marketProblems(draft, trades).length) out.push(idea);
  }
  return out.slice(0, 3);
}
