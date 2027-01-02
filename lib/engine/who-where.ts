/*
 * Who works in which city.
 *
 * The company has one payroll, and `place` counts how many of each job sit in each city office; everybody else is at
 * headquarters. The campus used to draw the whole payroll in every city, so the same named people were on the street in
 * Bengaluru and, one tap later, in Mumbai. This gives each city its own people and each person one city.
 *
 * A person hired into a city office carries its name (`c`). People from before that was kept are given a city by the
 * counts: headquarters keeps its share first, then the offices in the order they opened. The answer is the same each time.
 *
 * Pure: no state, no dice.
 */
type Who = { id: string; role: string; gone?: any; exec?: any; c?: string };
export type Company = {
  cities?: string[];
  city: string;
  staff?: Record<string, number>;
  place?: Record<string, Record<string, number>>;
  leads?: Record<string, string>;
  ppl?: Who[];
};
const homeOf = (s: Company) => s.cities?.[0] || s.city;
const offices = (s: Company) => (s.cities || []).slice(1);

/** Every named person's city. Founders, leaders from outside and the jobs done centrally are at headquarters. */
export function whoWhere(s: Company): Record<string, string> {
  const home = homeOf(s), away = offices(s), out: Record<string, string> = {}, ppl = (s.ppl || []).filter((p) => p && !p.gone);
  for (const c of away) { const id = s.leads?.[c]; if (id && ppl.some((p) => p.id === id)) out[id] = c; }
  const room: Record<string, number> = {}, key = (c: string, r: string) => c + '|' + r;
  for (const c of away) for (const r in s.place?.[c] || {}) room[key(c, r)] = s.place![c][r] || 0;
  const placed = (r: string) => away.reduce((n, c) => n + (s.place?.[c]?.[r] || 0), 0);
  const left = ppl.filter((p) => !out[p.id]);
  for (const p of left) if (!p.exec && p.c && room[key(p.c, p.role)] > 0) { out[p.id] = p.c; room[key(p.c, p.role)]--; }
  const atHome: Record<string, number> = {};
  for (const p of left) {
    if (out[p.id]) continue;
    const r = p.role;
    if (p.exec || r === 'cofounder') { out[p.id] = home; continue; }
    atHome[r] ??= Math.max(0, (s.staff?.[r] || 0) - placed(r));
    const c = atHome[r] > 0 ? null : away.find((x) => room[key(x, r)] > 0);
    if (c) { out[p.id] = c; room[key(c, r)]--; } else { out[p.id] = home; atHome[r]--; }
  }
  return out;
}
/** How many of each job work in this city. A city lead is one more there and one fewer where their job is counted. */
export function staffIn(s: Company, city: string): Record<string, number> {
  const home = homeOf(s), out: Record<string, number> = {};
  if (city === home) {
    for (const r in s.staff || {}) out[r] = (s.staff![r] || 0) - offices(s).reduce((n, c) => n + (s.place?.[c]?.[r] || 0), 0);
  } else Object.assign(out, s.place?.[city] || {});
  for (const c of offices(s)) {
    const p = (s.ppl || []).find((x) => x && !x.gone && x.id === s.leads?.[c]);
    if (!p || p.exec || p.role === 'cofounder') continue;
    if (c === city) out[p.role] = Math.max(1, (out[p.role] || 0) + 1);
    else if (city === home) out[p.role] = (out[p.role] || 0) - 1;
  }
  for (const r in out) if (!(out[r] > 0)) delete out[r];
  return out;
}
/** The named people who are in this city. */
export const peopleIn = <T extends Who>(s: Company & { ppl?: T[] }, city: string): T[] => {
  const at = whoWhere(s);
  return ((s.ppl || []) as T[]).filter((p) => p && !p.gone && at[p.id] === city);
};
