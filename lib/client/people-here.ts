/*
 * Who works here: the named people whose job is done in a building, shown inside it.
 *
 * People already walk to the building their job is done in (workplace.ts), but as a crowd: nothing said who they
 * were. This lists them by name where they work, with what the founder knows of each (their job, how they are, how
 * far they trust the founder), and marks anyone who has been given standing work there: the acting COO minding the
 * dark store, with what they last did.
 *
 * Which building is decided by workplace.ts, the same rule the walking figures follow, so the list and the street
 * agree. Words and layout only; nothing here changes a company. Styles: `.ph-` in app/monsoon.css.
 */
import { workplaceOf, type Built } from './workplace.ts';

export type Person = { id: string; n: string; role: string; trust?: number; xp?: number; tr?: string; gone?: any };
export type Here = { id: string; n: string; role: string; trust: number; tr: string };
/** How many names a sheet shows before it says "and N more". */
export const SHOWN = 6;

/** The named people who work in building `i`: most trusted first, then by name. `here` is this city's buildings. */
export function peopleAt(
  ppl: Person[] | undefined,
  here: Built[],
  works: number | null | undefined,
  i: number,
): Here[] {
  return (ppl || [])
    .filter(
      (p) =>
        p &&
        !p.gone &&
        typeof p.n === 'string' &&
        workplaceOf(p.role === 'cofounder' ? 'founder' : p.role, here, works)?.i === i,
    )
    .map((p) => ({ id: p.id, n: p.n, role: p.role, trust: Math.round(p.trust ?? 50), tr: p.tr || '' }))
    .sort((a, b) => b.trust - a.trust || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
}

const HOW: Record<string, string> = {
  ambitious: 'ambitious',
  restless: 'restless',
  perfectionist: 'a perfectionist',
  loyal: 'loyal',
  steady: 'steady',
};
const trustWord = (t: number) =>
  t >= 80 ? 'trusts you' : t >= 60 ? 'on your side' : t >= 40 ? 'unsure of you' : 'losing faith';

type Kit = { esc: (s: any) => string; job: (role: string) => string };
/** Somebody given standing work in this building: who, what, and the last thing they did or decided. */
export type Minder = { pid: string; what: string; note?: string };

export function peopleHere(list: Here[], kit: Kit, minder?: Minder | null): string {
  if (!list.length) return '';
  const { esc, job } = kit,
    row = (p: Here) => {
      const m = minder && minder.pid === p.id ? minder : null;
      return `<li${m ? ' class="ph-on"' : ''}><b>${esc(p.n)}</b><span>${esc(p.role === 'cofounder' ? 'Co-founder' : job(p.role))}${HOW[p.tr] ? ' · ' + HOW[p.tr] : ''} · ${trustWord(p.trust)}</span>${m ? `<em>${esc(m.what)}${m.note ? ' · ' + esc(m.note) : ''}</em>` : ''}</li>`;
    },
    /* whoever has standing work here is never hidden behind "and N more" */
    first = minder ? list.filter((p) => p.id === minder.pid) : [],
    rest = list.filter((p) => !first.includes(p)),
    shown = [...first, ...rest].slice(0, SHOWN),
    more = list.length - shown.length;
  return `<section class="ph" aria-label="Who works here"><small>Who works here</small><ul>${shown.map(row).join('')}</ul>${more > 0 ? `<p class="muted">and ${more} more</p>` : ''}</section>`;
}
