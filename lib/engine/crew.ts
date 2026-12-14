/* People you collect.

   Every named person on your team grows with you: experience comes from each month they stay and from how
   much they trust you, and levels (1 to 5) make their special ability stronger and ready sooner. Each role has
   one ability you can call on (an engineer's weekend build, a rep's big deal...). When a company ends, the
   people who trusted you most join your founder's crew, and up to three of them offer to join your next
   company, with their level and ability.

   Only data and pure rules here; core.ts applies the effects. */

export type Ability = { k: string; n: string; d: (lvl: number) => string; cd: number };
export const XP_AT = [0, 6, 14, 26, 42]; // experience needed for levels 1..5
export const lvlOf = (xp: number) => { let l = 1; for (let i = 1; i < XP_AT.length; i++) if (xp >= XP_AT[i]) l = i + 1; return l; };
export const nextAt = (xp: number) => XP_AT.find((x) => x > xp) ?? null;

/** one ability per role; `cd` is the months it needs to recharge at level 1 (a month less per level, at least 2) */
export const ABIL: Record<string, Ability> = {
  eng: { k: 'build', n: 'Weekend build', cd: 6, d: (l) => `Ships a fix customers asked for: about ${l}% more customers stay and join.` },
  rep: { k: 'deal', n: 'Big deal', cd: 6, d: (l) => `Closes a deal worth about ${l * 15}% of a month's revenue.` },
  mkt: { k: 'viral', n: 'Viral post', cd: 6, d: (l) => `A post that takes off: buzz +${l * 3}.` },
  sup: { k: 'save', n: 'Win-back calls', cd: 6, d: (l) => `Calls unhappy customers: about ${l}% more customers stay.` },
  law: { k: 'shield', n: 'Legal shield', cd: 7, d: (l) => `Pushes back on the rival: their strength −${l * 2}.` },
  sec: { k: 'audit', n: 'Security sweep', cd: 7, d: (l) => `Closes holes before anyone finds them: the rival −${l}, buzz +${l}.` },
  ops: { k: 'sweep', n: 'Cost sweep', cd: 6, d: (l) => `Cuts waste: saves about ${l * 10}% of a month's running costs.` },
  hr: { k: 'rally', n: 'Team day', cd: 5, d: (l) => `A day that resets the mood: morale +${l * 4}.` },
  des: { k: 'polish', n: 'Polish pass', cd: 6, d: (l) => `Makes the product easier to love: buzz +${l * 2}, ${Math.ceil(l / 2)}% more customers stay.` },
  pm: { k: 'focus', n: 'Roadmap reset', cd: 6, d: (l) => `Stops low-value work: morale +${l * 2}, ${Math.ceil(l / 2)}% more customers stay.` },
  fin: { k: 'books', n: 'Clean books', cd: 7, d: (l) => `Finds money stuck in unpaid invoices: about ${l * 8}% of a month's revenue.` },
  cfo: { k: 'terms', n: 'Better terms', cd: 8, d: (l) => `Renegotiates with suppliers: saves about ${l * 12}% of a month's running costs.` },
  cofounder: { k: 'night', n: 'All-nighter together', cd: 6, d: (l) => `You and your co-founder fix what matters most: morale +${l * 3}, buzz +${l * 2}.` },
};
export const cooldown = (role: string, lvl: number) => Math.max(2, (ABIL[role]?.cd || 6) - (lvl - 1));

/** experience for one month with you: one point, a second if they trust you (70+), none if they barely do (under 35) */
export const monthXP = (trust: number) => (trust >= 70 ? 2 : trust < 35 ? 0 : 1);

/** who joins your founder's crew when a company ends: people who trusted you, or grew with you */
export type CrewRow = { n: string; role: string; tr: string; lvl: number; xp: number; co: string; at: string; c?: string };
export function crewFrom(ppl: any[], co: string, at: string, country = 'in'): CrewRow[] {
  return (ppl || [])
    .filter((p) => p.role !== 'cofounder' && ABIL[p.role] && ((p.trust || 0) >= 65 || lvlOf(p.xp || 0) >= 3))
    .map((p) => ({ n: String(p.n).slice(0, 24), role: p.role, tr: p.tr, lvl: lvlOf(p.xp || 0), xp: Math.min(60, p.xp || 0), co: String(co || '').slice(0, 40), at, c: country }));
}
/** merge a company's crew into the founder's: one entry per name and role, the best level kept, at most 20 */
export function mergeCrew(old: CrewRow[], add: CrewRow[]): CrewRow[] {
  const m = new Map<string, CrewRow>();
  for (const r of [...(old || []), ...add]) { const k = r.n + '|' + r.role + '|' + (r.c || ''), p = m.get(k); if (!p || r.xp >= p.xp) m.set(k, r); }
  return [...m.values()].sort((a, b) => b.xp - a.xp).slice(0, 20);
}
/** the three who offer to join your next company */
/** People live and work in one country: only those from this country offer to join. Rows saved before countries
    were recorded don't say where they're from, so they aren't offered rather than guessed. */
export const alumniFor = (crew: CrewRow[], country = 'in') => (crew || []).filter((r) => r.c === country).sort((a, b) => b.xp - a.xp).slice(0, 3);
