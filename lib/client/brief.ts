// Saying less first. A card should open with the one sentence that matters and keep the rest a tap away.
// Plain text in and out (tests/brief.test.ts); the hire cards in game-ui.ts use it.

/**
 * Splits a description into its first sentence and everything after it. A full stop inside a number or an
 * amount ("₹1.5L", "2.5x") does not end a sentence: only one followed by a space and a new sentence does.
 */
export function splitLead(text: string): [string, string] {
  const t = String(text || '').trim();
  const m = /^(.*?[.!?])\s+(?=[A-Z0-9₹$£“"'(])([\s\S]+)$/.exec(t);
  return m ? [m[1], m[2].trim()] : [t, ''];
}

/**
 * What a hire card shows and what it folds away. A card that already says why the role is needed (or that someone
 * is on their way) shows only that, and folds the whole description; otherwise it shows the first sentence of the
 * description (what the role does) and folds the rest.
 */
export function hireBrief(description: string, hasReason: boolean): { shown: string; folded: string } {
  if (hasReason) return { shown: '', folded: String(description || '').trim() };
  const [lead, rest] = splitLead(description);
  return { shown: lead, folded: rest };
}
