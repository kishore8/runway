/*
 * The four landmarks and the company's own house, as 3D models. Drawn with the city's own box and cylinder helpers, which
 * game-ui.ts hands over with three.js, so this file has no copy of either. Each is about 6 across and stands on y = 0.
 * `day` 0..1 is how much of it is built: below 1 it is a building site with a crane.
 */
type Kit = { T: any; box: (...a: any[]) => any; cyl: (...a: any[]) => any };
const STONE = 0xe9dfcb, DARK = 0x25344a, GLASS = 0x7fb4d6, GOLD = 0xffc65c, STEEL = 0xaab4c2, GREEN = 0x4d8a5b;

function crane(g: any, { box }: Kit, h: number) {
  g.add(box(0.22, h, 0.22, 0xf2b632, -2.2, h / 2, -1.6), box(4.6, 0.18, 0.18, 0xf2b632, -0.4, h, -1.6), box(0.7, 0.5, 0.5, 0x5b6472, -2.9, h - 0.1, -1.6), box(0.04, h * 0.45, 0.04, 0xdddddd, 1.5, h * 0.77, -1.6), box(0.6, 0.35, 0.6, 0xb8653c, 1.5, h * 0.53, -1.6));
}
function site(g: any, k: Kit, done: number) {
  const { box } = k, n = 1 + Math.floor(done * 4);
  g.add(box(6.4, 0.16, 5.6, 0x9c8465, 0, 0.1, 0));
  for (let i = 0; i < n; i++) {
    g.add(box(4, 0.12, 3.2, STEEL, 0.3, 0.85 * (i + 1), 0.4));
    for (const x of [-1.6, 0.3, 2.2]) for (const z of [-1, 1.8]) g.add(box(0.16, 0.85, 0.16, 0xc98a4b, x, 0.85 * i + 0.43, z));
  }
  crane(g, k, 4.2 + n * 0.8);
}
const MODELS: Record<string, (g: any, k: Kit, paint: number) => void> = {
  metro(g, { T, box, cyl }, paint) {
    /* a barrel roof of glass over two platforms, with a train standing in it */
    g.add(box(6.4, 0.5, 4.2, STONE, 0, 0.25, 0), box(6.2, 0.9, 0.9, 0xe9edf4, 0, 1, 0), box(6.22, 0.22, 0.92, paint, 0, 0.85, 0), box(6.24, 0.3, 0.7, DARK, 0, 1.2, 0));
    for (let i = 0; i < 6; i++) {
      const r = new T.Mesh(new T.TorusGeometry(2, 0.09, 6, 18, Math.PI), new T.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.5 }));
      r.position.set(-2.9 + i * 1.16, 0.55, 0);
      r.rotation.y = Math.PI / 2;
      g.add(r);
    }
    const roof = new T.Mesh(new T.CylinderGeometry(1.95, 1.95, 5.9, 20, 1, true, -Math.PI / 2, Math.PI), new T.MeshStandardMaterial({ color: GLASS, transparent: true, opacity: 0.42, side: T.DoubleSide, roughness: 0.2 }));
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = Math.PI / 2;
    roof.position.y = 0.55;
    g.add(roof);
    g.add(cyl(0.1, 0.1, 4.2, STEEL, 3.5, 2.1, 2, 8), box(1.5, 1.5, 0.16, paint, 3.5, 4.4, 2), box(0.9, 0.3, 0.2, 0xffffff, 3.5, 4.4, 2));
  },
  hospital(g, { box, cyl }, paint) {
    g.add(box(5.6, 1.5, 4, 0xf3f4f1, 0, 0.75, 0), box(2.6, 4.6, 3, 0xf3f4f1, -1, 2.3, -0.3));
    for (let i = 0; i < 5; i++) g.add(box(2.64, 0.34, 3.04, GLASS, -1, 0.9 + i * 0.8, -0.3));
    g.add(box(0.4, 1.5, 0.14, 0xd8433f, -1, 3.6, 1.28), box(1.5, 0.4, 0.14, 0xd8433f, -1, 3.6, 1.28));
    g.add(cyl(1.05, 1.05, 0.12, 0x47566b, 1.7, 1.58, 0, 24), box(0.16, 0.05, 0.9, 0xffffff, 1.4, 1.67, 0), box(0.16, 0.05, 0.9, 0xffffff, 2, 1.67, 0), box(0.6, 0.05, 0.16, 0xffffff, 1.7, 1.67, 0));
    g.add(box(2, 0.14, 1.2, paint, 0.6, 1.1, 2.4), box(0.9, 0.55, 0.5, 0xffffff, 0.9, 0.35, 2.7), box(0.92, 0.12, 0.52, 0xd8433f, 0.9, 0.4, 2.7));
  },
  school(g, { T, box, cyl }, paint) {
    /* two red-brick wings, a portico, and a clock tower */
    const brick = 0xb0573f;
    g.add(box(6.4, 0.14, 5, GREEN, 0, 0.08, 0.4));
    for (const x of [-2, 2]) {
      g.add(box(2.4, 2, 2.2, brick, x, 1.05, -0.6), box(2.6, 0.18, 2.4, STONE, x, 2.1, -0.6));
      for (const y of [0.75, 1.5]) g.add(box(2, 0.36, 2.24, DARK, x, y, -0.6));
    }
    g.add(box(1.9, 2.5, 2.4, STONE, 0, 1.25, -0.6));
    for (let i = 0; i < 4; i++) g.add(cyl(0.11, 0.13, 1.9, 0xffffff, -0.75 + i * 0.5, 0.95, 0.85, 10));
    g.add(box(2.1, 0.22, 0.9, STONE, 0, 2, 0.75), box(1.05, 2.4, 1.05, brick, 0, 3.6, -0.6));
    const top = new T.Mesh(new T.ConeGeometry(0.95, 1.3, 4), new T.MeshStandardMaterial({ color: paint, roughness: 0.7 }));
    top.position.set(0, 5.45, -0.6);
    top.rotation.y = Math.PI / 4;
    g.add(top);
    const clock = cyl(0.36, 0.36, 0.1, 0xfff6dd, 0, 4.2, -0.05, 20);
    clock.rotation.x = Math.PI / 2;
    g.add(clock);
  },
  stadium(g, { T, box, cyl }, paint) {
    const ring = (r: number, y: number, h: number, col: number) => {
      const m = new T.Mesh(new T.CylinderGeometry(r, r * 0.86, h, 36, 1, true), new T.MeshStandardMaterial({ color: col, side: T.DoubleSide, roughness: 0.75 }));
      m.position.y = y;
      m.scale.z = 0.8;
      g.add(m);
    };
    const pitch = cyl(2.3, 2.3, 0.1, 0x3f9a4d, 0, 0.2, 0, 32);
    pitch.scale.z = 0.8;
    g.add(pitch, box(2.4, 0.03, 0.05, 0xffffff, 0, 0.27, 0), box(0.5, 0.04, 1.7, 0xd9c08a, 0, 0.27, 0));
    ring(2.7, 0.6, 1, paint);
    ring(3.15, 1.25, 1.3, 0xe7ebf1);
    ring(3.4, 1.95, 0.35, STEEL);
    for (const [x, z] of [[-2.8, -2.2], [2.8, -2.2], [-2.8, 2.2], [2.8, 2.2]]) g.add(cyl(0.07, 0.1, 4.6, STEEL, x, 2.3, z, 6), box(1, 0.6, 0.14, 0xfff3c4, x, 4.7, z));
  },
};
/* the house: three floors, each path in its own shape */
function house(g: any, { T, box, cyl }: Kit, path: string, lvl: number) {
  g.add(box(5.6, 0.4, 4.6, STONE, 0, 0.2, 0));
  if (path === 'deep') {
    for (let i = 0; i < lvl; i++) {
      const w = 4.4 - i * 1, y = 0.4 + i * 2.2;
      g.add(box(w - 0.7, 1.9, w - 1.1, 0x1f4f63, 0, y + 0.95, 0), box(w, 0.28, w - 0.4, 0xd9a441, 0, y + 2.05, 0));
      for (let j = 0; j < 5; j++) for (const s of [-1, 1]) g.add(cyl(0.12, 0.14, 1.9, 0xfff6e2, -w / 2 + 0.3 + (j * (w - 0.6)) / 4, y + 0.95, s * (w / 2 - 0.4), 8));
    }
    if (lvl === 3) {
      const d = new T.Mesh(new T.SphereGeometry(0.95, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: GOLD, metalness: 0.5, roughness: 0.35 }));
      d.position.y = 7.15;
      g.add(d, cyl(0.04, 0.04, 1.2, GOLD, 0, 8.5, 0, 6));
    }
  } else if (path === 'wide') {
    for (let i = 0; i < lvl * 2; i++) {
      const b = box(3.5 - i * 0.18, 1.25, 2.6 - i * 0.1, i % 2 ? 0xf1f4f8 : 0x2f7fb5, 0, 1.05 + i * 1.35, 0);
      b.rotation.y = i * 0.38;
      g.add(b);
    }
    if (lvl === 3) g.add(cyl(1.3, 1.3, 0.14, GOLD, 0, 8.55, 0, 28));
  } else {
    g.add(cyl(1.5, 1.8, 1.2, DARK, 0, 1, 0, 20), cyl(0.42, 0.7, lvl * 2.6, 0xe7ebf1, 0, 1.6 + lvl * 1.3, 0, 14));
    for (let i = 0; i < lvl; i++) {
      const y = 3.2 + i * 2.2;
      g.add(cyl(1.35 - i * 0.2, 1 - i * 0.2, 0.55, 0x2f7fb5, 0, y, 0, 24), cyl(1.42 - i * 0.2, 1.42 - i * 0.2, 0.1, GOLD, 0, y + 0.33, 0, 24));
      const a = (i * Math.PI) / 3;
      g.add(cyl(0.05, 0.05, 1.2 + y, STEEL, Math.cos(a) * 2.2, 0.6 + y / 2, Math.sin(a) * 1.8, 6));
    }
    if (lvl === 3) g.add(cyl(0.03, 0.08, 1.8, 0xd8433f, 0, 10.2, 0, 6));
  }
}
export type Spot = { id: string; a: number; done: number; lvl?: number; path?: string; paint: number; name: string };
export function landmarkMesh(k: Kit, s: Spot) {
  const g = new k.T.Group();
  if (s.id === 'house') house(g, k, s.path || 'deep', s.lvl || 1);
  else if (s.done < 1) site(g, k, s.done);
  else MODELS[s.id]?.(g, k, s.paint);
  if (s.id === 'house' && s.done < 1) crane(g, k, 5 + (s.lvl || 1) * 2);
  g.traverse((m: any) => { if (m.isMesh) m.castShadow = true; });
  return g;
}
/** Where it stands: beside its district's flag, just behind the first row of houses. The street leaves the plot empty. */
export function spotAt(a: number, R: number): [number, number] {
  const k = (R + 6.4) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  return [Math.cos(a) * k, Math.sin(a) * k];
}
/** Houses whose middle is this close to a landmark's make room for it. */
export const CLEAR = 5.2;
