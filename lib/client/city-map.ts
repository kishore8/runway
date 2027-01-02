/*
 * The real city, drawn: districts, water, houses and the one thing each district is known for, all round the campus.
 * Where everything stands is city-geo.ts; who holds a street is lib/engine/turf.ts. This file only turns both into meshes.
 *
 * Two distances. Close, the city is the neighbourhood you see over the campus wall. Far (`wide`), it is a board: flags,
 * names and the rival's push appear, and the campus is the small bright square in the middle.
 *
 * The roofs are the score: as many wear your colour as your share of that street.
 */
import { LINE } from '../engine/campus-grid.ts';
import { ASPHALT, HALF } from './streets.ts';
import { WIDE, around, houses, layout, lot, inside, nearLine, VIEW, settle, wob, type Name, type P2 } from './city-geo.ts';
type Kit = {
  T: any; low: boolean; still: boolean;
  box: (w: number, h: number, d: number, c: any, x?: number, y?: number, z?: number, cast?: boolean) => any;
  cyl: (a: number, b: number, h: number, c: any, x?: number, y?: number, z?: number, seg?: number) => any;
  mat: (c: any, o?: any) => any; mix: (a: any, b: any, k: number) => any;
  water: (c: number, x: number, z: number) => any;
  /** the window bands that glow after dark */ lit: any;
  /** joins still meshes into one per look */ bake: (g: any) => void;
};
export type Street = { side: 'you' | 'rival' | 'open'; share: number; /** the rival's part, where some of the street belongs to nobody yet (the garage) */ them?: number; /** not in play: the headquarters level that opens it, or -1 */ locked: number; next: boolean; n: string };
export type Look = { ground: number; wall: number; you: number; rival: number; co: string; /** the founder's own city, where the campus's district is called home */ home?: boolean };
const GLASS = [0x6fb3cc, 0x5a9dbb, 0x8cc3d3], CREAM = [0xf1e3c6, 0xe6cfa8, 0xdcbf9b, 0xf6eedd], INK = 0x253751, /** a district nobody fights over yet */ DIM = 0x6f7a86, ROOF = 0xd5ccbb, ROOFS = [ROOF, 0xc9c2b6, 0xdcd3c0, 0xc4b8a6];

export function cityMap(k: Kit, city: string, R: number, streets: Street[] | null, look: Look, plots: P2[], clear: number, home = -1) {
  const L = layout(city)!, { T } = k, g = new T.Group(), far = new T.Group(), pads: any[] = [];
  g.add(far);
  far.visible = false;
  const hole = R + 1.95;
  /* ---- the ground: an avenue between every two districts, and each district in the colour of whoever holds it ---- */
  const flat = (p: P2[], y: number, m: any) => {
    const s = new T.Shape(p.map(([x, z]) => new T.Vector2(x, -z))), o = new T.Mesh(new T.ShapeGeometry(s), m);
    o.rotation.x = -Math.PI / 2;
    o.position.y = y;
    o.receiveShadow = true;
    return o;
  };
  const rough = (p: P2[]) => p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4));
    return Array.from({ length: n }, (_, j): P2 => {
      const x = a[0] + ((b[0] - a[0]) * j) / n, z = a[1] + ((b[1] - a[1]) * j) / n, m = Math.max(Math.abs(x), Math.abs(z)),
        /* straight where it was cut round the campus, natural further out */
        w = Math.abs(Math.abs(x) - hole) < 0.01 || Math.abs(Math.abs(z) - hole) < 0.01 ? 0 : Math.min(1, (m - hole) / 8) * 0.7;
      return [x + wob(x, z) * w, z + wob(z + 9, x - 5) * w];
    });
  });
  const avenue = k.mat(ASPHALT, {});
  for (const p of around(L.rim, hole)) {
    const o = flat(p, 0.186, avenue);
    /* a finger that lands on a road meant the city */
    o.userData.turf = -1;
    pads.push(o);
    g.add(o);
  }
  /* a district not in play yet is in shade, and lights up when it opens; the one the campus stands in never is */
  const shade = (i: number) => !!streets?.[i]?.locked && i !== home,
    earth = (i: number, much: number) => {
      const s = streets?.[i], held = s && !s.locked && s.side !== 'open' ? look[s.side === 'you' ? 'you' : 'rival'] : 0;
      return held ? k.mix(look.ground, held, much) : shade(i) ? k.mix(look.ground, DIM, 0.5) : look.ground;
    };
  /* from above the ground is the score; from the campus it is ground, with a breath of that colour */
  const paint: [any, any, any][] = [], soil = (i: number) => {
    const near = new T.Color(earth(i, 0.1)), wide = new T.Color(earth(i, 0.42)), m = k.mat(near.getHex(), {});
    paint.push([m, near, wide]);
    return m;
  };
  L.cells.forEach((cell, i) => {
    const m = soil(i);
    for (const p of around(cell, hole)) {
      const o = flat(rough(p), 0.198, m);
      o.userData.turf = i;
      pads.push(o);
      g.add(o);
    }
  });
  /* the campus's own district comes all the way round it, with a lane where the next ones begin */
  if (home >= 0) {
    const m = soil(home);
    for (const [p, y, o] of [[lot(R, 0.8), 0.2, avenue], [lot(R), 0.2025, m]] as [P2[], number, any][])
      for (const q of around(p, hole)) {
        const f = flat(q, y, o);
        f.userData.turf = home;
        pads.push(f);
        g.add(f);
      }
    /* and runs on into the rest of it, with no lane between */
    for (const q of around(L.cells[home], hole)) g.add(flat(rough(q), 0.204, m));
  }
  /* ---- water ---- */
  const sand = k.mat(0xdcc99b), grow = (p: P2[], x: number, z: number, by: number): P2[] => p.map(([a, b]) => { const l = Math.hypot(a - x, b - z) || 1; return [a + ((a - x) / l) * by, b + ((b - z) / l) * by]; });
  for (const l of L.lakes) g.add(flat(grow(l.p, l.x, l.z, 0.75), 0.206, sand), flat(l.p, 0.214, k.water(0x3a9bb0, 0.12, 0.12)));
  if (L.sea.length) {
    /* a beach all along the coast, then the water, over the edge of the district sheets */
    const beach = L.sea.map(([x, z]): P2 => { const l = Math.hypot(x, z) || 1; return l > 300 ? [x, z] : [x - (x / l) * 1.7, z - (z / l) * 1.7]; });
    g.add(flat(beach, 0.206, sand), flat(L.sea, 0.216, k.water(0x2b8fb8, 0.06, 0.06)));
  }
  if (L.river.length) {
    const band = (w: number) => {
      const a: P2[] = [], b: P2[] = [];
      L.river.forEach((p, i) => {
        const q = L.river[Math.min(i + 1, L.river.length - 1)], o = L.river[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[1] - o[1], n = Math.hypot(dx, dz) || 1;
        a.push([p[0] - (dz / n) * w, p[1] + (dx / n) * w]);
        b.push([p[0] + (dz / n) * w, p[1] - (dx / n) * w]);
      });
      return [...a, ...b.reverse()];
    };
    g.add(flat(band(WIDE + 0.7), 0.206, sand), flat(band(WIDE), 0.214, k.water(0x4f8fa8, 0.12, 0.12)));
    /* a bridge where each avenue meets it */
    const mid = L.river.filter((_, i) => i % 9 === 4 && i > 4 && i < L.river.length - 6);
    for (const [x, z] of mid) {
      const o = k.box(2, 0.3, WIDE * 2 + 2.6, 0xcfc4ae, x, 0.36, z);
      const i = L.river.findIndex((p) => p[0] === x && p[1] === z), a = L.river[i - 1], b = L.river[i + 1];
      o.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2;
      g.add(o);
    }
  }
  /* ---- houses and trees, in a handful of batches: near ones have every window, far ones are simple ---- */
  const gate: [number, number, number] = [0, -R - 5, 7.5],
    { homes, trees, paved } = houses(L, R, [...plots.map(([x, z]): [number, number, number] => [x, z, clear]), gate], home);
  type Part = [number, number, number, number, number, number, number];
  const near: Part[] = [], away: Part[] = [], lit: Part[] = [], leaves: Part[] = [], /** what wears a holder's colour: softly from the campus, in full from above */ calm: Part[] = [], bold: Part[] = [];
  /* each block of the town's grid stands on its own pavement, up to the kerb of the streets round it (streets.ts) */
  const slab = LINE - HALF;
  for (const [x, z, a, b] of paved) near.push([x + (a * slab) / 2, 0.205, z + (b * slab) / 2, slab, 0.05, slab, 0xc9c3b8]);
  for (const h of homes) {
    const close = Math.max(Math.abs(h.x), Math.abs(h.z)) - R < (k.low ? 12 : 24), to = close ? near : away, s = streets?.[h.i], fought = !!s && !s.locked,
      whose = !fought ? 0 : h.t * 100 < s!.share ? look.you : s!.them == null || h.t * 100 >= 100 - s!.them ? look.rival : 0, dim = shade(h.i), roof = dim ? k.mix(ROOF, DIM, 0.5) : ROOFS[h.k % 4], tall = h.style === 'glass' && h.floors > 2, H = 0.74 * h.floors,
      wall0 = tall ? GLASS[h.k % 3] : h.style === 'hill' ? 0xf4ede0 : k.mix(h.style === 'mid' ? [0xb4604b, 0x7d8fab, 0xe2b684, 0xa9a2ab][h.k % 4] : CREAM[h.k % 4], look.wall, 0.25),
      wall = dim ? k.mix(wall0, DIM, 0.5) : wall0;
    to.push([h.x, 0.2 + H / 2, h.z, h.w, H, h.d, wall]);
    const bands = close || h.floors < 4 ? 1 : 2;
    if (close || !k.low) for (let n = 0; n < h.floors; n += bands) {
      const p: Part = [h.x, 0.56 + n * 0.74, h.z, h.w + 0.04, tall ? 0.2 : 0.36, h.d + 0.04, tall ? 0xe8f2f4 : INK];
      ((h.k + n * 3) % 5 < 2 && !tall ? lit : to).push(p);
    }
    /* a roof, or an awning: as it is, or in the colour of whoever this customer buys from */
    const worn = (x: number, y: number, z: number, w: number, t: number, d: number, was: number, some: number) => {
      if (!whose) return void to.push([x, y, z, w, t, d, was]);
      calm.push([x, y, z, w, t, d, k.mix(was, whose, some)]);
      bold.push([x, y, z, w, t, d, k.mix(whose, ROOF, 0.18)]);
    };
    worn(h.x, 0.27 + H, h.z, h.w * 1.07, 0.15, h.d * 1.07, roof, 0.07);
    if (h.style === 'hill' || (h.style !== 'glass' && h.k % 3 === 0)) {
      worn(h.x, 0.46 + H, h.z, h.w * 0.86, 0.24, h.d * 0.8, 0xb5705a, 0.07);
      worn(h.x, 0.68 + H, h.z, h.w * 0.8, 0.22, h.d * 0.46, 0xa8644f, 0.07);
    } else if (close) to.push([h.x + h.w * 0.18, 0.5 + H, h.z - h.d * 0.12, h.w * 0.3, 0.36, h.d * 0.3, h.k % 2 ? 0xa9b0b6 : 0x8b939b]);
    if (close && h.floors < 4) worn(h.x, 0.92, h.z + h.d / 2 + 0.2, h.w * 0.74, 0.09, 0.5, h.k % 2 ? 0xdb865b : 0xfac460, 0.85);
  }
  for (const t of trees) {
    near.push([t.x, 0.65, t.z, 0.16, 0.95, 0.16, 0x634841]);
    leaves.push([t.x, 1.4 + t.s * 0.2, t.z, 0.92 * t.s, t.s, 0.92 * t.s, t.k % 9 === 0 ? 0xe58b66 : [0x397366, 0x4d8a5c, 0x5f9a58][t.k % 3]]);
  }
  /* a green belt just outside town */
  L.rim.forEach(([x, z], i) => { for (const o of [1.045, 1.09]) { const q = o + wob(x + i, z) * 0.012; if (L.sea.length && (inside(L.sea, x * q, z * q) || nearLine(L.sea, x * q, z * q, true) < 2)) continue; leaves.push([x * q, 1, z * q, 1.15, 1.25, 1.15, i % 3 ? 0x4d8a5c : 0x397366]); } });
  const batch = (list: Part[], geo: any, m: any, cast: boolean) => {
    if (!list.length) return null;
    const o = new T.InstancedMesh(geo, m, list.length), M = new T.Matrix4(), c = new T.Color();
    list.forEach(([x, y, z, w, h, d, col], i) => {
      o.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z));
      o.setColorAt(i, c.set(col));
    });
    o.castShadow = cast;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const plain = () => new T.MeshStandardMaterial({ roughness: 0.85 });
  batch(near, new T.BoxGeometry(), plain(), !k.low);
  batch(lit, new T.BoxGeometry(), k.lit, false);
  const soft = batch(calm, new T.BoxGeometry(), plain(), false), full = batch(bold, new T.BoxGeometry(), plain(), false);
  if (full) full.visible = false;
  /* the far side of town throws shadows only when you stand back and look at it */
  const cast = [batch(away, new T.BoxGeometry(), plain(), false), batch(leaves, new T.IcosahedronGeometry(1, 0), plain(), !k.low)].filter(Boolean);

  /* ---- what each district is known for, its flag and its name ---- */
  /* flags and landmarks do not move: they are joined into a few meshes, or every one of their parts is work in every frame */
  const still = new T.Group(), poles = new T.Group(), big: Name[] = [], named = (n: string, o: any): Name => ({ n, w: o.scale.x + 0.6, h: o.scale.y + 0.5, x: o.position.x, y: o.position.y, z: o.position.z });
  const push = streets ? streets.findIndex((s) => s.next && !s.locked) : -1;
  L.sites.forEach((s, i) => {
    if (s.mark) {
      const m = mark(k, s.mark);
      m.position.set(s.x, 0.2, s.z);
      m.scale.setScalar(4.7);
      m.rotation.y = 0.35;
      still.add(m);
    }
    const q = streets?.[i], fought = !!q && !q.locked, col = fought && q!.side !== 'open' ? look[q!.side as 'you' | 'rival'] : 0xf2f4f8;
    if (fought) {
      const f = new T.Group();
      f.add(k.cyl(0.22, 0.3, 15, 0xf4f1ea, 0, 7.5, 0, 7));
      if (q!.side === 'you') f.add(k.box(6.2, 3.8, 0.2, col, 3.2, 12.8, 0));
      else if (q!.side === 'rival') f.add(k.box(4, 3.8, 0.2, col, 2.1, 12.8, 0), k.box(2.2, 1.2, 0.2, col, 5.1, 14.1, 0), k.box(2.2, 1.2, 0.2, col, 5.1, 11.5, 0));
      else f.add(k.box(3.6, 2.2, 0.2, col, 1.9, 9.6, 0));
      f.position.set(s.x + 5.4, 0.2, s.z + 3);
      f.rotation.y = 0.56;
      poles.add(f);
    }
    const lb = i === home && look.home ? tag(T, `Home · ${s.n}`, '#7a4300', '#ffffff', k.low ? 7.6 : 5.8) : tag(T, s.n + (q && q.locked > 0 ? ` · HQ ${q.locked}` : ''), !q || q.locked ? '#33475a' : i === push ? '#5a2bb8' : '#14263a', '#ffffff', k.low ? 7.6 : 5.8);
    lb.position.set(s.x, fought ? 20 : 15.5, s.z);
    big.push(named(s.n, lb));
    far.add(lb);
  });
  const me = tag(T, look.co, '#ffb52e', '#241700', k.low ? 7.6 : 5.8);
  me.position.set(0, 17, 0);
  big.push(named('', me));
  far.add(me);
  /* the neighbourhoods inside: smaller, plain lettering, and only from far away */
  const small = L.hoods.map((h) => {
    const lb = tag(T, h.n, '', '#14263a', k.low ? 5.4 : 4.1);
    lb.position.set(h.x, 4, h.z);
    lb.renderOrder = 10;
    far.add(lb);
    return lb;
  });
  settle(small.map((o, i) => named(L.hoods[i].n, o)), big).forEach((n, i) => small[i].position.set(n.x, n.y, n.z));
  k.bake(still);
  k.bake(poles);
  g.add(still);
  far.add(poles);
  /* ---- the rival's push: over the border from the street next to it, if the rival holds that one, or from outside town: never across the campus ---- */
  const arrows: any[] = [];
  let step = (_t: number) => {};
  if (push >= 0) {
    const to = L.sites[push], from = [push + 1, push + 7].map((i) => i % 8).filter((i) => streets![i].side === 'rival' && !streets![i].locked).map((i) => L.sites[i])[0],
      a = from || { x: to.x * 1.65, z: to.z * 1.65 }, dx = to.x - a.x, dz = to.z - a.z, l = Math.hypot(dx, dz), geo = new T.ConeGeometry(1.5, 4.4, 4).rotateX(Math.PI / 2), m = new T.MeshStandardMaterial({ color: look.rival, emissive: look.rival, emissiveIntensity: 0.35, flatShading: true });
    for (let i = 0; i < 12; i++) {
      const o = new T.Mesh(geo, m);
      o.rotation.y = Math.atan2(dx, dz);
      arrows.push(o);
      far.add(o);
    }
    step = (t) => arrows.forEach((o, i) => {
      const lane = (i % 3) - 1, f = ((Math.floor(i / 3) / 4 + t * 0.16 + (lane ? 0 : 0.05)) % 1) * 0.84 + 0.1;
      o.position.set(a.x + dx * f - (dz / l) * lane * 4.4, 9 + Math.sin(f * Math.PI) * 6, a.z + dz * f + (dx / l) * lane * 4.4);
      o.scale.setScalar(Math.min(1, Math.sin(f * Math.PI) * 2.2));
    });
    step(0.3);
  }
  return {
    g, pads, lm: L.lm,
    wide(on: boolean) {
      if (soft && full) { soft.visible = !on; full.visible = on; }
      for (const [m, near, full] of paint) m.color.copy(on ? full : near);
      far.visible = on; for (const o of cast) o.castShadow = on && !k.low; },
    step(t: number) { if (!k.still && far.visible) step(t); },
  };
}
/** A name on the map, as wide as the word is. Without a background it is plain lettering with a light edge, like a printed map. */
function tag(T: any, text: string, bg: string, fg: string, h: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, font = `${bg ? 700 : 600} 62px "Atkinson Hyperlegible Next",sans-serif`, s = text.slice(0, 30);
  x.font = font;
  const w = Math.ceil(x.measureText(s).width) + 64;
  c.width = w;
  c.height = 100;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if (bg) {
    x.fillStyle = bg;
    x.beginPath();
    x.roundRect(2, 2, w - 4, 96, 26);
    x.fill();
  } else {
    x.lineJoin = 'round';
    x.lineWidth = 15;
    x.strokeStyle = '#fffaf0';
    x.strokeText(s, w / 2, 52);
  }
  x.fillStyle = fg;
  x.fillText(s, w / 2, 52);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const o = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false, toneMapped: false }));
  o.scale.set((h * w) / 100, h, 1);
  o.renderOrder = 11;
  return o;
}

/* ---- the landmarks: about two units across, scaled up where they stand ---- */
function mark(k: Kit, kind: string) {
  const { T, mat } = k, g = new T.Group(), wall = 0xf0e2c6, sand = 0xe0b978, white = 0xfbf5e9, red = 0xc4573b, green = 0x4f9469, dark = 0x2e4852, glass = 0x5aa7c4;
  const add = (o: any) => (g.add(o), o), box = (w: number, h: number, d: number, c: any, x = 0, y = 0, z = 0) => add(k.box(w, h, d, c, x, y + h / 2, z)), cyl = (a: number, b: number, h: number, c: any, x = 0, y = 0, z = 0, n = 12) => add(k.cyl(a, b, h, c, x, y + h / 2, z, n)),
    cone = (r: number, h: number, c: any, x = 0, y = 0, z = 0, n = 4) => { const o = add(k.cyl(0, r, h, c, x, y + h / 2, z, n)); if (n === 4) o.rotation.y = Math.PI / 4; return o; };
  if (kind === 'cyber') {
    cyl(0.62, 0.62, 1.9, glass, 0, 0, 0, 22);
    for (let y = 0.3; y < 1.9; y += 0.38) cyl(0.65, 0.65, 0.07, white, 0, y, 0, 22);
    cyl(0.3, 0.3, 0.4, white, 0, 1.9);
    for (const x of [-1, 1]) for (let y = 0; y < 1.3; y += 0.42) { box(0.55, 0.36, 0.6, glass, x * 1.02, y, 0.2); box(0.6, 0.06, 0.65, white, x * 1.02, y + 0.36, 0.2); }
  } else if (kind === 'campus' || kind === 'offices') {
    const s = kind === 'campus' ? 1 : 0.62;
    for (const [x, z, h, w] of [[-0.7, 0, 2.3, 0.55], [0.1, -0.35, 2.9, 0.6], [0.8, 0.25, 1.9, 0.55]]) for (let y = 0; y < h * s; y += 0.42) { box(w, 0.36, w, glass, x, y, z); box(w + 0.05, 0.06, w + 0.05, white, x, y + 0.36, z); }
    cyl(0.45, 0.45, 0.3, white, -0.1, 0, 0.72, 20);
  } else if (kind === 'fort') {
    cyl(0.62, 1.3, 0.62, green, 0, 0, 0, 11);
    cyl(0.62, 0.7, 0.38, sand, 0, 0.52, 0, 10);
    box(0.62, 0.36, 0.5, sand, 0, 0.86);
    box(0.3, 0.2, 0.26, wall, 0, 1.22);
    for (let i = 0; i < 9; i++) cyl(0.12, 0.14, 0.42, sand, Math.cos(i * 0.698) * 1.08, 0, Math.sin(i * 0.698) * 1.08, 8);
  } else if (kind === 'villa') {
    for (const [x, z] of [[-0.55, 0.2], [0.45, -0.35], [0.4, 0.6]]) { box(0.6, 0.42, 0.5, white, x, 0.12, z); box(0.62, 0.14, 0.52, dark, x, 0.27, z); cone(0.5, 0.3, red, x, 0.54, z); }
    cyl(1.05, 1.2, 0.12, green, 0, 0, 0, 14);
  } else if (kind === 'clock') {
    box(0.9, 0.22, 0.9, sand); box(0.42, 1.6, 0.42, wall, 0, 0.2); box(0.54, 0.09, 0.54, sand, 0, 1.8); box(0.36, 0.28, 0.36, wall, 0, 1.89); cone(0.32, 0.45, red, 0, 2.17);
    for (let i = 0; i < 4; i++) { const c = add(new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.03, 18).rotateX(Math.PI / 2), mat(dark))); c.position.set(Math.sin((i * Math.PI) / 2) * 0.216, 1.48, Math.cos((i * Math.PI) / 2) * 0.216); c.rotation.y = (i * Math.PI) / 2; }
  } else if (kind === 'stadium') {
    const o = add(new T.Mesh(new T.CylinderGeometry(1.1, 0.84, 0.55, 28, 1, true), mat(0xf4ead4, { side: T.DoubleSide }))); o.position.y = 0.28; o.scale.z = 0.8; o.castShadow = true;
    cyl(0.78, 0.78, 0.06, green, 0, 0, 0, 28).scale.z = 0.8;
    for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) { cyl(0.025, 0.035, 1.3, dark, x, 0, z, 6); box(0.32, 0.18, 0.07, white, x, 1.25, z); }
  } else if (kind === 'market') {
    for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.66, z = i < 3 ? -0.4 : 0.4; box(0.48, 0.3, 0.42, wall, x, 0, z); cone(0.42, 0.24, [red, white, sand][i % 3], x, 0.3, z); }
  } else if (kind === 'cafes') {
    for (const [x, z] of [[-0.5, 0], [0.5, 0.15], [0, -0.7]]) { box(0.66, 0.55, 0.5, wall, x, 0, z); box(0.7, 0.05, 0.28, red, x, 0.36, z + 0.34); box(0.7, 0.07, 0.54, white, x, 0.55, z); }
    for (const x of [-0.7, -0.2, 0.3, 0.8]) { cyl(0.012, 0.012, 0.3, dark, x, 0, 0.75, 5); cone(0.17, 0.1, sand, x, 0.28, 0.75, 8); }
  } else if (kind === 'glasshouse') {
    box(2.1, 0.13, 0.95, white); box(0.95, 0.13, 1.5, white);
    for (const r of [0, Math.PI / 2]) { const o = add(new T.Mesh(new T.CylinderGeometry(0.42, 0.42, r ? 1.4 : 2, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), mat(0x8fd0dc))); o.position.y = 0.13; o.rotation.y = r; o.castShadow = true; }
    cyl(0.16, 0.2, 0.22, white, 0, 0.5);
  } else if (kind === 'temple') {
    for (let i = 0; i < 6; i++) box(0.95 - i * 0.12, 0.27, 0.7 - i * 0.08, i % 2 ? sand : wall, 0, i * 0.27);
    cyl(0.04, 0.12, 0.25, 0xf0b23c, 0, 1.62); box(1.1, 0.4, 0.9, wall, 0, 0, -0.85);
  } else if (kind === 'sealink') {
    /* two towers in the shape of an upturned V, and the cables that hold the road */
    box(3.4, 0.09, 0.4, 0x59606e, 0, 0.4);
    for (const x of [-0.75, 0.75]) {
      for (const z of [-0.2, 0.2]) { const o = add(k.box(0.09, 2.1, 0.09, white, x, 1.05, z)); o.rotation.x = z > 0 ? -0.19 : 0.19; }
      for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const l = Math.hypot(i * 0.15, 1.2 - i * 0.05), o = add(k.box(0.022, l, 0.022, wall, x + s * i * 0.075, 0.45 + (1.5 - i * 0.05) / 2, 0)); o.rotation.z = s * Math.atan2(i * 0.15, 1.35); }
    }
    for (const x of [-1.6, 1.6]) box(0.16, 0.4, 0.3, wall, x);
  } else if (kind === 'factory') {
    for (let i = 0; i < 3; i++) { box(0.62, 0.5, 1.1, wall, -0.65 + i * 0.64); const o = add(k.box(0.66, 0.08, 1.14, red, -0.65 + i * 0.64, 0.6, 0)); o.rotation.z = 0.26; }
    for (const [x, h] of [[0.95, 1.9], [1.25, 1.5]]) { cyl(0.09, 0.14, h, 0xb4604b, x, 0, -0.6, 10); cyl(0.1, 0.1, 0.14, white, x, h - 0.3, -0.6, 10); }
    cyl(0.26, 0.26, 0.5, glass, 1.05, 0, 0.35, 14);
  } else if (kind === 'circle') {
    /* a round park with white arcades on both sides of the road round it */
    cyl(0.55, 0.55, 0.1, green, 0, 0, 0, 24);
    for (let i = 0; i < 20; i++) if (i % 5) { const t = (i * Math.PI) / 10, o = add(k.box(0.36, 0.42, 0.26, white, Math.cos(t) * 1.15, 0.21, Math.sin(t) * 1.15)), q = add(k.box(0.4, 0.06, 0.3, sand, Math.cos(t) * 1.15, 0.45, Math.sin(t) * 1.15)); o.rotation.y = q.rotation.y = Math.PI / 2 - t; }
    cyl(0.03, 0.03, 1.5, dark, 0, 0, 0, 6);
    box(0.44, 0.2, 0.03, 0xe58b66, 0.22, 1.25);
  } else if (kind === 'minar') {
    /* a tall fluted tower that narrows as it climbs, with a gallery at every storey */
    let y = 0;
    [[0.42, 0.34, 0.95], [0.33, 0.27, 0.7], [0.26, 0.21, 0.55], [0.2, 0.16, 0.4], [0.15, 0.11, 0.3]].forEach(([a, b, h], i) => { cyl(b, a, h, i > 2 ? wall : 0xc67a52, 0, y, 0, 12); cyl(b + 0.09, b + 0.05, 0.07, sand, 0, y + h, 0, 12); y += h + 0.05; });
    for (const x of [-0.9, 0.9]) box(0.16, 0.7, 0.5, sand, x, 0, 0.5);
  } else if (kind === 'flyover') {
    for (const r of [0, 1]) { const o = add(new T.Mesh(new T.TorusGeometry(1.2, 0.1, 5, 30, Math.PI * 1.1).rotateX(Math.PI / 2), mat(0x59606e))); o.position.y = 0.45 + r * 0.32; o.rotation.y = r * 2.1; o.castShadow = true; }
    for (let i = 0; i < 9; i++) cyl(0.045, 0.06, 0.45 + (i % 2) * 0.3, white, Math.cos(i * 0.42 + 0.1) * 1.2, 0, -Math.sin(i * 0.42 + 0.1) * 1.2, 7);
  }
  return g;
}
