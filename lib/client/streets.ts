/*
 * The footpaths of the campus and the streets of the neighbourhood round it, as boxes to be drawn in one batch.
 *
 * One grid for both (lib/engine/campus-grid.ts). Inside, the lines between the blocks are for people: pale paving with a
 * row of trees, and two paths out to the avenue each way. Cars stay outside: the avenue goes on past its corners and the
 * town's streets run between its blocks. The owner, 2 January 2027: roads through the middle of the campus looked wrong.
 *
 * Numbers in, boxes out; no three.js here (tests/streets.test.ts).
 */
import { LINE, STREET, isStreet } from '../engine/campus-grid.ts';
/** x, y, z, width, height, depth, colour */
export type Box = [number, number, number, number, number, number, number];
export const ASPHALT = 0x59616c, PAINT = 0xd9d4c4, PAVING = 0xb0a48f, SOIL = 0x5d6b45, ZEBRA = 0xd8d2c4;
/** Half of a street's carriageway, and of the pavement beside it. */
export const HALF = 0.5, WALK = (STREET / 2 - HALF) / 2;
export type Plan = {
  /** the avenue round the campus: the middle of it */ R: number;
  /** rings of plots that are the company's: paths, trees and lamps between them */ owned: number;
  /** how far past the avenue the streets go on into the town; 0 where there is no town on the map */ out: number;
  /** ground nothing may cross: a monument, a landmark: middle and how far round it */ keep?: [number, number, number][];
  /** the colour of the grass on land that is not the company's yet */ lawn?: number;
};
/** The lines that are streets and reach the avenue, from the middle out: 1, 3, 5... on both sides. */
export function lines(R: number): number[] {
  const l: number[] = [];
  for (let j = 1; j * LINE < R - 1.9; j += 2) l.push(j, -j);
  return l.filter(isStreet);
}
export function streets(p: Plan): { boxes: Box[]; lamps: Box[]; leaves: Box[] } {
  const boxes: Box[] = [], lamps: Box[] = [], leaves: Box[] = [], all = lines(p.R), at = all.map((j) => j * LINE), edge = p.R - 1.42, /* to the far side of the path that goes round the company's land, where there is one */ own = Math.min(edge, (p.owned + 1) * LINE + (isStreet(p.owned + 1) ? STREET / 2 : 0));
  /* along: the strip runs along x when `across` is false */
  const put = (list: Box[], across: boolean, a: number, y: number, s: number, l: number, h: number, w: number, c: number) => list.push(across ? [s, y, a, w, h, l, c] : [a, y, s, l, h, w, c]);
  const blocked = (across: boolean, a: number, s: number, r: number) => (p.keep || []).some(([x, z, d]) => Math.hypot((across ? s : a) - x, (across ? a : s) - z) < d + r);
  const inner = at.filter((q) => Math.abs(q) < own).sort((x, y) => x - y);
  for (const across of [false, true]) {
    /* One of the two directions lies a hair lower, so a crossing does not flicker */
    const low = across ? 0 : 0.004;
    for (const s of inner) {
      put(boxes, across, 0, 0.222 + low, s, 2 * own, 0.03, STREET, PAVING);
      /* the two paths nearest the middle go on over the grass to the avenue, and over it */
      if (Math.abs(s) < 2 * LINE) for (const way of [-1, 1]) {
        if (edge - own > 0.1) put(boxes, across, (way * (own + edge)) / 2, 0.222 + low, s, edge - own, 0.03, 0.8, PAVING);
        for (let k = -3; k <= 3; k++) put(boxes, across, way * (p.R + k * 0.24), 0.2335, s, 0.11, 0.012, 0.8, ZEBRA);
      }
      /* a row of trees down the middle, two between every two crossings */
      const stops = [-own, ...inner, own];
      for (let i = 0; i + 1 < stops.length; i++) for (const f of [0.34, 0.66]) {
        const l = stops[i + 1] - stops[i], a = stops[i] + l * f, k = Math.abs(Math.round(a * 13 + s * 7 + (across ? 5 : 0))), big = 0.36 + (k % 4) * 0.035;
        if (l < 2) continue;
        put(boxes, across, a, 0.25, s, 0.46, 0.05, 0.46, SOIL);
        put(boxes, across, a, 0.56, s, 0.07, 0.62, 0.07, 0x634841);
        put(leaves, across, a, 0.98 + big * 0.3, s, big, big * 1.15, big, [0x397366, 0x4d8a5c, 0x5f9a58][k % 3]);
      }
    }
    /* the streets of the town begin on the far side of the avenue: a mouth in its pavement, and on between the blocks */
    if (p.out) for (const s of at) for (const way of [-1, 1]) {
      const a0 = p.R + 0.95, l = p.out - 0.95, mid = way * (a0 + l / 2);
      if ([0.1, 0.35, 0.6, 0.9].some((f) => blocked(across, way * (a0 + l * f), s, 0.7))) continue;
      put(boxes, across, mid, 0.2115 + low, s, l, 0.03, 2 * HALF, ASPHALT);
      put(boxes, across, way * (p.R + 1.23), 0.262, s, 0.6, 0.045, 2 * HALF, ASPHALT);
      for (let a = a0 + 1.5; a < a0 + l - 0.4; a += 1.05) put(boxes, across, way * a, 0.2335, s, 0.46, 0.006, 0.045, PAINT);
    }
    /* the avenue's own four sides go on past its corners: it is one street of the town, not a ring */
    if (p.out) for (const s of [-p.R, p.R]) for (const way of [-1, 1]) {
      const l = p.out - 0.95, mid = way * (p.R + 0.95 + l / 2);
      if (blocked(across, mid, s, 1.2)) continue;
      put(boxes, across, mid, 0.2135 + low, s, l, 0.03, 1.9, ASPHALT);
      for (let a = p.R + 2.2; a < p.R + p.out - 0.5; a += 1.34) put(boxes, across, way * a, 0.2355, s, 0.65, 0.006, 0.058, PAINT);
    }
  }
  /* a lamp where two paths meet */
  for (const x of inner) for (const z of inner) {
    const u = x + Math.sign(x) * (HALF + WALK), v = z + Math.sign(z) * (HALF + WALK);
    boxes.push([u, 0.72, v, 0.045, 0.95, 0.045, 0x354258], [u - Math.sign(x) * 0.13, 1.2, v, 0.3, 0.035, 0.05, 0x354258]);
    lamps.push([u - Math.sign(x) * 0.25, 1.17, v, 0.15, 0.035, 0.09, 0xfff0c8]);
  }
  /* the land that is not built on yet is one meadow, not a tray of squares. Last in the batch: what lies on it is already
     there, so a phone does not paint the ground first and then paint over it */
  if (p.lawn !== undefined) boxes.push([0, 0.198, 0, 2 * own, 0.03, 2 * own, PAVING], [0, 0.188, 0, 2 * edge, 0.03, 2 * edge, p.lawn]);
  return { boxes, lamps, leaves };
}
/** To one side of a path, past the trees: people keep to the side they are on, and walk down the middle between two buildings. */
export const aside = (line: number, side: number) => (isStreet(line) ? side * (HALF + WALK) : 0);
