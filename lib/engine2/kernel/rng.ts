/*
 * Seeded random streams, one per system. A draw is a pure function of (game seed, stream name, draw
 * number), so systems never share dice: adding a roll in one system can never change another's.
 * The only state is a counter per stream, kept in state.meta.rng.
 */
export type RngState = Record<string, number>;

/** 32-bit FNV-1a hash of a string. */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** A uniform number in [0, 1) for draw n of a stream. */
export function draw(seed: number, stream: string, n: number): number {
  let t = (hash32(stream) ^ Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(n | 0, 0x85ebca6b)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x7feb352d);
  t = Math.imul(t ^ (t >>> 15), 0x846ca68b);
  t ^= t >>> 16;
  return (t >>> 0) / 4294967296;
}

export interface Rng {
  /** uniform in [0, 1) */
  next(): number;
  /** integer in [0, n) */
  int(n: number): number;
  /** true with probability p */
  chance(p: number): boolean;
  /** one item, optionally weighted */
  pick<T>(items: T[], weight?: (x: T) => number): T;
}

/** A stream bound to a state's counters. Draws advance only this stream's counter. */
export function stream(seed: number, name: string, counters: RngState): Rng {
  const next = () => { const n = counters[name] || 0; counters[name] = n + 1; return draw(seed, name, n); };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    chance: (p) => next() < p,
    pick: (items, weight) => {
      if (!weight) return items[Math.floor(next() * items.length)];
      const w = items.map((x) => Math.max(0, weight(x))), tot = w.reduce((a, b) => a + b, 0);
      let x = next() * tot;
      for (let i = 0; i < items.length; i++) { x -= w[i]; if (x <= 0) return items[i]; }
      return items[items.length - 1];
    },
  };
}
