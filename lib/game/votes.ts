// Co-founder votes. In a team company, the decisions that can't be undone need the founders to agree:
// selling the company, signing a term sheet, filing for the IPO, stepping down or closing the company.
// Pure: no database, so it can be tested directly. The action route stores the open vote in the game state.
import { GOALS } from '../engine/core.ts';

export type Member = { user_id: string; role: string; name: string };
export type Vote = { label: string; action: any; by: string; byName: string; yes: string[]; no: string[]; at: number };

/** If this action is one the founders must agree on, a short description of it; otherwise null. */
export function bigDecision(state: any, a: any): string | null {
  const p = state && state.pending;
  if (a.type === 'exitAccept') return 'Sell the company';
  if (a.type === 'sign') return 'Sign the term sheet and raise the round';
  if (a.type === 'retire') return 'Step down and hand over the company';
  if (a.type === 'pitch') {
    const g = (GOALS as any[])[state.goal];
    return g && g.ipo ? 'File for the IPO' : null;
  }
  if (a.type === 'ev' && p && p.k === 'event' && p.e && Array.isArray(p.e.c)) {
    const c = p.e.c[a.i];
    if (c && (c.sell || c.pe)) return `Sell the company: ${String(c.l).slice(0, 60)}`;
    if (c && c.shut) return 'Close the company';
    if (c && c.retire) return 'Step down and hand over the company';
  }
  if (a.type === 'scene' && p && p.k === 'scene' && Array.isArray(p.choices)) {
    const c = p.choices[a.i];
    if (c && c.shut) return 'Close the company';
  }
  return null;
}

const same = (x: any, y: any) => JSON.stringify(x) === JSON.stringify(y);

/**
 * Applies one founder's say on a big decision. Returns what should happen next:
 * 'go' to apply the action now, 'wait' while others have not decided, 'no' if it was turned down.
 * A majority decides; when every founder has voted and there is no majority, the CEO's vote decides.
 */
export function castVote(open: Vote | null | undefined, members: Member[], userId: string, action: any, label: string, yes: boolean, now: number): { vote: Vote | null; result: 'go' | 'wait' | 'no' } {
  const me = members.find((m) => m.user_id === userId);
  if (!me) return { vote: open || null, result: 'no' };
  if (members.length < 2) return { vote: null, result: yes ? 'go' : 'no' };
  let v: Vote = open && same(open.action, action) ? { ...open, yes: [...open.yes], no: [...open.no] } : { label, action, by: userId, byName: me.name, yes: [], no: [], at: now };
  v.yes = v.yes.filter((u) => u !== userId);
  v.no = v.no.filter((u) => u !== userId);
  (yes ? v.yes : v.no).push(userId);
  const n = members.length, half = n / 2;
  if (v.yes.length > half) return { vote: null, result: 'go' };
  if (v.no.length > half || (v.no.length >= half && n % 2 === 0 && !v.yes.length)) return { vote: null, result: 'no' };
  if (v.yes.length + v.no.length === n) {
    const ceo = members.find((m) => m.role === 'ceo');
    return { vote: null, result: ceo && v.yes.includes(ceo.user_id) ? 'go' : 'no' };
  }
  return { vote: v, result: 'wait' };
}
