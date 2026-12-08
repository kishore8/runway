// Brain v2: features in, read and weights out, plus samples for training.
export * from './features.ts';
export * from './model.ts';
export { why, hireWhy } from './explain.ts';
import { featuresOf, vectorOf, type Raw } from './features.ts';
import { read, weightsVersion } from './model.ts';
import { why } from './explain.ts';

/** The legacy-shaped read: pressures and strengths with their reasons. */
export function readCompany(raw: Partial<Raw>, rivalName?: string) {
  const f = featuresOf(raw), r = read(f);
  const add = (h: any) => ({ k: h.k, score: h.score, why: why(h.id, f, rivalName), ev: h.ev, id: h.id });
  return { f, pressures: r.pressures.map(add), strengths: r.strengths.map(add) };
}

/** One training sample: what the brain saw this month and which kind of event it chose. */
export type Sample = { mi: number; v: number[]; kind: string; wv: number };
export function sampleOf(raw: Partial<Raw>, kind: string): Sample {
  const f = featuresOf(raw);
  return { mi: f.mi, v: vectorOf(f), kind, wv: weightsVersion() };
}
