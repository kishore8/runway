/*
 * Your land: it starts as an 8×8 plot and can be bought out in steps. Buildings take every other square,
 * filled from the centre outwards, so a bigger plot means room for more buildings.
 */
export const LAND = [
  { size: 8, cost: 0, minutes: 0 },
  { size: 12, cost: 300000, minutes: 60 }, // the empty plot next door
  { size: 16, cost: 1200000, minutes: 120 },
  { size: 20, cost: 4000000, minutes: 240 },
  { size: 24, cost: 15000000, minutes: 480 },
  { size: 30, cost: 50000000, minutes: 720 }, // a campus
];
export const landStep = (size: number) => Math.max(0, LAND.findIndex((l) => l.size === size));

/** Building spots for a plot of this size, nearest the centre first (the path down the middle stays clear). */
export function plots(size: number): [number, number][] {
  const out: [number, number][] = [];
  const mid = size / 2 - 0.5;
  for (let x = 0; x < size; x += 2) for (let y = 0; y < size; y += 2) if (Math.abs(x + 0.5 - size / 2) > 1) out.push([x, y]);
  return out.sort((a, b) => Math.hypot(a[0] - mid, a[1] - mid) - Math.hypot(b[0] - mid, b[1] - mid));
}
