// The town: a small floating diorama of the company, seen from an isometric game camera. It is the
// home screen, so every building is a control: tap your office to hire, the billboard for marketing,
// the server room for the product, the bank for money. Everything reflects real state, and each new
// month plays out here: a new floor pops up, coins rise from the office. Renders only while visible,
// at most 30 fps.
import * as THREE from 'three';
import type { CampusModel, TownSpot } from './campus-model';

const COL = {
  grass: 0x5fbf86, grass2: 0xd9f0c4, earth: 0x5e4b8f, earth2: 0x4a3a78, road: 0x3d3480, lane: 0xfff3dc,
  wall: 0xfff3dc, roof: 0xff6b5b, door: 0xffb52e, office: 0x463a8c, glass: 0x2a2160, lit: 0xffd277, sign: 0xffb52e,
  rack: 0x2f3f72, ledOk: 0x7ef0b5, ledHot: 0xff5f5f, rival: 0x6b5f8f, rivalLit: 0xff8a80, rivalSign: 0xd93d33,
  trunk: 0x8a5a3c, leaf: 0x2fae7a, leaf2: 0x3fc48a, lamp: 0x1d1745, bulb: 0xffe2a6, post: 0x3a3170, board: 0x8f86b8,
  ad: 0x19c2a6, bank: 0xf3ecff, bankRoof: 0x7b68c9, gold: 0xffc23d,
  skin: [0xc98d62, 0xa8714c, 0xd29b70, 0x9c6a45], shirt: [0xffb52e, 0x19c2a6, 0xff5f5f, 0x8fd3ff, 0xb28bff, 0xffffff],
};

export type TownOpts = {
  /** A building was tapped. */
  onTap?: (spot: TownSpot) => void;
  /** Where each building's label goes, in percent of the view; called when they move. */
  onAnchors?: (a: Partial<Record<TownSpot, { x: number; y: number }>>) => void;
};

export function mountCampus(el: HTMLElement, first: CampusModel, opts: TownOpts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0); // the card's dusk gradient shows through
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  if (opts.onTap) renderer.domElement.style.cursor = 'pointer';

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
  const ball = new THREE.SphereGeometry(0.5, 14, 10), ico = new THREE.IcosahedronGeometry(0.5, 0), coin = new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16);
  const geos: THREE.BufferGeometry[] = [box, cyl, cone4, cone, ball, ico, coin];
  const m = {
    grass: mat(COL.grass), grass2: mat(COL.grass2), earth: mat(COL.earth), earth2: mat(COL.earth2), road: mat(COL.road), lane: mat(COL.lane),
    wall: mat(COL.wall), roof: mat(COL.roof), door: mat(COL.door), office: mat(COL.office, { roughness: 0.6 }), glass: mat(COL.glass, { roughness: 0.3 }),
    lit: mat(COL.lit, { emissive: COL.lit, emissiveIntensity: 0.9 }), sign: mat(COL.sign, { emissive: COL.sign, emissiveIntensity: 0.35 }),
    rack: mat(COL.rack, { roughness: 0.5 }), ledOk: mat(COL.ledOk, { emissive: COL.ledOk, emissiveIntensity: 1 }), ledHot: mat(COL.ledHot, { emissive: COL.ledHot, emissiveIntensity: 1 }),
    rival: mat(COL.rival, { roughness: 0.6 }), rivalLit: mat(COL.rivalLit, { emissive: COL.rivalLit, emissiveIntensity: 0.7 }), rivalSign: mat(COL.rivalSign, { emissive: COL.rivalSign, emissiveIntensity: 0.5 }),
    trunk: mat(COL.trunk), leaf: mat(COL.leaf), leaf2: mat(COL.leaf2), lamp: mat(COL.lamp), bulb: mat(COL.bulb, { emissive: COL.bulb, emissiveIntensity: 1.2 }),
    post: mat(COL.post), board: mat(COL.board), ad: mat(COL.ad, { emissive: COL.ad, emissiveIntensity: 0.55 }),
    bank: mat(COL.bank), bankRoof: mat(COL.bankRoof), gold: mat(COL.gold, { emissive: COL.gold, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.2 }),
  };
  const skins = COL.skin.map((c) => mat(c)), shirts = COL.shirt.map((c) => mat(c));

  const put = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, parent: THREE.Object3D = scene, shadow = true) => {
    const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o;
  };
  const spot = (id: TownSpot, x: number, z: number, parent: THREE.Object3D) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.spot = id; parent.add(g); return g;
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
  [[-12, -7, 1.1, 0], [-12.3, 6.5, 0.9, 1], [-10, 1.5, 0.8, 0], [-8.5, 8.3, 0.9, 0], [11.8, 8.4, 0.9, 1], [12.4, -8, 0.85, 0], [-9, -8.2, 0.8, 1], [0.5, -8.3, 0.9, 1]]
    .forEach(([x, z, s, k]) => tree(x, z, s, k));
  const lamp = (x: number, z: number) => { put(cyl, m.lamp, x, 1.2, z, 0.12, 2.4, 0.12, island); put(ball, m.bulb, x, 2.5, z, 0.55, 0.55, 0.55, island, false); };
  [[1, -6], [1, 2], [5.4, -2], [5.4, 7.5]].forEach(([x, z]) => lamp(x, z));

  // things that change with the company
  const live = new THREE.Group(); scene.add(live);
  const leds: THREE.Mesh[] = [];
  const people: { g: THREE.Group; t: number; speed: number }[] = [];
  const coins: { o: THREE.Mesh; t0: number; vx: number; vz: number }[] = [];
  let office: THREE.Group | null = null, emblem: THREE.Mesh | null = null, adPanel: THREE.Mesh | null = null;
  let tops: Partial<Record<TownSpot, THREE.Vector3>> = {};
  let popAt = -1, prev: CampusModel | null = null, cur = first, clock = 0;

  function build(c: CampusModel) {
    for (const ch of [...live.children]) live.remove(ch);
    leds.length = 0; people.length = 0; tops = {};

    // your building: a house while small, office floors as the team grows
    office = spot('office', -5.5, -1, live);
    if (c.home) {
      put(box, m.wall, 0, 1.4, 0, 5, 2.8, 4.4, office);
      const roof = put(cone4, m.roof, 0, 3.6, 0, 4.9, 1.8, 4.2, office); roof.rotation.y = Math.PI / 4;
      put(box, m.roof, 1.3, 3.8, -1.2, 0.6, 1.2, 0.6, office);
      put(box, m.door, 0, 0.85, 2.22, 0.9, 1.7, 0.1, office, false);
      for (const x of [-1.5, 1.5]) put(box, c.lit > 0.4 ? m.lit : m.glass, x, 1.7, 2.24, 0.9, 0.8, 0.08, office, false);
      put(box, c.lit > 0.4 ? m.lit : m.glass, 2.53, 1.7, 0, 0.08, 0.8, 1.2, office, false);
      tops.office = new THREE.Vector3(-5.5, 5.2, -1);
    } else {
      const floors = Math.max(1, c.floors), fh = 1.25, w = 5.6, d = 4.6;
      for (let i = 0; i < floors; i++) {
        const y = fh / 2 + i * fh;
        put(box, m.office, 0, y, 0, w, fh - 0.08, d, office);
        for (let j = 0; j < 4; j++) {
          const on = (j * 3 + i * 5) % 4 < Math.round(c.lit * 4);
          put(box, on ? m.lit : m.glass, -1.9 + j * 1.27, y, d / 2 + 0.03, 0.85, 0.6, 0.06, office, false);
          if (j < 3) put(box, on ? m.lit : m.glass, w / 2 + 0.03, y, -1.4 + j * 1.4, 0.06, 0.6, 0.85, office, false);
        }
      }
      put(box, m.sign, 0, floors * fh + 0.35, 0, w * 0.7, 0.55, 0.25, office);
      put(box, m.door, 0, 0.5, d / 2 + 0.07, 1.2, 1, 0.08, office, false);
      tops.office = new THREE.Vector3(-5.5, floors * fh + 1.6, -1);
    }

    // the billboard: grey "space to let" until you spend on marketing, then lit and bigger
    const ads = spot('ads', -1.8, 7.4, live); ads.rotation.y = Math.PI / 4;
    const bw = 2.6 + c.ads * 1.6, bh = 1.3 + c.ads * 0.6, by = 2.3 + bh / 2;
    for (const x of [-bw / 2 + 0.35, bw / 2 - 0.35]) put(cyl, m.post, x, by / 2, 0, 0.16, by, 0.16, ads);
    put(box, m.board, 0, by, 0, bw, bh, 0.18, ads);
    adPanel = put(box, c.ads > 0 ? m.ad : m.glass, 0, by, 0.1, bw - 0.25, bh - 0.25, 0.04, ads, false);
    if (c.ads > 0) for (let i = 0; i < 3; i++) put(box, m.lane, -bw / 2 + 0.7 + i * (bw - 1.4) / 2, by + bh * 0.12, 0.13, 0.5, 0.12, 0.02, ads, false);
    tops.ads = new THREE.Vector3(-1.8, by + bh / 2 + 0.9, 7.4);

    // the server room behind the building, LEDs facing the camera (only once you have launched)
    if (c.servers > 0) {
      const srv = spot('servers', -1.6, -5, live);
      for (let i = 0; i < c.servers; i++) {
        const x = (i % 4) * 0.95, z = Math.floor(i / 4) * 1.4;
        put(box, m.rack, x, 1, z, 0.75, 2, 1, srv);
        for (let k = 0; k < 3; k++) leds.push(put(box, c.hot ? m.ledHot : m.ledOk, x, 0.55 + k * 0.55, z + 0.51, 0.45, 0.1, 0.02, srv, false));
      }
      tops.servers = new THREE.Vector3(-0.2, 3, -4.6);
    }

    // the bank: columns, a roof and a gold coin that glows while you are raising or holding offers
    const bank = spot('bank', 9.6, 5, live);
    put(box, m.bankRoof, 0, 0.2, 0, 4.4, 0.4, 3.4, bank);
    put(box, m.bank, 0, 1.6, -0.3, 3.8, 2.4, 2.4, bank);
    for (let i = 0; i < 4; i++) put(cyl, m.bank, -1.5 + i, 1.6, 1.2, 0.36, 2.4, 0.36, bank);
    put(box, m.bankRoof, 0, 3.0, 0, 4.4, 0.45, 3.4, bank);
    const ped = put(cone4, m.bankRoof, 0, 3.7, 0, 3.4, 1, 2.6, bank); ped.rotation.y = Math.PI / 4;
    emblem = put(coin, m.gold, 0, 2.95, 1.75, 0.9, 0.9, 0.9, bank, false); emblem.rotation.x = Math.PI / 2;
    tops.bank = new THREE.Vector3(9.6, 5.3, 5);

    // the rival across the road, its height tracking their strength
    if (c.rival > 0) {
      const h = 1.5 + c.rival * 11, rv = spot('rival', 9.2, -3.2, live);
      put(box, m.rival, 0, h / 2, 0, 4, h, 4, rv);
      for (let y = 0.8; y < h - 0.4; y += 1.1) for (let j = 0; j < 3; j++) {
        const on = (Math.round(y * 10) + j * 7) % 3 !== 0;
        put(box, on ? m.rivalLit : m.glass, -1.2 + j * 1.2, y, 2.03, 0.7, 0.55, 0.06, rv, false);
        put(box, on ? m.rivalLit : m.glass, 2.03, y, -1.2 + j * 1.2, 0.06, 0.55, 0.7, rv, false);
      }
      put(box, m.rivalSign, 0, h + 0.35, 0, 3, 0.5, 0.3, rv);
      tops.rival = new THREE.Vector3(9.2, h + 1.4, -3.2);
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

  // a new month: the building pops when it changes shape, and coins rise from it when money came in
  function celebrate(c: CampusModel, before: CampusModel | null) {
    if (!before || c.mi === before.mi) return;
    if (c.home !== before.home || c.floors !== before.floors) popAt = clock;
    if (c.rev > 0 && tops.office) {
      const n = Math.min(8, 3 + Math.round(Math.log10(1 + c.rev) - 2));
      for (let i = 0; i < n; i++) {
        const o = put(coin, m.gold, tops.office.x, tops.office.y - 0.8, tops.office.z, 0.7, 0.7, 0.7, scene, false);
        coins.push({ o, t0: clock + i * 0.09, vx: (Math.random() - 0.5) * 1.4, vz: (Math.random() - 0.5) * 1.4 });
      }
    }
  }
  build(first); prev = first;

  let ready = false;
  const t0 = performance.now();
  // sizing: an orthographic frame that keeps the whole island in view at the card's shape
  let aspect = 2;
  const size = () => {
    const w = el.clientWidth || 360, h = el.clientHeight || Math.round(w * 17 / 36);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    aspect = w / h;
    const view = Math.max(10.5, 19 / aspect);
    camera.left = -view * aspect; camera.right = view * aspect; camera.top = view; camera.bottom = -view; camera.updateProjectionMatrix();
    // resizing the canvas wipes it: draw again straight away, even if the loop is paused
    if (ready) frame((performance.now() - t0) / 1000);
  };
  size();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(el);

  // taps: find the building under the finger (a drag is not a tap)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: PointerEvent) => {
    if (!down || !opts.onTap || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
    down = null;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const hit of ray.intersectObjects(live.children, true)) {
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.spot) o = o.parent;
      if (o) { opts.onTap(o.userData.spot as TownSpot); return; }
    }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  let visible = true, raf = 0, last = 0, lastAnchors = '';
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { visible = e[e.length - 1]?.isIntersecting ?? true; if (visible) loop(performance.now()); }) : null;
  io?.observe(el);
  const v3 = new THREE.Vector3();

  function frame(t: number) {
    clock = t;
    // a slow sway of the isometric camera, so the town feels alive without spinning
    const a = Math.PI / 4 + Math.sin(t * 0.12) * 0.16;
    camera.position.set(Math.sin(a) * 30, 22, Math.cos(a) * 30);
    camera.lookAt(0, 1.6, 0);
    leds.forEach((l, i) => { l.visible = Math.sin(t * 6 + i * 1.7) > -0.6; });
    for (const p of people) {
      p.t = (p.t + p.speed / 30) % 1;
      // along the path from the road (x 1.4) to below your door (x -5.5), then up to the door
      const k = p.t, along = Math.min(1, k / 0.75), up = Math.max(0, (k - 0.75) / 0.25);
      p.g.position.set(1.4 - along * 6.9, Math.abs(Math.sin(k * 60)) * 0.1, 4.5 - up * 2.8);
      p.g.rotation.y = up > 0 ? Math.PI : -Math.PI / 2;
    }
    // the building springs up when it grows
    if (office) {
      const k = popAt < 0 ? 1 : Math.min(1, (t - popAt) / 0.6);
      const s = k >= 1 ? 1 : 1 - Math.cos(k * Math.PI * 2.5) * (1 - k) * 0.35;
      office.scale.set(1, k >= 1 ? 1 : Math.max(0.05, s * Math.min(1, k * 3)), 1);
    }
    if (emblem) { emblem.rotation.z = t * (cur.bank ? 2 : 0.5); (m.gold as THREE.MeshStandardMaterial).emissiveIntensity = cur.bank ? 0.6 + Math.sin(t * 5) * 0.35 : 0.35; }
    if (adPanel && cur.ads > 0) (m.ad as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + Math.sin(t * 3) * 0.12;
    // coins rise, spin and vanish
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i], k = (t - c.t0) / 1.3;
      if (k < 0) { c.o.visible = false; continue; }
      if (k >= 1) { scene.remove(c.o); coins.splice(i, 1); continue; }
      c.o.visible = true;
      c.o.position.set(tops.office!.x + c.vx * k, tops.office!.y - 0.8 + Math.sin(k * Math.PI * 0.6) * 3.2, tops.office!.z + c.vz * k);
      c.o.rotation.set(Math.PI / 2, t * 8, 0);
      const sc2 = 0.7 * (k > 0.8 ? (1 - k) * 5 : 1); c.o.scale.set(sc2, sc2, sc2);
    }
    renderer.render(scene, camera);
    // labels follow their buildings
    if (opts.onAnchors) {
      const out: Partial<Record<TownSpot, { x: number; y: number }>> = {};
      for (const [id, p] of Object.entries(tops) as [TownSpot, THREE.Vector3][]) {
        v3.copy(p).project(camera);
        out[id] = { x: Math.round((v3.x + 1) * 500) / 10, y: Math.round((1 - v3.y) * 500) / 10 };
      }
      const key = JSON.stringify(out);
      if (key !== lastAnchors) { lastAnchors = key; opts.onAnchors(out); }
    }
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
  ready = true;
  loop(performance.now());

  return {
    update(c: CampusModel) { cur = c; build(c); celebrate(c, prev); prev = c; frame((performance.now() - t0) / 1000); },
    dispose() {
      cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis);
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp);
      geos.forEach((g) => g.dispose()); mats.forEach((x) => x.dispose());
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
