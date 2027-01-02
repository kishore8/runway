/*
 * Where a plot stands on the campus, and where the streets run.
 *
 * The plots used to be one even board with a path between every two, and a single square road round all of them. Now they
 * stand in blocks of four with a street on every side of a block, the way a city is laid out, and the same grid goes on
 * past the campus into the neighbourhood (lib/client/streets.ts). Plot numbers mean what they always meant, so every
 * saved company keeps its buildings on its plots; only the ground between blocks is wider.
 *
 * Lines are numbered from the middle: line 0 runs through the headquarters block, odd lines are streets, and the other
 * even lines are the narrow way between two neighbours in a block. Lines are evenly spaced, so people can walk on any.
 *
 * Pure numbers. Used by the engine (sparks over a building) and by the 3D city.
 */
/** From one line to the next. */
export const LINE = 3.1;
/** From one building to its neighbour in the same block, and how wide a plot is. */
export const PITCH = 2.5, TILE = 2.3;
/** From plot edge to plot edge across a street. */
export const STREET = 2 * LINE - PITCH - TILE;
/** Is this line a street? */
export const isStreet = (line: number) => Math.abs(line) % 2 === 1;
/** The middle of a plot along one axis. `col` counts from the left edge of a grid `gw` wide. */
export function plotAt(col: number, gw: number): number {
  const c = col - gw / 2, right = c >= 0, j = right ? c : -c - 1,
    /* in a block the two plots lean on the line between them: an even one below it, an odd one above */
    x = j % 2 === 0 ? j * LINE + PITCH / 2 : (j + 1) * LINE - PITCH / 2;
  return right ? x : -x;
}
/** The outer edge of the plots of a ring (0 is the headquarters block). */
export const ringEdge = (ring: number) => plotAt(ring, 0) + TILE / 2;
