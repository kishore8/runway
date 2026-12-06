import type { GameEvent, GameState } from '../engine/core.ts';

const ENDED: Record<string, string> = {
  ipo: 'listed on the stock exchange', acq: 'sold the company', retire: 'retired on top',
  broke: 'ran out of money and shut down', burnout: 'burned out and stepped away', ousted: 'was removed by the board',
};

/** What from this turn is worth telling league friends: rounds, listings, endings, the weekly event, pledges. */
export function feedRows(userId: string, s: GameState, events: GameEvent[], name: string) {
  const out: { user_id: string; name: string; company: string; kind: string; text: string }[] = [];
  const add = (kind: string, text: string) => out.push({ user_id: userId, name: name.slice(0, 24), company: String(s.co || '').slice(0, 40), kind, text: text.slice(0, 160) });
  for (const e of events as any[]) {
    if (e.t === 'news' && ['round', 'ipo', 'acq', 'unicorn', 'city'].includes(e.k)) add(e.k, String(e.m));
    else if (e.t === 'feed' && (e.k === 'world' || e.k === 'pledge')) add(e.k, String(e.m));
    else if (e.t === 'ended' && ENDED[e.kind]) add('ended', `${s.co} ${ENDED[e.kind]} after ${(s as any).mi || 0} months.`);
  }
  return out.slice(0, 5);
}

