// The 3D campus: a small floating diorama of the company, seen from an isometric game camera.
// Your plot sits left of the road, the rival's tower across it. Everything reflects real state:
// a house while you are small, office floors as the team grows, windows lit by morale, server racks
// blinking (red when overloaded), customers walking in. Renders only while visible, at most 30 fps.
import * as THREE from 'three';
import type { CampusModel } from './campus-model';

const COL = {
  grass: 0x5fbf86, grass2: 0xd9f0c4, earth: 0x5e4b8f, earth2: 0x4a3a78, road: 0x3d3480, lane: 0xfff3dc,
  wall: 0xfff3dc, roof: 0xff6b5b, door: 0xffb52e, office: 0x463a8c, glass: 0x2a2160, lit: 0xffd277, sign: 0xffb52e,
  rack: 0x2f3f72, ledOk: 0x7ef0b5, ledHot: 0xff5f5f, rival: 0x6b5f8f, rivalLit: 0xff8a80, rivalSign: 0xd93d33,
  trunk: 0x8a5a3c, leaf: 0x2fae7a, leaf2: 0x3fc48a, lamp: 0x1d1745, bulb: 0xffe2a6,
  skin: [0xc98d62, 0xa8714c, 0xd29b70, 0x9c6a45], shirt: [0xffb52e, 0x19c2a6, 0xff5f5f, 0x8fd3ff, 0xb28bff, 0xffffff],
};

export function mountCampus(el: HTMLElement, first: CampusModel) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0); // the card's dusk gradient shows through
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);

  // three r155+ uses physical light units (about π times the old ones); the preview runs r128
  const L = Number(String(THREE.REVISION).replace(/\D/g, '')) >= 155 ? Math.PI : 1;
  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x5a4a98, 0.75 * L));
  const sun = new THREE.DirectionalLight(0xffd2a0, 0.95 * L);
  sun.position.set(-10, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 70;
  scene.add(sun);

  // materials and shared shapes (no CapsuleGeometry: the preview runs an older three)
  const mats: THREE.Material[] = [];
  const mat = (color: number, extra: Record<string, unknown> = {}) => {
    const x = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra }); mats.push(x); return x;
  };
  const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), cone4 = new THREE.ConeGeometry(0.75, 1, 4), cone = new THREE.ConeGeometry(0.5, 1, 7);
  const ball = new THREE.SphereGeometry(0.5, 14, 10), ico = new THREE.IcosahedronGeometry(0.5, 0);
  const geos: THREE.BufferGeometry[] = [box, cyl, cone4, cone, ball, ico];
  const m = {
    grass: mat(COL.grass), grass2: mat(COL.grass2), earth: mat(COL.earth), earth2: mat(COL.earth2), road: mat(COL.road), lane: mat(COL.lane),
    wall: mat(COL.wall), roof: mat(COL.roof), door: mat(COL.door), office: mat(COL.office, { roughness: 0.6 }), glass: mat(COL.glass, { roughness: 0.3 }),
    lit: mat(COL.lit, { emissive: COL.lit, emissiveIntensity: 0.9 }), sign: mat(COL.sign, { emissive: COL.sign, emissiveIntensity: 0.35 }),
    rack: mat(COL.rack, { roughness: 0.5 }), ledOk: mat(COL.ledOk, { emissive: COL.ledOk, emissiveIntensity: 1 }), ledHot: mat(COL.ledHot, { emissive: COL.ledHot, emissiveIntensity: 1 }),
    rival: mat(COL.rival, { roughness: 0.6 }), rivalLit: mat(COL.rivalLit, { emissive: COL.rivalLit, emissiveIntensity: 0.7 }), rivalSign: mat(COL.rivalSign, { emissive: COL.rivalSign, emissiveIntensity: 0.5 }),
    trunk: mat(COL.trunk), leaf: mat(COL.leaf), leaf2: mat(COL.leaf2), lamp: mat(COL.lamp), bulb: mat(COL.bulb, { emissive: COL.bulb, emissiveIntensity: 1.2 }),
  };
  const skins = COL.skin.map((c) => mat(c)), shirts = COL.shirt.map((c) => mat(c));

  const put = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, parent: THREE.Object3D = scene, shadow = true) => {
    const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  };

  // the island: grass on a thick purple base, a road down the middle with lane marks, a path to your door
  const island = new THREE.Group(); scene.add(island);
  put(box, m.grass, 0, -0.25, 0, 28, 0.5, 20, island, false);
  put(box, m.earth, 0, -1.4, 0, 27.4, 1.8, 19.4, island, false);
  put(box, m.earth2, 0, -2.6, 0, 26, 0.8, 18, island, false);
  put(box, m.road, 3.2, 0.02, 0, 3.6, 0.06, 20, island, false);
  for (let i = -4; i <= 4; i++) put(box, m.lane, 3.2, 0.07, i * 2.2, 0.18, 0.02, 1.1, island, false);
  put(box, m.grass2, -2.05, 0.03, 4.5, 6.9, 0.04, 0.9, island, false);
  put(box, m.grass2, -5.5, 0.03, 2.9, 0.9, 0.04, 3.2, island, false);

  // trees and lamps around the edges
  const tree = (x: number, z: number, s: number, kind: number) => {
    put(cyl, m.trunk, x, 0.5 * s, z, 0.28 * s, 1 * s, 0.28 * s, island);
    if (kind === 0) put(ico, m.leaf, x, 1.45 * s, z, 1.5 * s, 1.5 * s, 1.5 * s, island);
    else { put(cone, m.leaf2, x, 1.35 * s, z, 1.4 * s, 1.5 * s, 1.4 * s, island); put(cone, m.leaf, x, 2.05 * s, z, 1.05 * s, 1.2 * s, 1.05 * s, island); }
  };
  [[-12, -7, 1.1, 0], [-12.3, 6.5, 0.9, 1], [-10, 1.5, 0.8, 0], [-1.5, 8, 1, 0], [11.5, 7.5, 1, 1], [12, 3, 0.85, 0], [-9, -8.2, 0.8, 1], [0.5, -8.3, 0.9, 1]]
    .forEach(([x, z, s, k]) => tree(x, z, s, k));
  const lamp = (x: number, z: number) => { put(cyl, m.lamp, x, 1.2, z, 0.12, 2.4, 0.12, island); put(ball, m.bulb, x, 2.5, z, 0.55, 0.55, 0.55, island, false); };
  [[1, -6], [1, 2], [5.4, -2], [5.4, 6]].forEach(([x, z]) => lamp(x, z));

  // things that change with the company
  const live = new THREE.Group(); scene.add(live);
  const leds: THREE.Mesh[] = [];
  const people: { g: THREE.Group; t: number; speed: number }[] = [];

  function build(c: CampusModel) {
    for (const ch of [...live.children]) live.remove(ch);
    leds.length = 0; people.length = 0;
    if (c.home) {
      // a little house with a red roof, chimney and a warm window when morale is up
      put(box, m.wall, -5.5, 1.4, -1, 5, 2.8, 4.4, live);
      const roof = put(cone4, m.roof, -5.5, 3.6, -1, 4.9, 1.8, 4.2, live); roof.rotation.y = Math.PI / 4;
      put(box, m.roof, -4.2, 3.8, -2.2, 0.6, 1.2, 0.6, live);
      put(box, m.door, -5.5, 0.85, 1.22, 0.9, 1.7, 0.1, live, false);
      for (const x of [-7, -4]) put(box, c.lit > 0.4 ? m.lit : m.glass, x, 1.7, 1.24, 0.9, 0.8, 0.08, live, false);
      put(box, c.lit > 0.4 ? m.lit : m.glass, -2.97, 1.7, -1, 0.08, 0.8, 1.2, live, false);
    } else {
      // office floors with window grids on the two faces the camera sees, and a glowing sign on top
      const floors = Math.max(1, c.floors), fh = 1.25, w = 5.6, d = 4.6;
      for (let i = 0; i < floors; i++) {
        const y = fh / 2 + i * fh;
        put(box, m.office, -5.5, y, -1, w, fh - 0.08, d, live);
        for (let j = 0; j < 4; j++) {
          const on = (j * 3 + i * 5) % 4 < Math.round(c.lit * 4);
          put(box, on ? m.lit : m.glass, -7.4 + j * 1.27, y, -1 + d / 2 + 0.03, 0.85, 0.6, 0.06, live, false);
          if (j < 3) put(box, on ? m.lit : m.glass, -5.5 + w / 2 + 0.03, y, -2.4 + j * 1.4, 0.06, 0.6, 0.85, live, false);
        }
      }
      put(box, m.sign, -5.5, floors * fh + 0.35, -1, w * 0.7, 0.55, 0.25, live);
      if (floors < 2 || c.lit > 0) put(box, m.door, -5.5, 0.5, -1 + d / 2 + 0.07, 1.2, 1, 0.08, live, false);
    }
    // server racks behind the building, LEDs facing the camera
    for (let i = 0; i < c.servers; i++) {
      const x = -1.6 + (i % 4) * 0.95, z = -5 + Math.floor(i / 4) * 1.4;
      put(box, m.rack, x, 1, z, 0.75, 2, 1, live);
      for (let k = 0; k < 3; k++) leds.push(put(box, c.hot ? m.ledHot : m.ledOk, x, 0.55 + k * 0.55, z + 0.51, 0.45, 0.1, 0.02, live, false));
    }
    // the rival across the road, its height tracking their strength
    if (c.rival > 0) {
      const h = 1.5 + c.rival * 11, x = 9.2, z = -3.2;
      put(box, m.rival, x, h / 2, z, 4, h, 4, live);
      for (let y = 0.8; y < h - 0.4; y += 1.1) for (let j = 0; j < 3; j++) {
        const on = (Math.round(y * 10) + j * 7) % 3 !== 0;
        put(box, on ? m.rivalLit : m.glass, x - 1.2 + j * 1.2, y, z + 2.03, 0.7, 0.55, 0.06, live, false);
        put(box, on ? m.rivalLit : m.glass, x + 2.03, y, z - 1.2 + j * 1.2, 0.06, 0.55, 0.7, live, false);
      }
      put(box, m.rivalSign, x, h + 0.35, z, 3, 0.5, 0.3, live);
    }
    // customers walking in from the road
    for (let i = 0; i < c.crowd; i++) {
      const g = new THREE.Group();
      put(cyl, shirts[i % shirts.length], 0, 0.5, 0, 0.55, 0.8, 0.55, g);
      put(ball, skins[i % skins.length], 0, 1.15, 0, 0.5, 0.5, 0.5, g);
      live.add(g);
      people.push({ g, t: (i * 0.237) % 1, speed: 0.05 + (i % 5) * 0.012 });
    }
  }
  build(first);

  // sizing: an orthographic frame that keeps the whole island in view at any width
  const size = () => {
    const w = el.clientWidth || 360, h = Math.round(w * 17 / 36);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = 'auto';
    const aspect = w / h, view = 12;
    camera.left = -view * aspect; camera.right = view * aspect; camera.top = view; camera.bottom = -view; camera.updateProjectionMatrix();
  };
  size();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(el);

  let visible = true, raf = 0, last = 0;
  const t0 = performance.now();
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; if (visible) loop(performance.now()); }) : null;
  io?.observe(el);

  function frame(t: number) {
    // a slow sway of the isometric camera, so the diorama feels alive without spinning
    const a = Math.PI / 4 + Math.sin(t * 0.12) * 0.2;
    camera.position.set(Math.sin(a) * 30, 22, Math.cos(a) * 30);
    camera.lookAt(0, 1.6, 0);
    leds.forEach((l, i) => { l.visible = Math.sin(t * 6 + i * 1.7) > -0.6; });
    for (const p of people) {
      p.t = (p.t + p.speed / 30) % 1;
      // along the path from the road (x 1.4) to below your door (x -5.5), then up to the door
      const k = p.t, along = Math.min(1, k / 0.75), up = Math.max(0, (k - 0.75) / 0.25);
      const x = 1.4 - along * 6.9, z = 4.5 - up * 2.8;
      p.g.position.set(x, Math.abs(Math.sin(k * 60)) * 0.1, z);
      p.g.rotation.y = up > 0 ? Math.PI : -Math.PI / 2;
    }
    renderer.render(scene, camera);
  }
  function loop(now: number) {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return;
    last = now;
    try { frame((now - t0) / 1000); } catch { cancelAnimationFrame(raf); el.dispatchEvent(new Event('campus-fail')); }
  }
  const onVis = () => { if (!document.hidden) loop(performance.now()); };
  document.addEventListener('visibilitychange', onVis);
  loop(performance.now());

  return {
    update(c: CampusModel) { build(c); frame((performance.now() - t0) / 1000); },
    dispose() {
      cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis);
      geos.forEach((g) => g.dispose()); mats.forEach((x) => x.dispose());
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
