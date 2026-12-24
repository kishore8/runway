// Who an inbox message is from, so the inbox can put a face or a mark beside it. A message carries only a name in
// `from` ("Neha Desai", "Your co-founder", "Market news", "Your CA") and sometimes the id of the person it is about.
// Plain values in and out (tests/sender.test.ts); game-ui.ts (inboxHTML) draws what this returns.

export type Person = { id?: string; n?: string; role?: string };
export type Sender =
  { kind: 'person'; name: string; cofounder: boolean; woman: boolean | null } | { kind: 'source'; mark: string };

/**
 * Whether a first name is one of the game's women's or men's names (the pools in lib/engine/systems/cast.ts):
 * true, false, or null when it is in neither list, so the caller can leave the face as it was.
 */
export function womanName(name: string, pool: any): boolean | null {
  const first = String(name || '')
    .trim()
    .split(/\s+/)[0];
  if (!first) return null;
  for (const region of Object.values(pool || {}) as any[]) {
    if ((region?.f || []).includes(first)) return true;
    if ((region?.m || []).includes(first)) return false;
  }
  return null;
}

/** Two letters to stand for a sender that is not a person: "Market news" is MN, "Your CA" is CA, "Operations" is Op. */
export function mark(from: string): string {
  const words = String(from || '')
    .replace(/^(your|the|every)\s+/i, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (!words.length) return '··';
  if (words.length === 1)
    return words[0].length <= 2 ? words[0].toUpperCase() : words[0][0].toUpperCase() + words[0][1];
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** The sender of a message: one of your people (by id or by name), your co-founder, or a source such as the news. */
export function senderOf(m: { from?: string; pid?: string }, people: Person[], pool: any): Sender {
  const from = String(m?.from || '').trim(),
    list = people || [];
  const cofounder = list.find((p) => p.role === 'cofounder');
  if (/^your co-?founder$/i.test(from) && cofounder?.n)
    return { kind: 'person', name: cofounder.n, cofounder: true, woman: womanName(cofounder.n, pool) };
  const known = list.find((p) => p.n === from);
  if (known?.n)
    return { kind: 'person', name: known.n, cofounder: known.role === 'cofounder', woman: womanName(known.n, pool) };
  /* someone who is not on the team (any more): a full name whose first name is one of the game's names */
  if (/^\S+ \S+$/.test(from) && womanName(from, pool) != null)
    return { kind: 'person', name: from, cofounder: false, woman: womanName(from, pool) };
  return { kind: 'source', mark: mark(from) };
}
