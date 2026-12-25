// The Company sheet, as pages. It used to be a dozen sections in one column, then the same column with a row of
// ten buttons to jump around in. Both are a wall. The sections are grouped into four pages and one page shows at a
// time, so the sheet holds what you came for and nothing else.
// Plain data in and out (tests/company-pages.test.ts); deptsHTML in game-ui.ts builds the sections and draws the page.

export type Section = { k: string; html: string };
export type Page = { k: string; label: string; short: string; sections: Section[] };

/** Which sections go on which page, in order. `short` is the tab's label on a phone. */
export const PAGES = [
  { k: 'advice', label: 'Advice', short: 'Advice', has: ['advice', 'investor', 'customers'] },
  { k: 'people', label: 'People', short: 'People', has: ['people', 'skills', 'habits'] },
  { k: 'record', label: 'Track record', short: 'Record', has: ['trail', 'review', 'report'] },
  { k: 'depts', label: 'Departments', short: 'Depts', has: ['depts'] },
] as const;

/** The pages that have something on them, each with its non-empty sections in page order. */
export function pagesOf(sections: readonly Section[]): Page[] {
  const full = new Map(sections.filter((s) => s && String(s.html || '').trim()).map((s) => [s.k, s]));
  return PAGES.map((p) => ({
    k: p.k,
    label: p.label,
    short: p.short,
    sections: p.has.map((k) => full.get(k)).filter((s): s is Section => !!s),
  })).filter((p) => p.sections.length);
}

/** The page to show: the one asked for if it has anything on it, otherwise the first. */
export function pick(pages: readonly Page[], want: string): Page | null {
  return pages.find((p) => p.k === want) || pages[0] || null;
}

/**
 * A long list, cut for the page: the first `keep` items stay in view and the rest go behind one "show more".
 * A single leftover is not worth a fold, so a list of keep + 1 is shown whole.
 */
export function fold<T>(items: readonly T[], keep: number): { shown: T[]; more: T[] } {
  if (items.length <= keep + 1) return { shown: [...items], more: [] };
  return { shown: items.slice(0, keep), more: items.slice(keep) };
}
