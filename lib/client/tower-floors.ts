/*
 * The tower's floors in the 3D city: every plan the founder picks after HQ level 7 (lib/engine/tower.ts) is a floor you
 * can recognise from the street, in the order it was built.
 *
 * Until December 2026 a floor only made the glass box a little taller, so a research floor, an open deck and a tenant
 * floor all looked the same and the choice seemed to do nothing.
 *
 * Pure drawing: game-ui.ts hands over its own box / cyl / sign helpers. The newest floors get their full detail; the
 * ones below keep their shape and colour and lose the small parts, so a sixty-floor tower stays cheap to draw.
 */
import type { FloorKind } from '../engine/tower.ts';

type Kit = {
  box: (w: number, h: number, d: number, c: any, x?: number, y?: number, z?: number, cast?: boolean) => any;
  cyl: (rt: number, rb: number, h: number, c: any, x?: number, y?: number, z?: number, seg?: number) => any;
  sign: (text: string, bg: string, fg: string, w: number, h: number) => any;
  /** a material that glows a little, shared between floors */
  glow: (colour: number) => any;
};
/** body: the walls; trim: the band that names the floor from far away; w: how wide it stands (the shaft is 1.46) */
type Look = { body: number; trim: number; w: number; sign: string; bg: string; fg: string };
export const LOOKS: Record<FloorKind, Look> = {
  lab: { body: 0x2b2350, trim: 0xa06bff, w: 1.56, sign: 'LAB', bg: '#2b2350', fg: '#d9c6ff' },
  care: { body: 0x1c8c86, trim: 0x7df0de, w: 1.62, sign: 'HELP', bg: '#0f5f5b', fg: '#e2fffa' },
  line: { body: 0x18222f, trim: 0x46b4ff, w: 1.58, sign: 'CONTROL', bg: '#10202f', fg: '#9fdcff' },
  school: { body: 0xb9573a, trim: 0xf6e2b8, w: 1.62, sign: 'SCHOOL', bg: '#7c3420', fg: '#fff0cf' },
  deck: { body: 0x4f8a52, trim: 0xf3ead6, w: 1.98, sign: 'DECK', bg: '#2f6335', fg: '#f4ffe9' },
  rent: { body: 0xe9b44c, trim: 0xf4efe4, w: 1.6, sign: 'TO LET', bg: '#e8504a', fg: '#ffffff' },
  desks: { body: 0xf0d9a8, trim: 0x3f7fd0, w: 1.6, sign: 'TEAM', bg: '#2d5fa3', fg: '#ffffff' },
};
/** how many floors, counted from the top, keep their small parts */
export const DETAILED = 8, DETAILED_PHONE = 5;

const SIDES: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]];

/** Adds every floor to `g`, from height `y0` up, each `fh` tall. */
export function towerFloors(g: any, kinds: FloorKind[], y0: number, fh: number, kit: Kit, phone = false) {
  const from = kinds.length - (phone ? DETAILED_PHONE : DETAILED);
  kinds.forEach((k, i) => {
    /* a save from a newer or older game may hold a floor this one does not know: draw it as desks, never crash */
    floor(g, LOOKS[k] ? k : 'desks', y0 + i * fh, fh, kit, i >= from, i);
  });
}

function floor(g: any, k: FloorKind, y: number, fh: number, kit: Kit, full: boolean, n: number) {
  const { box, cyl, sign, glow } = kit, L = LOOKS[k], half = L.w / 2, slab = Math.min(0.06, fh * 0.16), room = fh - slab, mid = y + slab + room / 2;
  /* a part on each of the four walls: `along` runs across the wall, `out` stands off it */
  const wall = (w: number, h: number, d: number, c: any, along: number, py: number, out = 0) => {
    for (const [sx, sz] of SIDES) g.add(sz ? box(w, h, d, c, along * sz, py, sz * (half + out), false) : box(d, h, w, c, sx * (half + out), py, -along * sx, false));
  };
  g.add(box(L.w + 0.1, slab, L.w + 0.1, L.trim, 0, y + slab / 2, 0));

  if (k === 'deck') {
    /* no walls: a lift core, a garden, a rail, and people at the edge */
    g.add(box(0.62, room, 0.62, 0x8fa9b8, 0, mid, 0));
    for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) g.add(box(0.07, room, 0.07, L.trim, x, mid, z, false));
    g.add(box(L.w - 0.1, 0.02, L.w - 0.1, L.body, 0, y + slab + 0.01, 0, false));
    wall(L.w, 0.025, 0.025, L.trim, 0, y + slab + room * 0.34);
    if (full) {
      for (const [x, z] of [[-0.78, 0.74], [0.78, 0.3], [0.74, -0.78], [-0.8, -0.4]]) g.add(cyl(0.02, 0.09, room * 0.55, 0x3f9a4c, x, y + slab + room * 0.28, z, 7));
      [0xe8504a, 0x3f7fd0, 0xf2c14e].forEach((c, i) => g.add(cyl(0.03, 0.045, room * 0.42, c, -0.35 + i * 0.33, y + slab + room * 0.21, 0.84, 7)));
    }
  } else {
    g.add(box(L.w, room, L.w, L.body, 0, mid, 0));
    if (k === 'lab') {
      /* doors shut: no windows, one thin line of light, and pipes nobody explains */
      wall(L.w * 0.86, room * 0.12, 0.02, glow(L.trim), 0, y + slab + room * 0.78, 0.008);
      if (full) for (const z of [-0.5, -0.3, 0.3, 0.5]) for (const s of [-1, 1]) g.add(cyl(0.035, 0.035, room, 0x8d84b8, s * (half + 0.04), mid, z, 8));
    } else if (k === 'care') {
      /* one long lit window all the way round, and speech bubbles at the corners */
      wall(L.w * 0.9, room * 0.46, 0.02, glow(0xfff0c4), 0, mid, 0.008);
      if (full) for (const [x, z] of [[half, half], [-half, half], [half, -half]]) { g.add(box(0.26, room * 0.5, 0.26, 0xffffff, x, mid + room * 0.08, z)); g.add(box(0.09, room * 0.16, 0.09, 0xffffff, x, mid - room * 0.24, z, false)); }
    } else if (k === 'line') {
      /* the wall of screens */
      const c = [0x46b4ff, 0x5ee08a, 0xffb347, 0x46b4ff, 0xff6b6b];
      if (full) for (let i = 0; i < 5; i++) wall(0.22, room * 0.5, 0.02, glow(c[(i + n) % 5]), -0.56 + i * 0.28, mid, 0.008);
      else wall(L.w * 0.84, room * 0.42, 0.02, glow(0x46b4ff), 0, mid, 0.008);
    } else if (k === 'school') {
      /* brick, with tall windows between cream pillars */
      wall(L.w * 0.86, room * 0.5, 0.012, glow(0xffdf9a), 0, mid, 0.004);
      for (const a of full ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.7, 0.7]) wall(0.09, room, 0.05, L.trim, a, mid, 0.015);
    } else if (k === 'rent') {
      /* four tenants, four front doors, nothing matches */
      const c = [0xe8504a, 0x3aa6a0, 0x7a5cc9, 0xf0f0ea];
      SIDES.forEach(([sx, sz], i) => {
        const col = c[(i + n) % 4];
        for (const s of [-1, 1]) {
          const cc = s > 0 ? col : c[(i + n + 2) % 4];
          g.add(sz ? box(half * 0.94, room * 0.9, 0.03, cc, (s * half) / 2, mid, sz * half, false) : box(0.03, room * 0.9, half * 0.94, cc, sx * half, mid, (s * half) / 2, false));
        }
      });
      if (full) for (const a of [-0.55, -0.22, 0.22, 0.55]) wall(0.2, room * 0.34, 0.02, glow(0xffe6ae), a, mid, 0.022);
    } else {
      /* team floor: big daylight windows and a planted balcony */
      wall(L.w * 0.9, room * 0.62, 0.02, glow(0xbfe4ff), 0, mid + room * 0.06, 0.008);
      if (full) {
        g.add(box(L.w * 0.96, 0.03, 0.2, L.trim, 0, y + slab + 0.015, half + 0.1));
        for (const x of [-0.6, -0.3, 0.3, 0.6]) g.add(box(0.2, room * 0.24, 0.09, 0x4c9a55, x, y + slab + room * 0.14, half + 0.15, false));
      }
    }
  }
  /* its name, on the front and on the back so it reads after the camera turns */
  if (full) {
    const h = Math.min(0.24, room * 0.56);
    for (const s of [1, -1]) {
      const b = sign(L.sign, L.bg, L.fg, h * 2.6, h);
      b.position.set(0, mid, s * (half + (k === 'deck' ? 0.03 : k === 'desks' ? 0.21 : 0.05)));
      if (s < 0) b.rotation.y = Math.PI;
      g.add(b);
    }
  }
}
