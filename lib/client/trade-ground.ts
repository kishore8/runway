/*
 * The open ground of a campus, by industry. Every campus had the same ten garden plots whatever the company made. The
 * open plots nearest headquarters now belong to the trade: riders and loading bays for quick commerce, drying beds and a
 * roastery's silos for coffee, a running track for shoes. Further out it is the city's own gardens, as before.
 *
 * Only open ground: the plots, their numbers and what can be built on them are untouched, and a company that builds on
 * one of these simply builds on it. Shapes only, pushed into the same two batches as the gardens (plazas.ts), so it
 * adds no draw calls. tests/trade-ground.test.ts
 */
export type Yard =
  | 'riders'
  | 'bays'
  | 'crates'
  | 'masts'
  | 'deck'
  | 'kiosks'
  | 'board'
  | 'amphi'
  | 'shelves'
  | 'kitchen'
  | 'tables'
  | 'rig'
  | 'chairs'
  | 'silos'
  | 'glass'
  | 'drying'
  | 'track'
  | 'press';

/** Three of its own for each industry, nearest headquarters first. */
export const YARDS: Record<string, Yard[]> = {
  qcom: ['riders', 'bays', 'crates'],
  upi: ['kiosks', 'masts', 'deck'],
  saas: ['deck', 'board', 'masts'],
  edtech: ['amphi', 'shelves', 'board'],
  food: ['tables', 'kitchen', 'crates'],
  razor: ['chairs', 'rig', 'press'],
  chips: ['silos', 'kitchen', 'bays'],
  skincare: ['glass', 'press', 'tables'],
  coffee: ['drying', 'silos', 'tables'],
  shoes: ['track', 'rig', 'bays'],
};
/** The ground under them: tarmac, boards, tiles or earth. */
const GROUND: Record<Yard, number> = {
  riders: 0x66727f,
  bays: 0x66727f,
  crates: 0x8b8f8c,
  masts: 0x9aa4ad,
  deck: 0xc4915f,
  kiosks: 0xd8cdbb,
  board: 0xc4915f,
  amphi: 0xa9b790,
  shelves: 0xd8cdbb,
  kitchen: 0x85a070,
  tables: 0xd9bfa0,
  rig: 0x9aa4ad,
  chairs: 0xe3dccf,
  silos: 0x9a8f80,
  glass: 0x8fb08c,
  drying: 0xb58a5e,
  track: 0x7fa37a,
  press: 0x9aa4ad,
};
type Box = (dx: number, y: number, dz: number, w: number, h: number, d: number, c: number) => void;
/** A soft round shape: a head, a bush, a heap. */
type Blob = (dx: number, y: number, dz: number, w: number, h: number, d: number, c: number) => void;

export function yard(kind: Yard, b: Box, o: Blob, paint: number, bloom: number) {
  const ink = 0x30445e,
    cream = 0xffedcb,
    steel = 0xb5c5d0,
    wood = 0xb6784c,
    white = 0xf4f1e8,
    card = 0xd89454,
    leaf = 0x3e785c;
  b(0, 0.26, 0, 2.14, 0.06, 2.14, GROUND[kind]);
  if (kind === 'riders') {
    // two ranks of scooters with a box on the back, each in its own painted space
    for (let i = -2; i <= 2; i++) b(i * 0.42 + 0.21, 0.3, 0, 0.03, 0.015, 1.9, white);
    for (const z of [-0.55, 0.55])
      for (let i = -2; i <= 1; i++) {
        const x = i * 0.42 + 0.42;
        if (i === 1 && z > 0) continue; // one is out on a delivery
        b(x, 0.42, z, 0.1, 0.16, 0.5, ink);
        b(x, 0.56, z + 0.2, 0.06, 0.24, 0.05, ink);
        b(x, 0.68, z + 0.2, 0.24, 0.04, 0.04, steel);
        b(x, 0.64, z - 0.14, 0.24, 0.24, 0.24, paint);
      }
  } else if (kind === 'bays') {
    for (let i = -1; i <= 2; i++) b(i * 0.7 - 0.35, 0.3, 0.2, 0.04, 0.015, 1.5, 0xffc64a);
    b(0, 0.46, -0.84, 2.0, 0.34, 0.34, 0xa4a9a8);
    for (const x of [-0.7, 0, 0.7]) b(x, 0.5, -0.66, 0.5, 0.2, 0.05, ink);
    b(-0.7, 0.66, 0.16, 0.52, 0.56, 0.86, white);
    b(-0.7, 0.58, 0.74, 0.5, 0.42, 0.28, paint);
    b(-0.7, 0.7, 0.885, 0.42, 0.14, 0.02, ink);
    for (const [x, y] of [
      [0.7, 0.4],
      [0.7, 0.6],
    ])
      b(x, y, 0.4, 0.44, 0.18, 0.44, card);
    for (const x of [-0.35, 0.35]) b(x, 0.44, -0.58, 0.07, 0.3, 0.07, 0xffc64a);
  } else if (kind === 'crates') {
    for (const [x, z, n] of [
      [-0.6, -0.55, 3],
      [0, -0.55, 2],
      [0.6, -0.55, 3],
      [-0.6, 0.15, 2],
      [0.6, 0.2, 1],
    ] as const) {
      b(x, 0.32, z, 0.52, 0.05, 0.52, wood);
      for (let k = 0; k < n; k++) b(x, 0.45 + k * 0.22, z, 0.46, 0.2, 0.46, k % 2 ? paint : 0x4f9f77);
    }
    b(0.05, 0.5, 0.66, 0.3, 0.3, 0.5, 0xffb33c);
    b(0.05, 0.8, 0.56, 0.28, 0.32, 0.05, ink);
    b(-0.24, 0.34, 0.66, 0.34, 0.04, 0.26, steel);
  } else if (kind === 'masts') {
    for (const [x, h] of [
      [-0.6, 1.7],
      [0.55, 1.25],
    ] as const) {
      b(x, 0.3 + h / 2, -0.5, 0.07, h, 0.07, steel);
      for (let k = 1; k <= 3; k++) b(x, 0.3 + (h * k) / 3.4, -0.5, 0.42 - k * 0.07, 0.035, 0.035, steel);
      o(x, 0.38 + h, -0.5, 0.07, 0.07, 0.07, 0xff6a55);
    }
    for (let i = -2; i <= 2; i++) {
      b(i * 0.38, 0.62, 0.4, 0.32, 0.7, 0.42, ink);
      b(i * 0.38, 0.8, 0.615, 0.2, 0.03, 0.01, i % 2 ? 0x77e0b4 : 0x6fc7ff);
      b(i * 0.38, 0.7, 0.615, 0.2, 0.03, 0.01, 0x6fc7ff);
    }
    b(0, 1.02, 0.4, 1.9, 0.06, 0.2, 0xffb33c);
  } else if (kind === 'deck') {
    for (let i = -4; i <= 4; i++) b(i * 0.235, 0.295, 0, 0.21, 0.02, 2.06, i % 2 ? 0xcf9c69 : 0xbd8956);
    for (const z of [-0.5, 0.5]) {
      b(0, 0.56, z, 1.5, 0.05, 0.42, cream);
      for (const x of [-0.66, 0.66]) b(x, 0.42, z, 0.05, 0.26, 0.34, ink);
      for (const x of [-0.45, 0.05, 0.5]) {
        b(x, 0.595, z, 0.2, 0.02, 0.15, steel);
        b(x, 0.67, z - 0.08, 0.2, 0.14, 0.02, ink);
        b(x, 0.4, z + 0.34, 0.2, 0.18, 0.2, paint);
      }
    }
    b(0, 0.95, 0, 0.05, 1.3, 0.05, ink);
    b(0, 1.6, 0, 1.3, 0.06, 1.3, paint);
    b(0, 1.68, 0, 0.7, 0.07, 0.7, cream);
  } else if (kind === 'kiosks') {
    for (const [x, z] of [
      [-0.62, -0.5],
      [0.62, -0.5],
      [-0.62, 0.45],
      [0.62, 0.45],
    ] as const) {
      b(x, 0.55, z, 0.5, 0.5, 0.36, white);
      b(x, 0.98, z + 0.06, 0.6, 0.05, 0.52, paint);
      for (const s of [-0.22, 0.22]) b(x + s, 0.84, z + 0.1, 0.03, 0.3, 0.03, ink);
      // the square code everybody points a phone at
      b(x, 0.6, z + 0.19, 0.24, 0.24, 0.01, ink);
      for (const [u, v] of [
        [-0.07, 0.07],
        [0.07, 0.07],
        [-0.07, -0.07],
      ])
        b(x + u, 0.6 + v, z + 0.2, 0.06, 0.06, 0.01, white);
    }
    b(0, 0.3, 0, 0.3, 0.02, 2, white);
  } else if (kind === 'board') {
    b(0, 0.98, -0.72, 1.7, 0.94, 0.06, white);
    b(0, 0.98, -0.755, 1.8, 1.04, 0.04, ink);
    for (const x of [-0.75, 0.75]) b(x, 0.5, -0.74, 0.06, 0.5, 0.06, ink);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        if ((i * 3 + j) % 4)
          b(-0.6 + i * 0.4, 1.24 - j * 0.26, -0.68, 0.22, 0.17, 0.015, [0xffd35c, 0x7fd0f2, 0xf7a1b5][(i + j) % 3]);
    for (const [x, z] of [
      [-0.55, 0.1],
      [0.15, 0.3],
      [0.65, -0.05],
      [-0.25, 0.7],
    ] as const)
      o(x, 0.4, z, 0.2, 0.15, 0.2, [paint, bloom, 0x4f9f77, ink][Math.abs(Math.round(x * 4)) % 4]);
  } else if (kind === 'amphi') {
    for (let r = 0; r < 3; r++)
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.34,
          d = 0.55 + r * 0.33;
        b(Math.sin(a) * d, 0.34 + r * 0.1, -0.35 + Math.cos(a) * d, 0.25, 0.12 + r * 0.2, 0.22, r % 2 ? cream : wood);
      }
    b(0, 0.96, -0.9, 1.1, 0.7, 0.05, 0x2f6b53);
    b(0, 0.96, -0.925, 1.2, 0.8, 0.03, wood);
    b(-0.2, 1.06, -0.87, 0.4, 0.03, 0.01, white);
    b(-0.1, 0.94, -0.87, 0.6, 0.03, 0.01, white);
  } else if (kind === 'shelves') {
    for (const z of [-0.6, 0.1]) {
      b(0, 0.72, z, 1.7, 0.86, 0.06, wood);
      for (let k = 0; k < 3; k++) {
        b(0, 0.38 + k * 0.28, z + 0.12, 1.7, 0.03, 0.24, wood);
        for (let i = -6; i <= 6; i++)
          if ((i + k) % 5)
            b(
              i * 0.125,
              0.49 + k * 0.28,
              z + 0.12,
              0.09,
              0.17 + ((i * i + k) % 3) * 0.02,
              0.17,
              [paint, 0x4f7fae, 0xf0c15c, 0x5f9f7b, bloom][Math.abs(i * 2 + k) % 5],
            );
      }
    }
    b(0, 0.42, 0.76, 1.2, 0.08, 0.3, cream);
    for (const x of [-0.5, 0.5]) b(x, 0.34, 0.76, 0.06, 0.12, 0.26, ink);
  } else if (kind === 'kitchen') {
    for (let i = -1; i <= 1; i++) {
      b(i * 0.62, 0.36, 0.3, 0.46, 0.16, 1.2, wood);
      for (let j = -2; j <= 2; j++)
        o(i * 0.62, 0.5, 0.3 + j * 0.24, 0.15, 0.14, 0.13, [0x5c9a4c, 0xd9533b, 0x88b04b][i + 1]);
    }
    b(0.1, 0.55, -0.72, 0.8, 0.5, 0.5, 0xb9624a);
    o(0.1, 0.82, -0.72, 0.42, 0.28, 0.27, 0xc9765b);
    b(0.1, 0.56, -0.46, 0.3, 0.2, 0.03, 0x2b2320);
    b(0.1, 0.5, -0.445, 0.22, 0.07, 0.02, 0xff9a3c);
    b(0.34, 1.2, -0.8, 0.12, 0.46, 0.12, 0x8a4a38);
  } else if (kind === 'tables') {
    for (const [x, z, c] of [
      [-0.55, -0.5, paint],
      [0.55, -0.45, cream],
      [-0.5, 0.55, bloom],
      [0.58, 0.55, paint],
    ] as const) {
      b(x, 0.8, z, 0.04, 1, 0.04, ink);
      b(x, 0.56, z, 0.44, 0.05, 0.44, white);
      o(x, 1.3, z, 0.46, 0.13, 0.46, c);
      for (const s of [-1, 1]) b(x + s * 0.34, 0.4, z, 0.16, 0.22, 0.2, ink);
    }
  } else if (kind === 'rig') {
    for (const x of [-0.8, 0.8]) for (const z of [-0.55, 0.55]) b(x, 0.95, z, 0.09, 1.35, 0.09, 0xffb33c);
    for (const z of [-0.55, 0.55]) b(0, 1.6, z, 1.7, 0.1, 0.1, 0xffb33c);
    b(0.15, 1.6, 0, 0.14, 0.12, 1.2, ink);
    b(0.15, 1.25, 0, 0.05, 0.6, 0.05, steel);
    b(0.15, 0.92, 0, 0.3, 0.14, 0.3, paint);
    b(0, 0.48, 0, 1.2, 0.36, 0.7, 0x5b6e80);
    b(0.1, 0.69, 0, 0.5, 0.06, 0.34, steel);
    b(-0.45, 0.78, 0.2, 0.22, 0.26, 0.05, 0x77e0b4);
  } else if (kind === 'chairs') {
    b(0, 0.98, -0.84, 1.9, 0.9, 0.05, white);
    for (const x of [-0.6, 0, 0.6]) {
      b(x, 1.02, -0.8, 0.42, 0.62, 0.02, 0x9fd3e6);
      b(x, 0.38, -0.05, 0.12, 0.18, 0.12, steel);
      b(x, 0.52, -0.05, 0.38, 0.1, 0.38, ink);
      b(x, 0.76, 0.14, 0.36, 0.42, 0.08, ink);
      o(x, 1.0, 0.14, 0.12, 0.08, 0.07, paint);
    }
    b(0.88, 0.8, 0.74, 0.14, 0.9, 0.14, white);
    for (let k = 0; k < 4; k++) b(0.88, 0.5 + k * 0.22, 0.74, 0.15, 0.08, 0.15, k % 2 ? 0xd8434a : 0x3d6fb5);
  } else if (kind === 'silos') {
    for (const [x, h] of [
      [-0.55, 1.5],
      [0.15, 1.2],
    ] as const) {
      b(x, 0.35 + h / 2, -0.35, 0.44, h, 0.58, steel);
      b(x, 0.35 + h / 2, -0.35, 0.58, h, 0.44, 0xa7b8c4);
      o(x, 0.38 + h, -0.35, 0.33, 0.2, 0.33, 0xd6e0e6);
      b(x, 0.35 + h * 0.6, -0.35, 0.6, 0.06, 0.6, paint);
    }
    b(0.62, 0.8, -0.35, 0.5, 0.07, 0.07, 0xffb33c);
    b(0.85, 0.56, -0.35, 0.07, 0.5, 0.07, 0xffb33c);
    for (const [x, z] of [
      [-0.6, 0.55],
      [-0.2, 0.62],
      [0.55, 0.45],
    ] as const) {
      o(x, 0.42, z, 0.2, 0.15, 0.17, 0xc8a878);
    }
    o(-0.4, 0.62, 0.58, 0.19, 0.14, 0.16, 0xc8a878);
  } else if (kind === 'glass') {
    for (let i = -2; i <= 2; i++) {
      const z = i * 0.42;
      for (const s of [-1, 1]) {
        b(s * 0.72, 0.62, z, 0.05, 0.66, 0.05, white);
        b(s * 0.38, 1.06, z, 0.72, 0.04, 0.05, white);
      }
    }
    for (const s of [-1, 1]) b(s * 0.72, 0.62, 0, 0.02, 0.6, 1.7, 0xbfe6e0);
    b(0, 1.1, 0, 1.5, 0.03, 1.72, 0xbfe6e0);
    for (const x of [-0.4, 0.4]) {
      b(x, 0.36, 0, 0.42, 0.16, 1.5, wood);
      for (let j = -2; j <= 2; j++) {
        o(x, 0.52, j * 0.3, 0.15, 0.16, 0.13, leaf);
        o(x + 0.05, 0.64, j * 0.3, 0.07, 0.06, 0.07, j % 2 ? bloom : 0xf6d8ef);
      }
    }
  } else if (kind === 'drying') {
    // the coffee lies out in the sun in beds, lighter as it dries
    for (let i = -1; i <= 1; i++) {
      b(i * 0.64, 0.42, 0, 0.52, 0.04, 1.86, wood);
      for (const z of [-0.8, 0.8]) for (const s of [-0.2, 0.2]) b(i * 0.64 + s, 0.34, z, 0.04, 0.14, 0.04, wood);
      b(i * 0.64, 0.455, 0, 0.45, 0.04, 1.76, [0xb2382f, 0xc98b4e, 0xe3cf9c][i + 1]);
      for (let j = -3; j <= 3; j++)
        b(i * 0.64, 0.482, j * 0.25, 0.45, 0.012, 0.03, [0x962c25, 0xb0763f, 0xccb684][i + 1]);
    }
    b(0.32, 0.66, 0.2, 0.03, 0.03, 1.1, 0xe5c79b);
    b(0.32, 0.66, -0.36, 0.26, 0.05, 0.04, 0xe5c79b);
  } else if (kind === 'track') {
    for (const [d, c] of [
      [1.02, 0xc8553d],
      [0.8, white],
      [0.77, 0xc8553d],
      [0.56, 0x7fa37a],
    ] as const)
      b(0, 0.3 + (1.02 - d) * 0.02, 0, d * 2, 0.02, d * 2, c);
    b(-0.9, 0.325, 0.2, 0.26, 0.012, 0.05, white);
    b(0.9, 0.325, -0.2, 0.26, 0.012, 0.05, white);
    for (let i = -1; i <= 1; i++) {
      b(i * 0.3, 0.5, -0.1, 0.03, 0.36, 0.03, steel);
      b(i * 0.3, 0.68, 0.05, 0.03, 0.03, 0.34, paint);
    }
    b(0, 0.42, 0.32, 0.8, 0.07, 0.18, wood);
  } else if (kind === 'press') {
    b(0, 0.44, 0, 1.8, 0.1, 0.5, ink);
    for (const x of [-0.8, 0, 0.8]) b(x, 0.35, 0, 0.08, 0.14, 0.44, steel);
    for (let i = -3; i <= 3; i++)
      if (i) {
        b(i * 0.26, 0.56, 0, 0.11, 0.16, 0.11, i < 0 ? white : paint);
        if (i > 0) b(i * 0.26, 0.67, 0, 0.07, 0.06, 0.07, ink);
      }
    for (const z of [-0.34, 0.34]) b(0, 0.8, z, 0.3, 1, 0.1, 0x5b6e80);
    b(0, 1.3, 0, 0.42, 0.18, 0.84, 0xffb33c);
    b(0, 1.02, 0, 0.12, 0.5, 0.12, steel);
    for (const x of [-0.7, -0.3, 0.5]) b(x, 0.42, 0.78, 0.34, 0.26, 0.3, card);
  }
}

/* ---- an empty place ---- */
export type Gone = { n?: string; role?: string; mi?: number };
/** How long a place stays empty after somebody left, in months, unless the job is filled sooner. */
export const EMPTY = 6;
/** The jobs of the people who left lately and have not been replaced: one place for each, newest first, three at most. */
export function emptyPlaces(
  gone: Gone[] | undefined,
  people: { role?: string; mi?: number; gone?: any }[],
  month: number,
  roleOf: (name: string) => string,
): { role: string; n: string }[] {
  const out: { role: string; n: string }[] = [];
  for (const g of [...(gone || [])].reverse()) {
    const role = g.role ? roleOf(g.role) : '';
    if (!role || g.mi == null || month - g.mi >= EMPTY || month < g.mi) continue;
    if (people.some((p) => p.role === role && !p.gone && (p.mi ?? -1) >= g.mi!)) continue;
    if (!out.some((x) => x.role === role)) out.push({ role, n: g.n || '' });
    if (out.length === 3) break;
  }
  return out;
}
/** A desk put outside with the chair pushed in and a box on it: whose it was is on the people page. */
export function emptyDesk(b: Box, o: Blob) {
  b(0, 0.5, 0, 0.56, 0.05, 0.3, 0xb6784c);
  for (const x of [-0.24, 0.24]) b(x, 0.36, 0, 0.04, 0.26, 0.26, 0x30445e);
  b(0.1, 0.6, 0, 0.22, 0.16, 0.18, 0xd89454);
  o(0.1, 0.72, 0, 0.07, 0.09, 0.07, 0x3e785c);
  b(-0.14, 0.57, 0.04, 0.07, 0.09, 0.07, 0xf4f1e8);
  b(0, 0.42, 0.26, 0.2, 0.04, 0.2, 0x4d6076);
  b(0, 0.56, 0.35, 0.2, 0.26, 0.03, 0x4d6076);
  b(0, 0.33, 0.26, 0.04, 0.16, 0.04, 0x30445e);
}

/* ---- scaffolding round an upgrade ---- */
/** How many of its pieces stand when the work is `done` (0 to 1): up in the first half, down in the second. */
export const wrapped = (done: number, all: number): number => {
  const d = Math.max(0, Math.min(1, done));
  return Math.max(Math.round(all * 0.12), Math.round(all * Math.min(1, d < 0.5 ? d * 2.2 : (1 - d) * 2.2)));
};
