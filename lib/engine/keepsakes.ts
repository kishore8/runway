/*
 * Keepsakes: the campus grows from what the company does.
 *
 * A real company does not keep inventing new kinds of buildings. It collects things: the first receipt in a frame, a signpost
 * that gains an arm with every city, a tree for every birthday, a case for every product, the bell from listing day. The game
 * already remembers all of it. Here each one becomes something the founder can put up on the campus. They cost nothing, they
 * cannot be bought, and three of them (trees, signs, product cases) never run out.
 *
 * Pure: read from the state. core.ts keeps S.keeps = { id: how many are up } and gives the small lift when one goes up.
 */
export type Keepsake = {
  id: 'receipt' | 'sign' | 'case' | 'tree' | 'stone' | 'bell' | 'horn' | 'bench' | 'bikes';
  /** what it is called, and what it stands for in this company */
  n: string; why: string;
  /** earned so far, and how many of those are up */
  have: number; up: number;
  /** what earns the next one; '' when there is only ever one */
  next: string;
};
const PEOPLE = [25, 60, 120, 250, 500, 1000];
export const MAX_DRAWN = 12;

export function keepsakes(s: any, h: { people: number; round: (i: number) => string }): Keepsake[] {
  if (!s || s.phase !== 'hq') return [];
  const up = s.keeps || {}, out: Keepsake[] = [], years = Math.floor((s.mi || 0) / 12), cities = (s.cities || []).length, products = (s.launched || []).length, crowd = PEOPLE.filter((n) => h.people >= n).length;
  const add = (id: Keepsake['id'], n: string, why: string, have: number, next = '') => { if (have > 0) out.push({ id, n, why, have, up: Math.min(have, up[id] || 0), next }); };
  add('receipt', 'The first receipt', s.firstOrder ? `${s.firstOrder.buyer} paid it. It hangs by the door now.` : '', s.firstOrder ? 1 : 0);
  add('tree', 'Birthday trees', `One for every year of ${s.co}. The oldest already gives shade.`, years, 'Another one on the next birthday');
  add('sign', 'The signpost', `An arm for every city you opened${cities > 1 ? `. The newest points to ${s.cities[cities - 1]}` : ''}.`, cities - 1, 'Another arm with the next city');
  add('case', 'Product cases', products ? `The first version of everything you launched${s.launched[products - 1]?.n ? `, up to ${s.launched[products - 1].n}` : ''}.` : '', products, 'Another case with the next launch');
  add('stone', 'Round stones', `Set in the path for every round you closed${s.goal ? `. The last one says ${h.round(s.goal - 1)}` : ''}.`, (s.cap || []).filter((c: any) => c.kind === 'inv').length ? Math.min(s.goal || 0, 8) : 0, 'Another stone with the next round');
  add('bikes', 'The bicycle stand', `${h.people} people work here. The stand is always full by nine.`, crowd, crowd < PEOPLE.length ? `Longer at ${PEOPLE[crowd]} people` : '');
  add('bench', 'The winter bench', 'From the month nobody was sure you would make it. Nobody sits on it by accident.', s.flags?.winter ? 1 : 0);
  add('horn', 'The horned horse', 'Someone on the team made it out of scrap the night you crossed a billion. It is terrible. It stays.', s.uni ? 1 : 0);
  add('bell', 'The bell', 'From the morning you listed. New people ring it on their first day.', s.listed ? 1 : 0);
  return out;
}
/** Put one more up. Returns what it was, or null when nothing of that kind is waiting. */
export function putUp(s: any, id: string, list: Keepsake[]): Keepsake | null {
  const k = list.find((x) => x.id === id);
  if (!k || k.up >= k.have) return null;
  s.keeps = { ...(s.keeps || {}), [id]: k.up + 1 };
  return { ...k, up: k.up + 1 };
}
export const waiting = (list: Keepsake[]): number => list.reduce((a, k) => a + (k.have - k.up), 0);
