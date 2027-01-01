/* Which letters this company has had before, how often, and the last answer to each (`S.letters`). The words are in
   ../letters-again.ts. Nothing here changes what a letter asks or does. */
import { S } from '../state.ts';
import * as L from '../letters-again.ts';
import { agoWords } from '../came-back.ts';

/** The letter as it should read today, and the mark by which its answer is kept. */
export function letterAgain(m: any): any {
  const k = L.which(m?.title);
  if (!k || S.phase !== 'hq') return m;
  const all: Record<string, L.Seen> = S.letters || {},
    seen = all[k.key],
    other = L.reword(m, seen, {
      co: S.co,
      rival: S.rival?.n || '',
      said: L.gist(seen?.l || ''),
      ago: agoWords((S.mi || 0) - (seen?.at || 0)),
      reads: S.reads,
    });
  const { [k.key]: _, ...rest } = all,
    next: Record<string, L.Seen> = { ...rest, [k.key]: { ...seen, n: (seen?.n || 0) + 1 } },
    keys = Object.keys(next);
  // people come and go: the list never grows past what is worth remembering
  while (keys.length > 24) delete next[keys.shift()!];
  S.letters = next;
  // the rules that read a letter (what it is about, which habit it belongs to) go on reading the one that was written
  const from = other ? other.text.indexOf(String(m.text || '')) : 0;
  return {
    ...m,
    ...(other ? { ...other, was: m.title, cut: [from, from + String(m.text || '').length] } : {}),
    lk: k.key,
  };
}
/** The heading and the words a letter was written with, whatever it reads like now. */
export const written = (m: any): { title: any; text: any } => ({
  title: m.was ?? m.title,
  text: m.cut ? String(m.text || '').slice(m.cut[0], m.cut[1]) : m.text,
});
/** The founder's own answer. One given by nobody is not quoted back. */
export function letterAnswered(m: any, c: any, late: any) {
  if (!m?.lk || !c?.l || !S.letters?.[m.lk]) return;
  S.letters = { ...S.letters, [m.lk]: { ...S.letters[m.lk], l: late ? '' : String(c.l).slice(0, 80), at: S.mi || 0 } };
}
