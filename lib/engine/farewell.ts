/*
 * When someone leaves.
 *
 * A person who walks out used to be one red line in the log. They are the one thing in the company with a name and a
 * memory, so their leaving is now a letter: how long they stayed, what they remember of the founder's decisions, the
 * promise that was kept or broken, where they went. Nothing in it is invented. Every sentence comes from what the
 * save holds about that person, which is why it can sting.
 *
 * Pure rules: plain values in, the letter out.
 */

export type Leaver = {
  name: string;
  /** "Brand designer", "Co-founder" */
  roleName: string;
  company: string;
  /** month they joined, and the month now */
  joinedMi: number;
  nowMi: number;
  /** 0 to 100 */
  trust: number;
  /** what they remember, oldest first: `m` completes "you …" in their voice, `d` is what it did to their trust */
  memories: { mi: number; m: string; d: number }[];
  /** a promise the founder made them, once its date had passed */
  promise?: { what: string; kept: boolean } | null;
  /** the rival they joined, when that is why they left */
  rival?: string | null;
  /** turns a month index into "Mar 2027" */
  when: (mi: number) => string;
};

export type Farewell = {
  title: string;
  /** the letter, in their words */
  text: string;
  /** the line kept on the people page after they are gone */
  gone: { n: string; role: string; mi: number; months: number; after: string; to?: string };
};

export function tenure(months: number): string {
  const m = Math.max(0, Math.round(months));
  if (m < 1) return 'less than a month';
  const y = Math.floor(m / 12), r = m % 12;
  const ys = y ? `${y} year${y === 1 ? '' : 's'}` : '', ms = r ? `${r} month${r === 1 ? '' : 's'}` : '';
  return ys && ms ? `${ys} and ${ms}` : ys || ms;
}

const sentence = (s: string) => { const t = s.trim().replace(/[.!?]+$/, ''); return t ? t + '.' : ''; };

export function farewell(x: Leaver): Farewell {
  const months = Math.max(0, x.nowMi - x.joinedMi);
  const lines: string[] = [`I was at ${x.company} for ${tenure(months)}.`];
  // the last three things they remember, in the order they happened
  for (const mem of x.memories.filter((v) => v && v.m).slice(-3)) lines.push(sentence(`In ${x.when(mem.mi)} you ${mem.m}`));
  if (x.promise) lines.push(x.promise.kept ? sentence(`Your promise to me was ${x.promise.what}, and you kept it`) : sentence(`Your promise to me was ${x.promise.what}. It never came`));
  if (!x.memories.length && !x.promise) lines.push('We never really talked. I hope the next person gets more of your time.');
  if (x.rival) lines.push(`I have joined ${x.rival}.`);
  if (x.trust >= 65) lines.push('I am glad I was here.');
  else if (x.trust < 35) lines.push('I waited to feel heard. It did not happen.');
  return {
    title: `${x.name}, ${x.roleName.toLowerCase() === 'co-founder' ? 'your co-founder' : x.roleName.toLowerCase()}, has left after ${tenure(months)}`,
    text: lines.join(' '),
    gone: { n: x.name, role: x.roleName, mi: x.nowMi, months, after: tenure(months), ...(x.rival ? { to: x.rival } : {}) },
  };
}
