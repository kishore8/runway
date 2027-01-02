/*
 * The streets of the campus and of the neighbourhood round it, as boxes to be drawn in one batch.
 *
 * One grid for both: a street between every two blocks of the campus (lib/engine/campus-grid.ts), running out to the
 * avenue round it, over a crossing, and on between the first blocks of the city. So the campus is a few blocks of a
 * town and not an island with a road round it.
 *
 * Numbers in, boxes out; no three.js here (tests/streets.test.ts).
 */
import { LINE, STREET, isStreet } from '../engine/campus-grid.ts';
/** x, y, z, width, height, depth, colour */
export type Box = [number, number, number, number, number, number, number];
export const ASPHALT = 0x3b4350, KERB = 0xb9b6b2, PAINT = 0xd9d4c4, /** a zebra crossing: worn, so it does not shout from above */ ZEBRA = 0xa9aaa6;
/** Half of the carriageway, and of a pavement beside it. */
export const HALF = 0.5, WALK = (STREET / 2 - HALF) / 2;
export type Plan = {
  /** the avenue round the campus: the middle of it */ R: number;
  /** rings of plots that are the company's: their streets have pavements and lamps */ owned: number;
  /** how far past the avenue the streets go on into the town; 0 where there is no town on the map */ out: number;
  /** ground nothing may cross: a monument, a landmark: middle and how far round it */ keep?: [number, number, number][];
};
/** The lines that are streets and reach the avenue, from the middle out: 1, 3, 5... on both sides. */
export function lines(R: number): number[] {
  const l: number[] = [];
  for (let j = 1; j * LINE < R - 1.9; j += 2) l.push(j, -j);
  return l.filter(isStreet);
}
export function streets(p: Plan): { boxes: Box[]; lamps: Box[] } {
  const boxes: Box[] = [], lamps: Box[] = [], all = lines(p.R), at = all.map((j) => j * LINE), edge = p.R - 0.95, own = (p.owned + 1) * LINE;
  /* along: the street runs along x when `across` is false */
  const put = (list: Box[], across: boolean, a: number, y: number, s: number, l: number, h: number, w: number, c: number) => list.push(across ? [s, y, a, w, h, l, c] : [a, y, s, l, h, w, c]);
  const blocked = (across: boolean, a: number, s: number, r: number) => (p.keep || []).some(([x, z, d]) => Math.hypot((across ? s : a) - x, (across ? a : s) - z) < d + r);
  for (const across of [false, true]) for (const s of at) {
    /* the carriageway. One of the two directions lies a hair lower, so a crossing does not flicker */
    put(boxes, across, 0, across ? 0.2095 : 0.211, s, 2 * edge, 0.03, 2 * HALF, ASPHALT);
    /* a broken line down the middle, and nothing painted inside a crossing */
    for (let a = -edge + 0.9; a < edge - 0.5; a += 1.05) if (!at.some((q) => Math.abs(q - a) < 1.15)) put(boxes, across, a, 0.2275, s, 0.46, 0.006, 0.045, PAINT);
    /* pavements along the company's own blocks, broken at each crossing */
    const inner = [...at.filter((q) => Math.abs(q) < own + 0.1).sort((x, y) => x - y)], stops = [-own, ...inner.flatMap((q) => [q - STREET / 2, q + STREET / 2]), own];
    if (Math.abs(s) <= own + 0.1) for (let i = 0; i + 1 < stops.length; i += 2) {
      const l = stops[i + 1] - stops[i];
      if (l < 0.4) continue;
      for (const side of [-1, 1]) put(boxes, across, (stops[i] + stops[i + 1]) / 2, 0.232, s + side * (HALF + WALK), l, 0.05, 2 * WALK, KERB);
    }
    /* out past the avenue: a mouth in its pavement, a crossing for people, and the street goes on */
    for (const way of [-1, 1]) {
      put(boxes, across, way * (p.R - 1.19), 0.262, s, 0.5, 0.045, 2 * HALF, ASPHALT);
      for (let k = -2; k <= 2; k++) put(boxes, across, way * (p.R - 1.62), 0.2285, s + k * 0.19, 0.42, 0.006, 0.1, ZEBRA);
      if (!p.out) continue;
      const a0 = p.R + 0.95, l = p.out - 0.95, mid = way * (a0 + l / 2);
      if ([0.1, 0.35, 0.6, 0.9].some((f) => blocked(across, way * (a0 + l * f), s, 0.7))) continue;
      put(boxes, across, mid, across ? 0.2115 : 0.213, s, l, 0.03, 2 * HALF, ASPHALT);
      put(boxes, across, way * (p.R + 1.23), 0.262, s, 0.6, 0.045, 2 * HALF, ASPHALT);
      for (let a = a0 + 1.5; a < a0 + l - 0.4; a += 1.05) put(boxes, across, way * a, 0.2305, s, 0.46, 0.006, 0.045, PAINT);
    }
  }
  /* zebra crossings where people cross most, at the four corners of the headquarters block; a lamp at the corner of each crossing of the company's */
  for (const x of at) for (const z of at) {
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d > own + 0.1) continue;
    if (d < 2 * LINE) for (const way of [-1, 1]) for (let k = -2; k <= 2; k++) {
      boxes.push([x + way * 0.72, 0.2285, z + k * 0.19, 0.26, 0.006, 0.1, ZEBRA], [x + k * 0.19, 0.2285, z + way * 0.72, 0.1, 0.006, 0.26, ZEBRA]);
    }
    const u = x + Math.sign(x) * (HALF + WALK), v = z + Math.sign(z) * (HALF + WALK);
    boxes.push([u, 0.72, v, 0.045, 0.95, 0.045, 0x354258], [u - Math.sign(x) * 0.13, 1.2, v, 0.3, 0.035, 0.05, 0x354258]);
    lamps.push([u - Math.sign(x) * 0.25, 1.17, v, 0.15, 0.035, 0.09, 0xfff0c8]);
  }
  /* the avenue's own four sides go on past its corners: it is one street of the town, not a ring */
  if (p.out) for (const across of [false, true]) for (const s of [-p.R, p.R]) for (const way of [-1, 1]) {
    const l = p.out - 0.95, mid = way * (p.R + 0.95 + l / 2);
    if (blocked(across, mid, s, 1.2)) continue;
    put(boxes, across, mid, across ? 0.2125 : 0.214, s, l, 0.03, 1.9, ASPHALT);
    for (let a = p.R + 2.2; a < p.R + p.out - 0.5; a += 1.34) put(boxes, across, way * a, 0.2315, s, 0.65, 0.006, 0.058, PAINT);
  }
  return { boxes, lamps };
}
/** A car going round the block inside the campus: where it is at `p` (0 to 1) on a square of half-width `h`, keeping left. */
export function roundTheBlock(p: number, h: number): [number, number, number] {
  const r = 0.34, len = 2 * (h - r), arc = (Math.PI * r) / 2, q = (((p % 1) + 1) % 1) * 4, k = Math.floor(q), d = (q - k) * (len + arc), th = Math.max(0, (d - len) / r), a = (k * Math.PI) / 2,
    x = d < len ? d - (h - r) : h - r + r * Math.sin(th), z = h - r + r * Math.cos(th);
  return [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a), a + th];
}
/** The blocks that cars go round: the one street round headquarters, and a longer way once there is land for it. */
export const rounds = (owned: number): number[] => (owned >= 3 ? [1, 3] : [1]).map((j) => j * LINE + 0.24);
/** Off the middle of the street and on to the pavement: people keep to one side of a street, and walk down the middle between two buildings. */
export const aside = (line: number, side: number) => (isStreet(line) ? side * (HALF + WALK) : 0);
