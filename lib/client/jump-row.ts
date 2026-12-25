// A long sheet with many sections needs a way to jump between them. The desktop Company sheet is about a dozen
// sections in one column, some of which are empty early in a company's life. This decides, from the sections
// as built, which jump buttons to show and in what order the sections go.
// Plain data in and out (tests/jump-row.test.ts); deptsHTML in game-ui.ts wraps each section and draws the row.

export type Section = { k: string; label: string; html: string };

/** Sections that have something in them, with `first` (if given and present) moved to the front. */
export function arrange(sections: readonly Section[], first = ''): Section[] {
  const full = sections.filter((s) => s && String(s.html || '').trim());
  const lead = full.find((s) => s.k === first);
  return lead ? [lead, ...full.filter((s) => s !== lead)] : full;
}

/** The jump buttons for the sections shown: none when there are too few sections to need them. */
export function jumpRow(shown: readonly Section[], min = 4): { k: string; label: string }[] {
  return shown.length >= min ? shown.map(({ k, label }) => ({ k, label })) : [];
}
