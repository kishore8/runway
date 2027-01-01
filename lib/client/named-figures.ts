/* The figures on the campus are the company's people.

   The campus draws one figure for each member of staff, by job, up to a limit. The company also has named people: its
   first hires, each with a trait and a standing with the founder, some with standing work (in charge of the works,
   minding the store, acting as an executive). Until now nothing on the street said which figure was who.

   `cast` gives each named person one of the figures of their own job, so the engineer walking to the lab is Ravi and
   not "an engineer". A named figure wears a small name tag, always looks the same (`look`), and anyone with standing
   work gets an amber tag and walks to the building that work is in. Where the crowd is cut down on a phone
   there may be no figure of someone's job, and then they are not shown; people with standing work are placed first.

   Nothing here draws anything or knows the 3D scene. lib/client/game-ui.ts draws the tags. tests/named-figures.test.ts */

export type Named = { id: string; n: string; role: string; gone?: any };
export type Post = {
  /** the building their standing work is in, when it has one */
  plot?: number | null;
};
export type Figure = { id: string; name: string; standing: boolean; plot: number | null };

/** How many name tags a campus shows at most, and on a phone. */
export const TAGS = 8;
export const TAGS_LOW = 4;

/** The name on the tag: the first name, shortened if it is very long. */
export function tagName(n: string): string {
  const first = String(n || '')
    .trim()
    .split(/\s+/)[0];
  return first.length > 10 ? first.slice(0, 9) + '…' : first;
}

/* Which figure is which person. `roles` is the campus's list of figures by job, in the order it draws them; the
   answer has the same length, with a person at each figure that is someone and null elsewhere. `standing` maps the
   id of each person with standing work to where it is. */
export function cast(
  ppl: Named[] | undefined,
  roles: string[],
  standing: Record<string, Post> = {},
  limit = TAGS,
): (Figure | null)[] {
  const out: (Figure | null)[] = roles.map(() => null);
  const people = (ppl || []).filter((p) => p && !p.gone && typeof p.n === 'string' && p.n.trim() && p.role);
  const ordered = [...people.filter((p) => standing[p.id]), ...people.filter((p) => !standing[p.id])];
  let placed = 0;
  for (const p of ordered) {
    if (placed >= limit) break;
    const at = roles.findIndex((r, i) => r === p.role && !out[i]);
    if (at < 0) continue;
    const post = standing[p.id];
    out[at] = { id: p.id, name: tagName(p.n), standing: !!post, plot: post?.plot ?? null };
    placed++;
  }
  return out;
}

/** A number from a name, the same every time, for choosing how a person looks. */
export function look(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** What changes when the cast does: the campus redraws its figures only when this string is different. */
export const castKey = (c: (Figure | null)[]) =>
  c.map((f) => (f ? `${f.id}${f.standing ? '*' : ''}${f.plot ?? ''}` : '')).join(',');
