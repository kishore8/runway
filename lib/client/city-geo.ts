/*
 * Where things are in a city: the eight districts round the campus, at their real compass bearing, with the lakes and the
 * river between them. The campus is the middle of the map; a district that is far away in life is a little further out
 * here. It is a board drawn for the game from the positions of the places, not a copy of anybody's map.
 *
 * Pure numbers, no three.js, so the tests can check them: city-map.ts draws what this file says.
 * A city that is not in PLACES keeps the plain streets of game-ui.ts.
 *
 * To add a city: its campus, then its districts in the order of lib/engine/turf-cities.ts (clockwise from the east).
 */
export type Style = 'mid' | 'old' | 'glass' | 'hill' | 'green';
type LatLon = [number, number];
/** A neighbourhood inside a district: a name at its own place, sometimes built differently from the streets round it. */
type Hood = [string, LatLon, Style?];
type Place = { n: string; at: LatLon; style: Style; mark: string; hoods: Hood[] };
type City = {
  /** where the campus stands */
  hq: LatLon;
  d: Place[];
  /** name, where, how big across, how long for its width */
  lakes: [string, LatLon, number, number][];
  /** points along it; a third number moves one further from the campus, past a landmark */
  river?: [number, number, number?][];
  /** the monument the city is known for: the district it stands in, or its own place */
  lm: { d?: number; at?: LatLon };
};
export const PLACES: Record<string, City> = {
  Hyderabad: {
    hq: [17.405, 78.445],
    d: [
      { n: 'Uppal', at: [17.405, 78.559], style: 'mid', mark: 'stadium', hoods: [['Habsiguda', [17.4177, 78.543]], ['Nagole', [17.376, 78.561]]] },
      { n: 'Dilsukhnagar', at: [17.369, 78.526], style: 'mid', mark: 'market', hoods: [['LB Nagar', [17.3457, 78.5522]], ['Malakpet', [17.3747, 78.4985]]] },
      { n: 'Charminar', at: [17.3616, 78.4747], style: 'old', mark: '', hoods: [['Falaknuma', [17.33, 78.474]], ['Afzal Gunj', [17.3732, 78.4766]]] },
      { n: 'Mehdipatnam', at: [17.395, 78.44], style: 'mid', mark: 'fort', hoods: [['Tolichowki', [17.399, 78.415]], ['Attapur', [17.366, 78.429]]] },
      { n: 'Gachibowli', at: [17.4401, 78.3489], style: 'glass', mark: 'campus', hoods: [['Financial District', [17.4146, 78.34], 'glass'], ['Nanakramguda', [17.419, 78.356], 'glass'], ['Manikonda', [17.401, 78.378], 'mid'], ['Kokapet', [17.396, 78.329], 'glass']] },
      { n: 'Madhapur', at: [17.4483, 78.3915], style: 'glass', mark: 'cyber', hoods: [['HITEC City', [17.4435, 78.3772], 'glass'], ['Kondapur', [17.469, 78.357], 'mid'], ['Kukatpally', [17.4948, 78.3996], 'mid']] },
      { n: 'Banjara Hills', at: [17.4156, 78.4347], style: 'hill', mark: 'villa', hoods: [['Jubilee Hills', [17.4326, 78.4071], 'hill'], ['Ameerpet', [17.4375, 78.4483], 'mid']] },
      { n: 'Secunderabad', at: [17.4399, 78.4983], style: 'mid', mark: 'clock', hoods: [['Begumpet', [17.4447, 78.4664]], ['Tarnaka', [17.4284, 78.5383]], ['Alwal', [17.5, 78.51]]] },
    ],
    lakes: [
      ['Hussain Sagar', [17.4239, 78.4738], 6.4, 0.8],
      ['Durgam Cheruvu', [17.43, 78.389], 3, 1.5],
      ['Mir Alam Tank', [17.35, 78.437], 3.4, 1.2],
      ['Osman Sagar', [17.377, 78.3], 6, 1.3],
    ],
    river: [[17.343, 78.33], [17.366, 78.385, 14], [17.374, 78.43, 18], [17.376, 78.475], [17.373, 78.505], [17.386, 78.54], [17.388, 78.64]],
    lm: { d: 2 },
  },
  Bengaluru: {
    hq: [12.965, 77.605],
    d: [
      { n: 'Whitefield', at: [12.9698, 77.75], style: 'glass', mark: 'campus', hoods: [['Marathahalli', [12.9592, 77.6974], 'mid'], ['KR Puram', [13.0075, 77.6959], 'mid']] },
      { n: 'Koramangala', at: [12.9352, 77.6245], style: 'mid', mark: 'offices', hoods: [['HSR Layout', [12.9116, 77.6474]], ['BTM Layout', [12.9166, 77.6101]]] },
      { n: 'Electronic City', at: [12.8452, 77.6602], style: 'glass', mark: 'cyber', hoods: [['Bommanahalli', [12.903, 77.6242], 'mid'], ['Sarjapur Road', [12.9, 77.69], 'glass']] },
      { n: 'Jayanagar', at: [12.9299, 77.5826], style: 'green', mark: 'glasshouse', hoods: [['JP Nagar', [12.9063, 77.5857]], ['Banashankari', [12.9255, 77.5468]], ['Basavanagudi', [12.9422, 77.5738], 'old']] },
      { n: 'Rajajinagar', at: [12.9916, 77.5554], style: 'mid', mark: 'temple', hoods: [['Vijayanagar', [12.9719, 77.535]], ['Peenya', [13.0285, 77.5197]]] },
      { n: 'Malleshwaram', at: [13.0035, 77.571], style: 'old', mark: 'market', hoods: [['Yeshwanthpur', [13.023, 77.554], 'mid'], ['Sadashivanagar', [13.007, 77.58], 'green']] },
      { n: 'Hebbal', at: [13.0358, 77.597], style: 'mid', mark: 'flyover', hoods: [['Yelahanka', [13.1007, 77.5963]], ['Manyata Park', [13.045, 77.62], 'glass']] },
      { n: 'Indiranagar', at: [12.9719, 77.6412], style: 'green', mark: 'cafes', hoods: [['Domlur', [12.961, 77.6387]], ['Banaswadi', [13.014, 77.651], 'mid']] },
    ],
    lakes: [
      ['Ulsoor Lake', [12.983, 77.62], 3.6, 1.1],
      ['Bellandur Lake', [12.9366, 77.67], 6, 0.6],
      ['Varthur Lake', [12.943, 77.737], 4.4, 0.8],
      ['Hebbal Lake', [13.0455, 77.586], 3.2, 1],
      ['Sankey Tank', [13.0093, 77.5745], 2.6, 1.3],
    ],
    lm: { at: [12.9796, 77.5907] },
  },
};
export const hasMap = (city: any) => typeof city === 'string' && Object.hasOwn(PLACES, city);

export type P2 = [number, number];
export type Site = Place & { x: number; z: number; a: number };
export type Spot = { n: string; x: number; z: number; i: number; style?: Style };
export type Lake = { n: string; x: number; z: number; r: number; p: P2[] };
export type Layout = { sites: Site[]; hoods: Spot[]; /** each district's ground, before the campus is cut out */ cells: P2[][]; rim: P2[]; lakes: Lake[]; river: P2[]; lm: P2 };
/** The nearest a district's landmark comes to the campus: outside the corner of the largest one. */
export const NEAR = 50;
const FAR = 22,
  APART = (34 * Math.PI) / 180;
const TAU = Math.PI * 2;
/* a wobble that depends only on the place, so two neighbours share one border */
export const wob = (x: number, z: number) => Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.21 - 0.7) + 0.5 * Math.sin((x + z) * 0.39);

const made: Record<string, Layout> = {};
export function layout(city: string): Layout | null {
  if (!hasMap(city)) return null;
  if (made[city]) return made[city];
  const C = PLACES[city],
    k = Math.cos((C.hq[0] * Math.PI) / 180),
    raw = ([la, lo]: LatLon): P2 => [(lo - C.hq[1]) * k, -(la - C.hq[0])],
    far = Math.max(...C.d.map((d) => Math.hypot(...raw(d.at)))),
    out = (l: number, from: number) => from + FAR * Math.pow(Math.min(1.35, l / far), 0.7),
    put = (p: LatLon, from: number): P2 => {
      const [x, z] = raw(p),
        l = Math.hypot(x, z) || 1e-9,
        r = out(l, from);
      return [(x / l) * r, (z / l) * r];
    };
  /* real bearings, opened up just enough that no two districts stand in the same direction */
  const a = C.d.map((d) => Math.atan2(raw(d.at)[1], raw(d.at)[0]));
  for (let i = 1; i < a.length; i++) while (a[i] < a[i - 1] - Math.PI / 2) a[i] += TAU;
  for (let n = 0; n < 400; n++)
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length,
        gap = a[j] + (j ? 0 : TAU) - a[i];
      if (gap < APART) {
        a[i] -= (APART - gap) / 2;
        a[j] += (APART - gap) / 2;
      }
    }
  const sites: Site[] = C.d.map((d, i) => {
    const r = out(Math.hypot(...raw(d.at)), NEAR);
    return { ...d, a: a[i], x: Math.cos(a[i]) * r, z: Math.sin(a[i]) * r };
  });
  const rim: P2[] = Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * TAU,
      x = Math.cos(t),
      z = Math.sin(t),
      /* the edge of town follows the districts, smoothly */
      w = sites.map((s) => Math.exp(-(Math.acos(Math.max(-1, Math.min(1, Math.cos(t - s.a)))) ** 2) * 5)),
      r = sites.reduce((m, s, j) => m + Math.hypot(s.x, s.z) * w[j], 0) / w.reduce((m, v) => m + v, 0) + 17 + Math.sin(t * 5 + 1) * 1.6;
    return [x * r, z * r];
  });
  const cells = sites.map((s, i) => sites.reduce((poly, o, j) => (j === i ? poly : clip(poly, [s.x, s.z], [o.x, o.z], 0.9)), rim));
  const lakes = C.lakes.map(([n, at, r, long]) => {
    let [x, z] = put(at, NEAR - 6);
    /* clear of the landmarks and of the largest campus */
    for (let t = 0; t < 60; t++) {
      for (const s of sites) {
        const dx = x - s.x,
          dz = z - s.z,
          l = Math.hypot(dx, dz) || 1,
          need = r / Math.sqrt(Math.min(long, 1 / long)) + 7;
        if (l < need) {
          x += (dx / l) * 0.4;
          z += (dz / l) * 0.4;
        }
      }
      const h = Math.max(Math.abs(x), Math.abs(z)),
        least = 38 + r;
      if (h < least) {
        x *= least / h;
        z *= least / h;
      }
    }
    const p: P2[] = Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * TAU,
        q = r * (1 + 0.13 * Math.sin(t * 2 + x) + 0.09 * Math.sin(t * 3 + z));
      return [x + (Math.cos(t) * q) / Math.sqrt(long), z + Math.sin(t) * q * Math.sqrt(long)];
    });
    return { n, x, z, r, p };
  });
  /* a neighbourhood lies the way it does in life from the middle of its district, inside the district, clear of the water
     and of the names beside it */
  const hoods: Spot[] = [];
  C.d.forEach((d, i) => {
    const s = sites[i],
      [ox, oz] = raw(d.at),
      turn = s.a - Math.atan2(oz, ox);
    for (const [n, at, style] of d.hoods) {
      const [x, z] = raw(at),
        t = Math.atan2(z - oz, x - ox) + turn;
      let best: Spot | null = null,
        score = 1e9;
      for (let e = 0; e < 40; e++)
        for (const l of [11, 13, 15, 17, 19]) {
          const w = t + ((e % 2 ? 1 : -1) * Math.ceil(e / 2) * TAU) / 40,
            q = { n, i, style, x: s.x + Math.cos(w) * l, z: s.z + Math.sin(w) * l };
          if (!inside(cells[i], q.x, q.z) || nearLine(cells[i], q.x, q.z, true) < 2.4 || Math.max(Math.abs(q.x), Math.abs(q.z)) < 38) continue;
          const crowd = [...hoods, ...lakes.map((k) => ({ x: k.x, z: k.z }))].reduce((m, o) => m + Math.max(0, 9 - Math.hypot(o.x - q.x, o.z - q.z)), 0),
            c = Math.ceil(e / 2) + crowd * 3 + Math.abs(l - 14) * 0.2;
          if (c < score) [best, score] = [q, c];
        }
      if (best) hoods.push(best);
    }
  });
  const river = C.river ? smooth(C.river.map(([la, lo, more]) => put([la, lo], NEAR - 6.5 + (more || 0)))) : [];
  const lm: P2 = C.lm.d != null ? [sites[C.lm.d].x, sites[C.lm.d].z] : put(C.lm.at!, NEAR - 5);
  return (made[city] = { sites, hoods, cells, rim, lakes, river, lm });
}

/* ---- plane geometry ---- */
/** The part of a convex shape on a's side of the middle between a and b, less a gap: the avenue between two districts. */
function clip(poly: P2[], a: P2, b: P2, gap: number): P2[] {
  const nx = b[0] - a[0],
    nz = b[1] - a[1],
    l = Math.hypot(nx, nz);
  return cut(poly, nx / l, nz / l, (a[0] * nx + a[1] * nz) / l + l / 2 - gap);
}
/** The part of a shape where x·nx + z·nz is at most `d`. */
export function cut(poly: P2[], nx: number, nz: number, d: number): P2[] {
  const out: P2[] = [],
    f = (p: P2) => p[0] * nx + p[1] * nz - d;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length],
      u = f(p),
      v = f(q);
    if (u <= 0) out.push(p);
    if (u < 0 !== v < 0 && u !== v) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  });
  return out;
}
/** What is left of a shape round a square of half-width h: up to four pieces. */
export function around(poly: P2[], h: number): P2[][] {
  const mid = cut(cut(poly, 1, 0, h), -1, 0, h);
  return [cut(poly, -1, 0, -h), cut(poly, 1, 0, -h), cut(mid, 0, 1, -h), cut(mid, 0, -1, -h)].filter((p) => p.length > 2);
}
export function inside(p: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
export function nearLine(line: P2[], x: number, z: number, closed = false): number {
  let m = 1e9;
  for (let i = closed ? 0 : 1; i < line.length; i++) {
    const a = line[(i + line.length - 1) % line.length],
      b = line[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
}
function smooth(p: P2[]): P2[] {
  for (let n = 0; n < 3; n++)
    p = p.flatMap((a, i): P2[] => {
      const b = p[i + 1];
      if (!b) return [a];
      const q: P2 = [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
        r: P2 = [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75];
      return i ? [q, r] : [a, q, r];
    });
  return p;
}
/** Which district a point is in: an index in the order of turf-cities.ts. */
export function districtAt(L: Layout, x: number, z: number): number {
  let best = 0,
    d = 1e9;
  L.sites.forEach((s, i) => {
    const l = Math.hypot(s.x - x, s.z - z);
    if (l < d) [best, d] = [i, l];
  });
  return best;
}

/* ---- houses ---- */
export type House = { x: number; z: number; w: number; d: number; floors: number; i: number; style: Style; /** 0 to 1: the roof is yours when this is under your share */ t: number; k: number };
export type Tree = { x: number; z: number; s: number; k: number };
const STEP: Record<Style, number> = { old: 3.5, mid: 4.1, green: 4.4, hill: 4.9, glass: 5.3 },
  LEAF: Record<Style, number> = { old: 0.06, mid: 0.17, green: 0.4, hill: 0.42, glass: 0.3 };
export const WIDE = 1.9;
/** Everything that stands between a campus whose street is `R` out and the edge of town. The same house is always the same,
    so a campus that grows only takes the ones in its way. `keep` are plots left empty. */
export function houses(L: Layout, R: number, keep: [number, number, number][] = []): { homes: House[]; trees: Tree[] } {
  const homes: House[] = [],
    trees: Tree[] = [];
  L.sites.forEach((s, i) => {
    const cell = L.cells[i],
      step = STEP[s.style],
      xs = cell.map((p) => p[0]),
      zs = cell.map((p) => p[1]);
    let n = 131 * (i + 3);
    const rnd = () => (n = (n * 9301 + 49297) % 233280) / 233280;
    for (let gx = Math.floor(Math.min(...xs) / step); gx * step < Math.max(...xs); gx++)
      for (let gz = Math.floor(Math.min(...zs) / step); gz * step < Math.max(...zs); gz++) {
        const x = gx * step + (rnd() - 0.5) * 0.7,
          z = gz * step + (rnd() - 0.5) * 0.7,
          leaf = rnd(),
          t = rnd(),
          tall = rnd(),
          k = Math.floor(rnd() * 1000),
          square = Math.max(Math.abs(x), Math.abs(z)),
          w = step * 0.72;
        if (square < R + 2.6 + w / 2 || !inside(cell, x, z) || nearLine(cell, x, z, true) < w / 2 + 0.5) continue;
        if (Math.hypot(x - s.x, z - s.z) < 7.4 || Math.hypot(x - L.lm[0], z - L.lm[1]) < 7.6) continue;
        if (keep.some(([a, b, c]) => Math.hypot(x - a, z - b) < c)) continue;
        if (L.lakes.some((l) => inside(l.p, x, z) || nearLine(l.p, x, z, true) < w / 2 + 1)) continue;
        if (L.river.length && nearLine(L.river, x, z) < WIDE + w / 2 + 0.8) continue;
        if (leaf < LEAF[s.style]) {
          trees.push({ x, z, s: 0.8 + tall * 0.6, k });
          continue;
        }
        const own = L.hoods.find((o) => o.i === i && o.style && Math.hypot(o.x - x, o.z - z) < 7),
          style = own?.style || s.style;
        /* towers stand back from the campus, so nothing hides what the player built */
        const back = 1 + Math.floor((square - R) / 4.5),
          floors = style === 'glass' ? (tall < 0.45 ? 4 + Math.floor(tall * 15) : 1 + Math.floor(tall * 2.4)) : style === 'old' ? 1 + Math.floor(tall * 1.7) : style === 'mid' ? 1 + Math.floor(tall * 3.6) : 1 + Math.floor(tall * 2);
        homes.push({ x, z, w, d: step * (0.62 + (k % 10) * 0.012), floors: Math.min(floors, back), i, style, t, k });
      }
  });
  return { homes, trees };
}

/** The view from far away: how the board is turned and tilted when it opens. */
export const VIEW = { yaw: 0.22, pitch: 0.92, x: -6, z: 12, near: 222, far: 400 };
export type Name = { n: string; w: number; h: number; x: number; y: number; z: number };
/** Where a name is seen: across and down the screen, and how much larger it is for being nearer. */
export const seen = (o: { x: number; y: number; z: number }) => {
  const x = o.x - VIEW.x, z = o.z - VIEW.z, u = x * Math.cos(VIEW.yaw) - z * Math.sin(VIEW.yaw), t = x * Math.sin(VIEW.yaw) + z * Math.cos(VIEW.yaw),
    s = VIEW.near / (VIEW.near - t * Math.cos(VIEW.pitch) - o.y * Math.sin(VIEW.pitch));
  return { u: u * s, v: (t * Math.sin(VIEW.pitch) - o.y * Math.cos(VIEW.pitch)) * s, s };
};
/** How far two names run into each other, across and down. Both above zero: one covers the other. */
export const over = (a: Name, b: Name) => {
  const p = seen(a), q = seen(b);
  return { du: (a.w * p.s + b.w * q.s) / 2 - Math.abs(p.u - q.u), dv: (a.h * p.s + b.h * q.s) / 2 - Math.abs(p.v - q.v), left: p.u < q.u, up: p.v < q.v };
};
/** Moves the small names off each other and off the big ones, by as little as it takes, so all of them can be read. */
export function settle(small: Name[], big: Name[]): Name[] {
  const out = small.map((o) => ({ ...o }));
  for (let r = 0; r < 160; r++) {
    let moved = false;
    out.forEach((a, i) => {
      for (const b of [...big, ...out.slice(0, i)]) {
        const o = over(a, b);
        if (o.du <= 0 || o.dv <= 0) continue;
        moved = true;
        const fixed = big.includes(b), k = fixed ? 1 : 0.5, side = o.du < o.dv * 0.8, by = (side ? o.du : o.dv) + 0.05,
          du = side ? (o.left ? -by : by) : 0, dg = side ? 0 : (o.up ? -by : by) / Math.sin(VIEW.pitch);
        const go = (t: Name, f: number) => { t.x += (du * Math.cos(VIEW.yaw) + dg * Math.sin(VIEW.yaw)) * f; t.z += (dg * Math.cos(VIEW.yaw) - du * Math.sin(VIEW.yaw)) * f; };
        go(a, k);
        if (!fixed) go(b, -k);
      }
    });
    if (!moved) break;
  }
  return out;
}
/** About how wide a name is when its letters are drawn `h` high (city-map.ts measures the real one). */
export const nameWidth = (n: string, h: number, pad = 0) => n.length * h * 0.33 + pad;
