/** Project only visible facts from a save. Never invent a task when the inbox is clear. */
export function nightSummary(s: {
  city?: string; month?: number; phase?: string; listed?: boolean; pending?: unknown;
  inbox?: { c?: unknown[]; res?: unknown; ans?: unknown; exp?: number }[];
  fn?: { cur?: { st?: string } };
}, cash: string, team: number, horizon: { k: string; m: number }) {
  const month = Math.max(1, Number(s.month) || 1);
  const tight = horizon.k === 'thin' || (horizon.k === 'burn' && horizon.m < 2);
  const runway = horizon.k === 'profit' ? 'Profitable' : horizon.k === 'thin' ? 'Tight'
    : horizon.m > 0 && horizon.m < 0.1 ? '<0.1 mo' : horizon.m.toFixed(1) + ' mo';
  const scene = tight ? 'late' : s.listed ? 'hq' : s.phase === 'hq' ? 'growth' : team > 0 ? 'team' : 'garage';
  const waiting = (s.inbox || []).filter(m => m.c?.length && !m.res && m.ans == null && (m.exp == null || m.exp >= month - 1)).length;
  const update = s.pending ? 'A decision is waiting where you left off.'
    : s.fn?.cur?.st === 'plan' ? 'Your fortnight plan is open.'
    : waiting ? waiting === 1 ? 'One decision in your inbox.' : waiting + ' decisions in your inbox.'
    : 'Month ' + month + ' · ' + (s.listed ? 'Listed company' : s.phase === 'hq' ? 'On campus' : 'In the garage');
  return { city: String(s.city || '').slice(0, 48), year: Math.ceil(month / 12), scene, cash, team, runway, update };
}
