/* ================================================================================================================
   BUILDING ICONS THAT LOOK LIKE THE BUILDINGS
   The list icon for every building used to be the same box in a different colour, so the grey box called "Payment
   desk" gave no hint that it was the purple PAY building in the city. These icons are drawn from the same parts the
   3D models are made of: the same sizes, positions and colours, seen from the front right.

   How it works: the functions below (box, rbox, cyl, signBoard...) take the same arguments as the 3D helpers in
   game-ui.ts, but only write down what they were asked for. `parts()` repeats each model with them, and the sector
   facility in facilities.ts is called as it is, with this kit in place of the 3D one. `draw()` then projects the
   parts and paints them back to front as one small SVG.

   KEEP IN STEP: when a model changes in mkBld / archBld / dispatchHub (game-ui.ts), change its copy in `parts()`.
   Small props that do not help at icon size (parked cars, scooters' wheels, tanks, blinking lights) are left out.

   No three.js and no DOM: this file is plain maths and strings, so it is tested in node.
   ================================================================================================================ */
import { facility } from './facilities.ts';

type Col = number | string;
type P3 = { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
const p3 = (x = 0, y = 0, z = 0): P3 => ({
  x,
  y,
  z,
  set(a, b, c) {
    this.x = a;
    this.y = b;
    this.z = c;
  },
});

/* ---------- colour: three.js mixes colours in linear light, so the same mix is done here ---------- */
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function rgb(c: Col): [number, number, number] {
  if (typeof c === 'string') {
    let h = c.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    c = parseInt(h, 16) || 0;
  }
  return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
}
const hex = (r: number, g: number, b: number) =>
  '#' +
  [r, g, b]
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** `c` moved `k` of the way to `o`, the way THREE.Color.lerp does it. */
export function mix(c: Col, o: Col, k: number): string {
  const a = rgb(c).map(lin),
    b = rgb(o).map(lin);
  return hex(srgb(a[0] + (b[0] - a[0]) * k), srgb(a[1] + (b[1] - a[1]) * k), srgb(a[2] + (b[2] - a[2]) * k));
}
const shade = (c: Col, k: number) => {
  const [r, g, b] = rgb(c);
  return hex(r * k, g * k, b * k);
};

/* ---------- the parts a model is made of ---------- */
type Surf = { c: Col; cols?: number; rows?: number; stripe?: boolean; glass?: number };
type Part = {
  k: 'box' | 'cyl' | 'sign' | 'dome' | 'ball' | 'pyr' | 'gable';
  w: number;
  h: number;
  d: number;
  rb?: number;
  s: Surf;
  text?: string;
  fg?: string;
  position: P3;
  rotation: { x: number; y: number; z: number };
  userData: any;
  rotateX(a: number): Part;
  rotateY(a: number): Part;
  rotateZ(a: number): Part;
};
type Grp = {
  g: true;
  kids: (Part | Grp)[];
  position: P3;
  rotation: { x: number; y: number; z: number };
  userData: any;
  add(...o: any[]): any;
  scale: any;
};
const surf = (c: any): Surf =>
  Array.isArray(c) ? surf(c[0]) : c && typeof c === 'object' && 'c' in c ? c : { c: c as Col };
function part(k: Part['k'], w: number, h: number, d: number, c: any, x = 0, y = 0, z = 0): Part {
  const o: Part = {
    k,
    w,
    h,
    d,
    s: surf(c),
    position: p3(x, y, z),
    rotation: { x: 0, y: 0, z: 0 },
    userData: {},
    rotateX(a) {
      o.rotation.x += a;
      return o;
    },
    rotateY(a) {
      o.rotation.y += a;
      return o;
    },
    rotateZ(a) {
      o.rotation.z += a;
      return o;
    },
  };
  return o;
}
function grp(): Grp {
  const o: Grp = {
    g: true,
    kids: [],
    position: p3(),
    rotation: { x: 0, y: 0, z: 0 },
    userData: {},
    scale: { set() {}, setScalar() {} },
    add(...xs: any[]) {
      for (const x of xs) if (x) o.kids.push(x);
      return xs[0];
    },
  };
  return o;
}
/* the same call shapes as the 3D helpers */
const box = (w: number, h: number, d: number, c: any, x = 0, y = 0, z = 0, _cast?: boolean) =>
  part('box', w, h, d, c, x, y, z);
const rbox = (w: number, h: number, d: number, c: any, x = 0, y = 0, z = 0, _r?: number) =>
  part('box', w, h, d, c, x, y, z);
const cyl = (rt: number, rb: number, h: number, c: any, x = 0, y = 0, z = 0, _seg?: number) => {
  const o = part('cyl', rt, h, rt, c, x, y, z);
  o.rb = rb;
  return o;
};
const signBoard = (text: string, bg: Col, fg: string, w: number, h: number) => {
  const o = part('sign', w, h, 0, bg);
  o.text = String(text || '');
  o.fg = fg;
  return o;
};
const dome = (r: number, c: Col, x: number, y: number, z: number, glass = 1) =>
  part('dome', r, r, r, { c, glass }, x, y, z);
const ball = (r: number, c: Col, x: number, y: number, z: number, glass = 1) =>
  part('ball', r, r, r, { c, glass }, x, y, z);
/** A four-sided roof (the 3D "hip") or, with a square base, an umbrella or spire. */
const pyr = (w: number, d: number, h: number, c: Col, x: number, y: number, z: number) =>
  part('pyr', w, h, d, c, x, y, z);
/** A triangular roof end facing the front, `d` deep. */
const gable = (w: number, h: number, d: number, c: Col, x: number, y: number, z: number) =>
  part('gable', w, h, d, c, x, y, z);
const facade = (cols: number, rows: number, frame: Col, _roof?: Col): Surf => ({
  c: frame,
  cols,
  rows: Math.max(1, rows),
});
const awning = (c: Col): Surf => ({ c, stripe: true });
const glass = (c: Col, k = 0.75): Surf => ({ c, glass: k });
function scooter(g: Grp, x: number, z: number, col: Col = 0xff7a1a, _ry = 0) {
  g.add(box(0.34, 0.14, 0.12, col, x, 0.29, z), box(0.16, 0.12, 0.14, 0xf2f2f2, x - 0.12, 0.43, z));
}
const chimney = (g: Grp, x: number, z: number, h: number, y = 0.12) =>
  g.add(cyl(0.09, 0.11, h, 0x9a8f80, x, y + h / 2, z));
const hip = (g: Grp, w: number, d: number, y: number, h: number, col: Col) => g.add(pyr(w, d, h, col, 0, y, 0));
const crossSign = (g: Grp, x: number, y: number, z: number, col: Col) =>
  g.add(box(0.36, 0.1, 0.04, col, x, y, z), box(0.1, 0.36, 0.04, col, x, y, z));
const pole = (g: Grp, x: number, y: number, z: number, h = 0.9) => g.add(box(0.03, h, 0.03, 0x888888, x, y + h / 2, z));

export type IconSpec = {
  /** building key: hq, lab, sales... */
  t: string;
  lvl: number;
  /** the building's two colours, as the 3D model gets them */
  a: Col;
  dk: Col;
  /** business family (software, food, brand...) and sector id */
  arch?: string;
  sector?: string;
  /** sells physical goods */
  goods?: boolean;
  /** an office in another city, not the main HQ */
  branch?: boolean;
  /** the company's colour, on the main HQ */
  brand?: Col;
  /** the word on the building's sign in this business */
  sign?: (t: string, d: string) => string;
  stall?: string;
};

/* ---------- the models, part for part ---------- */
export function parts(q: IconSpec): Grp {
  const g = grp(),
    t = q.t,
    l = Math.max(1, Math.min(9, q.lvl || 1)),
    a = q.a,
    dk = q.dk,
    ar = q.arch || 'software',
    SGN = q.sign || ((_t: string, d: string) => d),
    tint = (c: Col, k: number) => mix(c, 0xffffff, k);
  const sign = (text: string, bg: Col, w: number, h: number, x: number, y: number, z: number) => {
    const s = signBoard(text, bg, '#fff', w, h);
    s.position.set(x, y, z);
    g.add(s);
  };
  /* the plot's paving slab is left out: at icon size the building needs the room */

  if (t === 'farm' && facility(g, q.sector || '', l, { T: { Group: grp }, box, cyl, signBoard, scooter })) return g;
  if (q.sector === 'qcom' && (t === 'farm' || t === 'wh')) return hubParts(g, t === 'wh', l);

  /* --- business-family versions (archBld) --- */
  if (t === 'farm' && (ar === 'brand' || ar === 'hardware')) {
    const h = 0.55 + l * 0.14;
    g.add(box(1.95, h, 1.5, 0xb9b3a8, 0, 0.12 + h / 2, 0));
    for (let k = 0; k < 3; k++)
      g.add(box(0.66, 0.06, 1.52, 0x8f979c, -0.65 + k * 0.65, 0.12 + h + 0.16, 0).rotateZ(0.55));
    chimney(g, 0.75, -0.45, 0.9 + l * 0.12, 0.12 + h);
    g.add(box(0.6, 0.45, 0.05, 0x6f7780, -0.4, 0.35, 0.77));
    sign(SGN(t, 'FACTORY'), dk, 1, 0.24, 0.35, 0.12 + h - 0.18, 0.76);
    return g;
  }
  if (t === 'farm' && ar === 'food') {
    const h = 0.6 + l * 0.14;
    g.add(rbox(1.8, h, 1.4, 0xf1ece2, 0, 0.12 + h / 2, 0), box(1.82, 0.1, 1.42, 0xd9694a, 0, 0.12 + h, 0));
    chimney(g, -0.5, -0.3, 0.5, 0.12 + h);
    chimney(g, 0.1, -0.35, 0.6, 0.12 + h);
    chimney(g, 0.6, -0.3, 0.45, 0.12 + h);
    g.add(box(0.9, 0.5, 0.05, 0x3a4450, -0.35, 0.37, 0.71));
    g.add(box(1.2, 0.05, 0.35, awning('#d9694a'), -0.35, 0.68, 0.86).rotateX(0.25));
    sign(SGN(t, 'KITCHEN'), dk, 0.9, 0.24, 0.45, 0.12 + h - 0.2, 0.71);
    return g;
  }
  if (t === 'farm' && ar === 'marketplace') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.9, h, 1.5, mix(a, 0xffffff, 0.3), 0, 0.12 + h / 2, 0));
    for (let k = 0; k < 3; k++) g.add(box(0.5, 0.48, 0.04, 0x9aa3ad, -0.6 + k * 0.6, 0.37, 0.76));
    sign(SGN(t, 'STORE'), dk, 1.1, 0.24, 0, 0.12 + h - 0.15, 0.76);
    scooter(g, -0.6, 1.05, 0xff7a1a);
    scooter(g, -0.15, 1.08, 0x2fd17b);
    scooter(g, 0.35, 1.04, 0xffc928);
    return g;
  }
  if (t === 'farm' && ar === 'property') {
    const h = 0.9 + l * 0.25;
    g.add(
      box(1.3, h, 1.2, facade(4, Math.round(h / 0.35), '#9fd3ff'), 0, 0.12 + h / 2, 0),
      box(1.4, 0.06, 1.3, 0xffffff, 0, 0.12 + h, 0),
    );
    sign(SGN(t, 'LISTINGS'), dk, 1, 0.24, 0, 0.4, 0.62);
    return g;
  }
  if (t === 'wh' && ar === 'food') {
    const h = 0.6 + l * 0.1;
    g.add(rbox(1.9, h, 1.5, 0xf7f9fb, 0, 0.16 + h / 2, 0), box(1.92, 0.12, 1.52, 0x3d8bff, 0, 0.16 + h * 0.35, 0));
    for (let k = 0; k < 3; k++) g.add(cyl(0.2, 0.2, 0.14, 0xc9ced4, -0.6 + k * 0.6, 0.16 + h + 0.07, -0.2));
    g.add(box(0.5, 0.5, 0.05, 0xd5dbe1, 0.45, 0.41, 0.76));
    sign(SGN(t, 'COLD'), '#3d8bff', 0.8, 0.24, -0.45, 0.16 + h - 0.15, 0.76);
    return g;
  }
  if (t === 'wh' && ar === 'health') {
    const h = 0.6 + l * 0.12;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.16 + h / 2, 0), box(1.62, 0.08, 1.32, 0x2fd17b, 0, 0.16 + h, 0));
    g.add(box(1, 0.5, 0.05, 0x9fd3ff, 0, 0.41, 0.66));
    crossSign(g, 0, 0.16 + h + 0.3, 0.4, 0x2fd17b);
    sign(SGN(t, 'PHARMACY'), '#2fd17b', 1, 0.22, 0, 0.16 + h - 0.12, 0.66);
    return g;
  }
  if (t === 'wh' && (ar === 'software' || ar === 'property' || ar === 'fintech')) {
    const h = 0.7 + l * 0.18;
    g.add(rbox(1.6, h, 1.3, mix(a, 0x9fd3ff, 0.5), 0, 0.16 + h / 2, 0));
    for (let k = 1; k < Math.round(h / 0.3); k++) g.add(box(1.64, 0.03, 1.34, 0xffffff, 0, 0.16 + k * 0.3, 0));
    sign(SGN(t, 'OPS'), dk, 0.8, 0.22, 0.3, 0.4, 0.66);
    return g;
  }
  if (t === 'wh' && ar === 'edu') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.7, h, 1.2, 0xf2dfa8, 0, 0.16 + h / 2, 0));
    hip(g, 1.8, 1.3, 0.16 + h, 0.4, 0x3d8bff);
    for (let k = 0; k < 4; k++) g.add(box(0.25, 0.3, 0.04, 0x9fd3ff, -0.6 + k * 0.4, 0.16 + h * 0.6, 0.61));
    sign(SGN(t, 'CAMPUS'), dk, 0.8, 0.22, 0, 0.3, 0.62);
    return g;
  }
  if (t === 'hub' && ar === 'health') {
    const h = 0.8 + l * 0.2;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.16 + h / 2, 0), box(1.62, 0.1, 1.32, 0xe8504a, 0, 0.16 + h, 0));
    g.add(box(0.6, 0.55, 0.05, 0x9fd3ff, 0, 0.43, 0.66));
    crossSign(g, 0.5, 0.16 + h - 0.25, 0.67, 0xe8504a);
    g.add(rbox(0.6, 0.32, 0.3, 0xffffff, -0.55, 0.28, 1.05), box(0.62, 0.06, 0.32, 0xe8504a, -0.55, 0.3, 1.05));
    sign(SGN(t, 'CARE'), '#e8504a', 0.7, 0.22, -0.35, 0.16 + h - 0.25, 0.67);
    return g;
  }
  if (t === 'hub' && ar === 'marketplace') {
    g.add(box(1.8, 0.06, 1.3, 0x3a4450, 0, 0.95, 0));
    for (const [x, z] of [
      [-0.85, -0.6],
      [0.85, -0.6],
      [-0.85, 0.6],
      [0.85, 0.6],
    ])
      g.add(box(0.06, 0.85, 0.06, 0x6f7780, x, 0.55, z));
    g.add(rbox(0.8, 0.5, 0.6, mix(a, 0xffffff, 0.2), -0.4, 0.37, -0.3));
    for (let k = 0; k < 4; k++) scooter(g, -0.6 + k * 0.4, 0.45, [0xff7a1a, 0x2fd17b, 0xffc928, 0x3d8bff][k]);
    sign(SGN(t, 'RIDERS'), dk, 0.9, 0.24, 0, 0.85, 0.66);
    return g;
  }
  if (t === 'hub' && ar === 'hardware') {
    const h = 0.7 + l * 0.15;
    g.add(box(1.8, h, 1.3, 0xd5dbe1, 0, 0.16 + h / 2, 0));
    for (let k = 0; k < 2; k++) g.add(box(0.7, 0.6, 0.04, 0x6f7780, -0.45 + k * 0.9, 0.46, 0.66));
    sign(SGN(t, 'SERVICE'), dk, 1, 0.24, 0, 0.16 + h - 0.14, 0.66);
    return g;
  }
  if (t === 'lab' && ar === 'food') {
    const h = 0.55 + l * 0.15;
    g.add(rbox(1.6, h, 1.3, 0xfff8ee, 0, 0.12 + h / 2, 0), box(1.2, 0.4, 0.05, 0x9fd3ff, 0, 0.42, 0.66));
    chimney(g, 0.5, -0.3, 0.5, 0.12 + h);
    g.add(
      cyl(0.28, 0.22, 0.18, 0xffffff, -0.3, 0.12 + h + 0.09, -0.1),
      ball(0.3, 0xffffff, -0.3, 0.12 + h + 0.3, -0.1),
    );
    sign(SGN(t, 'TEST KITCHEN'), dk, 1.1, 0.22, 0, 0.12 + h - 0.15, 0.66);
    return g;
  }
  if (t === 'lab' && ar === 'brand') {
    const h = 0.6 + l * 0.2;
    g.add(box(1.6, h, 1.3, 0xffffff, 0, 0.12 + h / 2, 0));
    [0xff7ac0, 0xffc928, 0x3d8bff, 0x2fd17b].forEach((c, k) =>
      g.add(box(0.38, h * 0.8, 0.04, c, -0.57 + k * 0.38, 0.12 + h / 2, 0.66)),
    );
    sign(SGN(t, 'DESIGN'), dk, 0.9, 0.22, 0, 0.12 + h + 0.15, 0.5);
    return g;
  }
  if (t === 'lab' && ar === 'edu') {
    const h = 0.6 + l * 0.2;
    g.add(rbox(1.5, h, 1.3, 0x2a3440, 0, 0.12 + h / 2, 0));
    g.add(
      rbox(0.5, 0.3, 0.3, 0x1c1c1c, 0, 0.12 + h + 0.25, 0),
      box(0.25, 0.24, 0.24, 0x000333, 0.35, 0.12 + h + 0.25, 0),
    );
    sign(SGN(t, 'STUDIO'), '#ff3b30', 0.8, 0.22, 0.2, 0.12 + h - 0.18, 0.66);
    return g;
  }
  if (t === 'lab' && ar === 'hardware') {
    const h = 0.6 + l * 0.2;
    g.add(box(1.7, h, 1.4, 0xcfd5db, 0, 0.12 + h / 2, 0));
    g.add(dome(0.35, 0xffffff, 0.4, 0.12 + h + 0.2, -0.2), box(0.05, 0.3, 0.05, 0x888888, 0.4, 0.12 + h + 0.15, -0.2));
    g.add(box(1.2, 0.4, 0.05, 0x9fd3ff, 0, 0.4, 0.71));
    sign(SGN(t, 'R&D'), dk, 0.6, 0.22, -0.5, 0.12 + h - 0.15, 0.71);
    return g;
  }

  /* --- the usual models (mkBld) --- */
  if (t === 'hq') {
    const h = 1.6 + Math.min(l, 7) * 0.75,
      br = !!q.branch,
      fl = Math.max(2, Math.round(h / 0.48));
    g.add(rbox(1.95, 0.45, 1.95, 0xece6da, 0, 0.33, 0));
    g.add(box(1.46, h, 1.46, facade(5, fl, br ? '#416582' : '#203e5e'), 0, 0.55 + h / 2, 0));
    for (const x of [-0.72, 0.72])
      for (const z of [-0.72, 0.72]) g.add(box(0.086, h, 0.086, 0xe0bb85, x, 0.55 + h / 2, z));
    if (!br) g.add(box(1.64, 0.067, 1.64, 0xffc472, 0, 0.49 + h, 0));
    g.add(box(1.62, 0.08, 1.62, mix(a, 0xffffff, 0.15), 0, 0.55 + h, 0));
    if (!br && q.brand != null) g.add(box(1.53, 0.1, 1.53, q.brand, 0, 0.55 + h - 0.12, 0));
    g.add(rbox(1.1, 0.4, 1.1, mix(a, 0x222222, 0.1), 0, 0.75 + h, 0));
    g.add(box(0.9, 0.39, 0.06, 0x1c304a, 0, 0.36, 0.99), box(1.26, 0.065, 0.4, 0xeeb661, 0, 0.58, 1.04));
    pole(g, 0.62, 0.95 + h, 0.62, 0.7);
    g.add(box(0.3, 0.2, 0.02, 0xff9933, 0.78, 1.55 + h, 0.62));
    sign(br ? 'BRANCH' : 'HQ', a, 0.9, 0.32, 0, 0.55 + h - 0.25, 0.76);
  } else if (t === 'sales') {
    const fl = 1 + Math.ceil(l / 2),
      h = fl * 0.42;
    g.add(box(1.7, 0.5, 1.5, a, 0, 0.37, 0));
    g.add(box(1.7, h, 1.5, facade(4, fl, tint(a, 0.45)), 0, 0.62 + h / 2, 0));
    g.add(box(1.8, 0.06, 0.45, awning('#e8504a'), 0, 0.7, 0.95).rotateX(0.25));
    sign(SGN('sales', q.goods ? 'SHOP' : 'SALES'), dk, 1.2, 0.32, 0, 0.98, 0.76);
  } else if (t === 'mkt') {
    const h = 1.2 + l * 0.5;
    g.add(box(1.2, h, 1.2, facade(3, Math.round(h / 0.45), tint(a, 0.45)), 0, 0.12 + h / 2, 0));
    g.add(box(0.06, 0.9, 0.06, 0x000555, -0.7, 0.57 + h, 0), box(0.06, 0.9, 0.06, 0x000555, 0.7, 0.57 + h, 0));
    g.add(box(1.8, 0.92, 0.06, 0x000333, 0, 1.22 + h, 0));
    sign('ADS', a, 1.7, 0.85, 0, 1.22 + h, 0.04);
  } else if (t === 'farm') {
    const h = 0.55 + l * 0.16;
    g.add(box(1.9, h, 1.6, 0x9aa3ad, 0, 0.12 + h / 2, 0));
    if (q.goods) {
      g.add(box(0.9, 0.6, 0.05, 0x6f7780, 0, 0.42, 0.81));
      g.add(rbox(0.35, 0.35, 0.5, 0xf2f2f2, 0.4, 0.32, 1.25), rbox(0.33, 0.28, 0.22, 0x2f80ed, 0.4, 0.28, 0.89));
    } else {
      for (let i = 0; i < 3; i++) g.add(box(0.28, 0.18, 0.2, 0xdfe3e6, -0.55 + i * 0.55, 0.21 + h, -0.3));
      g.add(box(1.6, 0.04, 0.02, 0x2ee6a0, 0, 0.3 + h * 0.6, 0.81));
    }
  } else if (t === 'lab') {
    const h = 0.6 + l * 0.3;
    g.add(rbox(1.7, h, 1.5, 0xf4f6f8, 0, 0.12 + h / 2, 0));
    g.add(box(1.72, h * 0.5, 1.2, facade(5, 2, tint(a, 0.55)), 0, 0.12 + h * 0.45, 0));
    g.add(dome(0.55, 0x9fd3ff, 0.3, 0.12 + h, -0.2, 0.75));
    pole(g, -0.55, 0.12 + h, 0.4);
    g.add(ball(0.06, 0xff3b30, -0.55, 0.12 + h + 0.92, 0.4));
  } else if (t === 'cafe') {
    g.add(rbox(1.2, 0.7, 0.9, 0xd98c4a, -0.2, 0.47, -0.3));
    g.add(box(1.4, 0.06, 1.1, 0x8fa3ad, -0.2, 0.86, -0.25).rotateX(-0.12));
    sign(q.stall || 'CAFE', dk, 0.8, 0.26, -0.2, 0.62, 0.16);
    g.add(box(1.1, 0.32, 0.25, 0x7b4620, -0.2, 0.28, 0.3));
    g.add(cyl(0.02, 0.02, 1, 0x5a3a1a, 0.62, 0.62, 0.55), pyr(0.9, 0.9, 0.3, 0xffc928, 0.62, 1.02, 0.55));
    g.add(box(0.5, 0.06, 0.16, 0x8a5a2b, 0.35, 0.32, 0.75), box(0.5, 0.06, 0.16, 0x8a5a2b, 0.85, 0.32, 0.2));
  } else if (t === 'shield') {
    const h = 0.55 + l * 0.22;
    g.add(box(1.8, 0.18, 1.4, 0xe9e4da, 0, 0.21, 0), box(1.6, h, 1.1, 0xf6f3ec, 0, 0.3 + h / 2, -0.1));
    for (let i = 0; i < 5; i++) g.add(cyl(0.07, 0.08, h, 0xffffff, -0.64 + i * 0.32, 0.3 + h / 2, 0.55));
    g.add(box(1.7, 0.08, 1.25, 0xdcd5c6, 0, 0.3 + h + 0.02, 0));
    g.add(gable(1.7, 0.4, 1.0, 0xeee8dc, 0, 0.3 + h + 0.06, 0.1));
    sign(SGN('shield', 'LEGAL'), a, 0.8, 0.24, 0, 0.3 + h - 0.15, 0.62);
  } else if (t === 'ai') {
    const h = 0.9 + l * 0.26;
    g.add(rbox(1.6, h, 1.4, mix(a, 0x1a1440, 0.55), 0, 0.18 + h / 2, 0));
    for (let k = 1; k < Math.round(h / 0.3); k++) g.add(box(1.64, 0.04, 1.44, 0xcfc4ff, 0, 0.18 + k * 0.3, 0));
    g.add(ball(0.3, 0xcfc4ff, 0, 0.18 + h + 0.45, 0));
    sign(SGN('ai', 'AI LAB'), a, 0.9, 0.26, 0, 0.4, 0.72);
  } else if (t === 'wh') {
    const h = 0.55 + l * 0.1;
    g.add(rbox(1.95, h, 1.5, 0xcaa56e, 0, 0.16 + h / 2, 0));
    for (let k = 0; k < 3; k++)
      g.add(box(0.7, 0.05, 1.55, 0x8f979c, -0.65 + k * 0.65, 0.2 + h + 0.1, 0).rotateZ(-0.35));
    for (let k = 0; k < 3; k++) g.add(box(0.42, h * 0.7, 0.05, 0x5a4632, -0.6 + k * 0.6, 0.2 + h * 0.35, 0.76));
    g.add(box(0.5, 0.3, 0.45, 0xb5743f, 0.95, 0.3, 0.9), box(0.4, 0.25, 0.4, 0xd9a066, 0.55, 0.28, 1));
    g.add(rbox(0.8, 0.35, 0.4, 0xf4f4f4, -0.55, 0.3, 1.15), rbox(0.3, 0.28, 0.38, 0x2f80ed, -0.05, 0.26, 1.15));
    sign(SGN('wh', 'STORE'), a, 0.8, 0.22, 0, 0.2 + h - 0.12, 0.78);
  } else if (t === 'hub') {
    const h = 0.8 + l * 0.24;
    g.add(rbox(1.5, h, 1.3, mix(a, 0xffffff, 0.1), 0, 0.18 + h / 2, 0));
    for (let k = 1; k < Math.round(h / 0.28); k++) g.add(box(1.54, 0.04, 1.34, 0xe6fbff, 0, 0.18 + k * 0.28, 0));
    g.add(
      box(0.14, 0.2, 0.14, 0x0f4f5c, -0.3, 0.18 + h + 0.24, 0),
      box(0.14, 0.2, 0.14, 0x0f4f5c, 0.3, 0.18 + h + 0.24, 0),
    );
    g.add(box(0.66, 0.08, 0.1, 0x0f4f5c, 0, 0.18 + h + 0.6, 0));
    g.add(
      box(0.08, 0.3, 0.1, 0x0f4f5c, -0.33, 0.18 + h + 0.45, 0),
      box(0.08, 0.3, 0.1, 0x0f4f5c, 0.33, 0.18 + h + 0.45, 0),
    );
    sign(SGN('hub', '24x7'), dk, 0.7, 0.24, 0, 0.45, 0.67);
  } else if (t === 'acad') {
    const h = 0.55 + l * 0.12;
    g.add(box(1.8, 0.14, 1.4, 0xe9e1cf, 0, 0.21, 0), box(1.6, h, 1.1, 0xf2dfa8, 0, 0.28 + h / 2, -0.1));
    hip(g, 1.7, 1.2, 0.28 + h, 0.45, 0xb5532f);
    for (let i = 0; i < 4; i++) g.add(cyl(0.06, 0.07, h, 0xffffff, -0.5 + i * 0.33, 0.28 + h / 2, 0.5));
    g.add(box(0.4, h + 0.7, 0.4, 0xf2dfa8, 0.6, 0.28 + (h + 0.7) / 2, -0.3));
    g.add(pyr(0.5, 0.5, 0.3, 0xb5532f, 0.6, 0.28 + h + 0.7, -0.3));
    sign('ACADEMY', dk, 0.8, 0.22, -0.2, 0.34, 0.68);
  } else if (t === 'gym') {
    g.add(cyl(1.0, 1.05, 0.1, 0x7fcf8a, 0, 0.17, 0));
    g.add(dome(0.62 + l * 0.03, mix(a, 0xffffff, 0.35), 0, 0.22, 0, 0.9));
    sign('FIT', dk, 0.5, 0.2, 0, 0.3, 0.62 + l * 0.03 + 0.02);
  } else if (t === 'studio') {
    const h = 0.7 + l * 0.18;
    g.add(rbox(1.5, h, 1.3, a, 0, 0.18 + h / 2, 0), box(1.6, 0.06, 1.4, 0xffffff, 0, 0.2 + h, 0));
    g.add(
      box(0.05, 0.5, 0.05, 0x000555, -0.6, 0.2 + h + 0.25, 0.1),
      box(0.05, 0.5, 0.05, 0x000555, 0.6, 0.2 + h + 0.25, 0.1),
    );
    sign('BRAND', dk, 1.4, 0.5, 0, 0.2 + h + 0.55, 0.1);
    sign('STUDIO', a, 0.8, 0.22, 0, 0.4, 0.67);
  } else {
    const h = 0.8 + l * 0.32;
    g.add(box(1.6, h, 1.4, a, 0, 0.12 + h / 2, 0), box(1.66, 0.08, 1.46, dk, 0, 0.12 + h, 0));
  }
  return g;
}
/* the quick-commerce dark store and mother warehouse (dispatchHub, neighbourhoodShop) */
function hubParts(g: Grp, warehouse: boolean, level: number): Grp {
  if (!warehouse && level === 1) {
    g.add(box(1.52, 0.78, 1.22, 0xe6be87, 0, 0.51, -0.16), box(1.64, 0.12, 1.31, 0x934936, 0, 0.95, -0.16));
    g.add(box(1.31, 0.55, 0.05, 0x25344a, 0, 0.42, 0.46));
    g.add(box(1.58, 0.055, 0.57, awning('#dc6544'), 0, 0.78, 0.64).rotateX(0.23));
    for (let i = 0; i < 3; i++) g.add(box(0.29, 0.24, 0.28, 0x9b643b, -0.61 + i * 0.32, 0.25, 0.73));
    scooter(g, 0.64, 0.75, 0x58bccc);
    return g;
  }
  const h = (warehouse ? 0.94 : 0.64) + level * 0.11,
    trim = warehouse ? 0xd47853 : 0xffba54;
  g.add(box(1.94, h, 1.42, 0x263953, 0, 0.12 + h / 2, -0.17), box(2.02, 0.085, 1.52, 0xc7cbcc, 0, h + 0.16, -0.17));
  g.add(box(1.98, 0.09, 0.27, trim, 0, h + 0.048, 0.64));
  for (const x of [-0.91, 0, 0.91]) g.add(box(0.06, h, 0.06, 0xbfc4c8, x, 0.12 + h / 2, 0.56));
  for (const x of [-0.45, 0.45]) {
    g.add(box(0.76, h * 0.68, 0.045, 0x101d30, x, 0.12 + h * 0.34, 0.56));
    g.add(box(0.76, 0.045, 0.06, 0xffdc8b, x, h * 0.68 + 0.12, 0.58));
  }
  if (warehouse)
    for (let j = 0; j < 3; j++)
      g.add(box(0.64, 0.07, 1.39, 0x668199, -0.63 + j * 0.63, h + 0.34, -0.17).rotateZ(-0.34));
  else g.add(box(1.96, 0.064, 0.58, trim, 0, h + 0.048, 0.64).rotateX(0.14));
  return g;
}

/* ---------- drawing: project, sort back to front, paint ---------- */
type V = [number, number, number];
type Pt = [number, number];
const norm = (v: V): V => {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mid = (ps: V[]): V => {
  const c: V = [0, 0, 0];
  for (const q of ps) {
    c[0] += q[0] / ps.length;
    c[1] += q[1] / ps.length;
    c[2] += q[2] / ps.length;
  }
  return c;
};
/* where the eye is: in front, a little to the right, looking down */
const EYE = norm([0.46, 0.52, 0.72]),
  RIGHT = norm(cross([0, 1, 0], EYE)),
  UP = cross(EYE, RIGHT),
  SUN = norm([0.25, 0.9, 0.45]);
const rot = (p: V, r: { x: number; y: number; z: number }): V => {
  let [x, y, z] = p;
  if (r.z) [x, y] = [x * Math.cos(r.z) - y * Math.sin(r.z), x * Math.sin(r.z) + y * Math.cos(r.z)];
  if (r.y) [x, z] = [x * Math.cos(r.y) + z * Math.sin(r.y), -x * Math.sin(r.y) + z * Math.cos(r.y)];
  if (r.x) [y, z] = [y * Math.cos(r.x) - z * Math.sin(r.x), y * Math.sin(r.x) + z * Math.cos(r.x)];
  return [x, y, z];
};
type Paint = (m: (p: V) => Pt, sc: number) => string;
/* a flat piece of a part: its corners, the way it faces, and anything painted on it (windows, stripes, words) */
type Face = { pts: V[]; n: V; fill: string; op?: number; on: Paint[]; own?: Paint };

function flatten(o: Part | Grp, off: V, out: { p: Part; at: V }[]) {
  const at: V = [off[0] + o.position.x, off[1] + o.position.y, off[2] + o.position.z];
  if ((o as Grp).g) for (const k of (o as Grp).kids) flatten(k, at, out);
  else out.push({ p: o as Part, at });
}
const lit = (c: Col, n: V) => shade(c, 0.7 + 0.4 * Math.max(0, dot(n, SUN)));
function face(pts: V[], s: Surf, faces: Face[]): Face | null {
  const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
  if (dot(n, EYE) <= 0.02) return null; /* faces away from the eye */
  const f: Face = { pts, n, fill: lit(s.c, n), op: s.glass, on: [] };
  faces.push(f);
  return f;
}
/* two rings of corners joined by sides, with a lid and a floor; the rings go round so every side faces outwards */
function prism(ring0: V[], ring1: V[], s: Surf, faces: Face[]): Face[] {
  const n = ring0.length,
    made: (Face | null)[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    made.push(face([ring0[i], ring0[j], ring1[j], ring1[i]], s, faces));
  }
  made.push(face(ring1.slice(), s, faces), face(ring0.slice().reverse(), s, faces));
  return made.filter(Boolean) as Face[];
}
const path = (quads: V[][], m: (p: V) => Pt) =>
  quads.map((q) => 'M' + q.map((v) => m(v).join(' ')).join('L') + 'Z').join('');
function facesOf(p: Part, at: V, faces: Face[]) {
  const T = (v: V): V => {
    const r = rot(v, p.rotation);
    return [r[0] + at[0], r[1] + at[1], r[2] + at[2]];
  };
  const s = p.s;
  if (p.k === 'box') {
    const x = p.w / 2,
      y = p.h / 2,
      z = p.d / 2,
      made = prism(
        [T([-x, -y, z]), T([x, -y, z]), T([x, -y, -z]), T([-x, -y, -z])],
        [T([-x, y, z]), T([x, y, z]), T([x, y, -z]), T([-x, y, -z])],
        s,
        faces,
      ),
      facing = (n: V) => made.slice().sort((a, b) => dot(b.n, n) - dot(a.n, n))[0];
    if (s.cols && s.rows && made.length) {
      /* windows: one shape on the front and one on the right side */
      const dark = rgb(s.c).reduce((t, v) => t + v, 0) / 3 < 0.42,
        win = dark ? '#a9d3f2' : '#31465c',
        rows = s.rows,
        grid =
          (fr: (u: number, v: number) => V, cols: number): Paint =>
          (m) => {
            const qs: V[][] = [];
            for (let r = 0; r < rows; r++)
              for (let c = 0; c < cols; c++) {
                const u0 = (c + 0.2) / cols,
                  u1 = (c + 0.8) / cols,
                  v0 = (r + 0.22) / rows,
                  v1 = (r + 0.72) / rows;
                qs.push([fr(u0, v0), fr(u1, v0), fr(u1, v1), fr(u0, v1)]);
              }
            return `<path d="${path(qs, m)}" fill="${win}" opacity="${dark ? 0.55 : 0.5}"/>`;
          };
      facing([0, 0, 1]).on.push(grid((u, v) => T([-x + u * p.w, -y + v * p.h, z]), s.cols));
      facing([1, 0, 0]).on.push(
        grid((u, v) => T([x, -y + v * p.h, z - u * p.d]), Math.max(2, Math.round((s.cols * p.d) / p.w))),
      );
    }
    if (s.stripe && made.length)
      facing([0, 1, 0]).on.push((m) => {
        const qs: V[][] = [],
          n = Math.max(4, Math.round(p.w / 0.22));
        for (let i = 0; i < n; i += 2) {
          const u0 = -x + (i / n) * p.w,
            u1 = -x + ((i + 1) / n) * p.w;
          qs.push([T([u0, y, z]), T([u1, y, z]), T([u1, y, -z]), T([u0, y, -z])]);
        }
        return `<path d="${path(qs, m)}" fill="#fff" opacity=".85"/>`;
      });
  } else if (p.k === 'cyl') {
    const n = 10,
      rb = p.rb ?? p.w,
      y = p.h / 2,
      ring = (r: number, yy: number) =>
        Array.from({ length: n }, (_, i): V =>
          T([r * Math.sin((i / n) * 2 * Math.PI), yy, r * Math.cos((i / n) * 2 * Math.PI)]),
        );
    prism(ring(rb, -y), ring(p.w, y), s, faces);
  } else if (p.k === 'pyr') {
    const x = p.w / 2,
      z = p.d / 2,
      apex = T([0, p.h, 0]),
      b = [T([-x, 0, z]), T([x, 0, z]), T([x, 0, -z]), T([-x, 0, -z])];
    for (let i = 0; i < 4; i++) face([b[i], b[(i + 1) % 4], apex], s, faces);
  } else if (p.k === 'gable') {
    const x = p.w / 2,
      z = p.d / 2,
      f = [T([-x, 0, z]), T([x, 0, z]), T([0, p.h, z])],
      bk = [T([-x, 0, -z]), T([x, 0, -z]), T([0, p.h, -z])];
    face(f, s, faces);
    face([f[1], bk[1], bk[2], f[2]], s, faces);
    face([bk[0], f[0], f[2], bk[2]], s, faces);
  } else if (p.k === 'dome' || p.k === 'ball') {
    /* round things are painted as a disc that faces the eye */
    const c = T([0, p.k === 'dome' ? p.w * 0.35 : 0, 0]),
      c0 = T([0, 0, 0]),
      r = p.w,
      half = p.k === 'dome',
      sq = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]): V => [
        c[0] + r * 0.7 * (a * RIGHT[0] + b * UP[0]),
        c[1] + r * 0.7 * (a * RIGHT[1] + b * UP[1]),
        c[2] + r * 0.7 * (a * RIGHT[2] + b * UP[2]),
      ]);
    faces.push({
      pts: sq,
      n: EYE,
      fill: '',
      on: [],
      own: (m, sc) => {
        const [cx, cy] = m(c0),
          R = r * sc,
          fill = shade(s.c, 1),
          op = s.glass ?? 1,
          shine = `<ellipse cx="${(cx - R * 0.3).toFixed(1)}" cy="${(cy - R * 0.45).toFixed(1)}" rx="${(R * 0.28).toFixed(1)}" ry="${(R * 0.16).toFixed(1)}" fill="#fff" opacity=".45"/>`;
        return half
          ? `<path d="M${(cx - R).toFixed(1)} ${cy.toFixed(1)}A${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${(cx + R).toFixed(1)} ${cy.toFixed(1)}A${R.toFixed(1)} ${(R * EYE[1]).toFixed(1)} 0 0 1 ${(cx - R).toFixed(1)} ${cy.toFixed(1)}Z" fill="${fill}" opacity="${op}"/>${shine}`
          : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${R.toFixed(1)}" fill="${fill}" opacity="${op}"/>${shine}`;
      },
    });
  } else if (p.k === 'sign') {
    const x = p.w / 2,
      y = p.h / 2,
      c = T([0, 0, 0]),
      f: Face = {
        pts: [T([-x, -y, 0]), T([x, -y, 0]), T([x, y, 0]), T([-x, y, 0])],
        n: [0, 0, 1],
        fill: shade(s.c, 0.96),
        on: [],
      };
    faces.push(f);
    const text = (p.text || '').slice(0, 14);
    if (text && p.h >= 0.19)
      f.on.push((m, sc) => {
        /* the words lie on the board: x runs along it, y down it */
        const o = m(c),
          size = Math.min(p.h * 0.7, (p.w * 1.55) / Math.max(2, text.length));
        return `<text transform="matrix(${(RIGHT[0] * sc).toFixed(3)} ${(-UP[0] * sc).toFixed(3)} 0 ${(UP[1] * sc).toFixed(3)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})" font-family="Atkinson Hyperlegible Next,Arial,sans-serif" font-weight="700" font-size="${size.toFixed(3)}" text-anchor="middle" dominant-baseline="central" fill="${p.fg || '#fff'}">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
      });
  }
}

/* ---- which face is in front of which ----
   Sorting by the middle of each face goes wrong for thin things lying on big things (a light band low on a tower is
   "further" than the tower's middle). So two faces that overlap on screen are compared where they overlap: the one
   nearer the eye at that spot is painted later. Faces that do not overlap keep the simple order. */
const flat = (v: V): Pt => [dot(v, RIGHT), dot(v, UP)];
function inside(q: Pt, poly: Pt[]) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      c = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    if (Math.abs(c) < 1e-7) continue;
    if (sign && Math.sign(c) !== sign) return false;
    sign = Math.sign(c);
  }
  return true;
}
function order(faces: Face[]): Face[] {
  const n = faces.length,
    poly = faces.map((f) => f.pts.map(flat)),
    cen = faces.map((f) => mid(f.pts)),
    cz = cen.map((c) => dot(c, EYE)),
    box2 = poly.map((ps) => [
      Math.min(...ps.map((q) => q[0])),
      Math.max(...ps.map((q) => q[0])),
      Math.min(...ps.map((q) => q[1])),
      Math.max(...ps.map((q) => q[1])),
    ]),
    /* how far towards the eye face i's plane is, at one spot on the screen */
    near = (i: number, q: Pt) => {
      const f = faces[i],
        k = dot(f.n, EYE);
      return (dot(f.n, f.pts[0]) - q[0] * dot(f.n, RIGHT) - q[1] * dot(f.n, UP)) / (Math.abs(k) < 1e-6 ? 1e-6 : k);
    },
    after: number[][] = faces.map(() => []),
    waits = new Array(n).fill(0);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const a = box2[i],
        b = box2[j];
      if (a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]) continue;
      const tries: Pt[] = [flat(cen[i]), flat(cen[j]), ...poly[i], ...poly[j]].map((q, k): Pt => {
        /* corners are pulled a little towards the middle so they count as inside */
        const c = k < 2 ? q : flat(k - 2 < poly[i].length ? cen[i] : cen[j]);
        return [q[0] * 0.94 + c[0] * 0.06, q[1] * 0.94 + c[1] * 0.06];
      });
      const q = tries.find((t) => inside(t, poly[i]) && inside(t, poly[j]));
      if (!q) continue;
      const d = near(i, q) - near(j, q);
      if (Math.abs(d) < 1e-4) continue;
      const [back, front] = d < 0 ? [i, j] : [j, i];
      after[back].push(front);
      waits[front]++;
    }
  const left = new Set(faces.map((_, i) => i)),
    out: Face[] = [];
  while (left.size) {
    let pick = -1;
    for (const i of left) if (!waits[i] && (pick < 0 || cz[i] < cz[pick])) pick = i;
    if (pick < 0) for (const i of left) if (pick < 0 || cz[i] < cz[pick]) pick = i; /* a knot: take the furthest */
    left.delete(pick);
    out.push(faces[pick]);
    for (const k of after[pick]) waits[k]--;
  }
  return out;
}

/** The picture, as SVG markup with a 100 x 100 view box. */
export function draw(g: Grp): string {
  const list: { p: Part; at: V }[] = [];
  flatten(g, [0, 0, 0], list);
  const faces: Face[] = [];
  for (const { p, at } of list) facesOf(p, at, faces);
  /* fit everything into the box, standing on its bottom edge */
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  const see = (v: V, r = 0) => {
    const [sx, sy] = flat(v);
    x0 = Math.min(x0, sx - r);
    x1 = Math.max(x1, sx + r);
    y0 = Math.min(y0, sy - r);
    y1 = Math.max(y1, sy + r);
  };
  for (const f of faces) if (!f.own) f.pts.forEach((v) => see(v));
  for (const { p, at } of list) if (p.k === 'dome' || p.k === 'ball') see(at, p.w);
  if (x1 < x0) return '';
  const sc = Math.min(92 / Math.max(0.1, x1 - x0), 90 / Math.max(0.1, y1 - y0)),
    ox = 50 - ((x0 + x1) / 2) * sc,
    oy = 95 + y0 * sc,
    m = (v: V): Pt => [+(ox + dot(v, RIGHT) * sc).toFixed(1), +(oy - dot(v, UP) * sc).toFixed(1)];
  let out = '';
  for (const f of order(faces)) {
    out += f.own
      ? f.own(m, sc)
      : `<path d="M${f.pts.map((v) => m(v).join(' ')).join('L')}Z" fill="${f.fill}"${f.op != null && f.op < 1 ? ` opacity="${f.op}"` : ''}/>`;
    for (const paint of f.on) out += paint(m, sc);
  }
  return out;
}

const CACHE = new Map<string, string>();
/** The icon for one building, as the inside of an SVG with view box 0 0 100 100. Cached: the same spec is drawn once. */
export function buildingIcon(q: IconSpec): string {
  const key = [
    q.t,
    Math.max(1, Math.min(9, q.lvl || 1)),
    q.a,
    q.dk,
    q.arch,
    q.sector,
    +!!q.goods,
    +!!q.branch,
    q.brand,
    q.stall,
    q.sign ? q.sign(q.t, '') : '',
  ].join('|');
  let s = CACHE.get(key);
  if (s == null) {
    s = draw(parts(q));
    if (CACHE.size > 400) CACHE.clear();
    CACHE.set(key, s);
  }
  return s;
}
