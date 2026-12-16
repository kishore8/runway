'use client';
/*
 * The 3D town, in a bright toy-town style. Every object that matters comes from the company's state:
 * one building per campus entry (height by type and level, roof colour by kind), a lit window per person at the desks,
 * scaffolding and a crane over anything under construction, a van per batch of weekly orders, rain only in real trouble.
 * Around it, a living neighbourhood (trees, neighbours' houses, people walking, rickshaws, clouds) so it never feels empty.
 * New buildings pop up with a bounce. Drag to turn, pinch or scroll to zoom. Falls back to the flat map without WebGL.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';

export type CityItem = { id: string; gx: number; gy: number; h: number; col: [string, string, string]; lit: number; windows: number; building: boolean };
export type CityTag = { gx: number; gy: number; h: number; text: string; col: string };
export type CityModel = { items: CityItem[]; trees: [number, number][]; vans: number; rain: boolean; tags: CityTag[] };

const U = 2; // world units per grid square
const SCALE = 1 / 24; // svg pixels of height to world units
const INK = 0x2b1d0e;

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
// a fixed pseudo-random sequence, so the neighbourhood looks the same every visit
function seq(seed: number) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }

export default function City3D({ model, label, fallback, onPick }: { model: CityModel; label: string; fallback: ReactNode; onPick?: () => void }) {
  const pick = useRef(onPick);
  pick.current = onPick;
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ build: (m: CityModel) => void } | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [tags, setTags] = useState<{ x: number; y: number; text: string; col: string }[]>([]);
  const latest = useRef(model);
  latest.current = model;

  useEffect(() => {
    if (!box.current || !webgl()) { setOk(false); return; }
    const el = box.current;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { setOk(false); return; }
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    try {
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
      const centre = new THREE.Vector3(3.5 * U, 0, 3.5 * U);
      const orbit = { yaw: Math.PI / 4, pitch: 0.82, dist: 34 };
      let moved = false;

      // toon shading: three flat bands of light, like a painted toy
      const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
      ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
      const mats = new Map<string, THREE.Material>();
      const toon = (c: string | number) => { const k = 't' + c; let m = mats.get(k); if (!m) { m = new THREE.MeshToonMaterial({ color: c, gradientMap: ramp }); mats.set(k, m); } return m; };
      const glow = (c: string) => { const k = 'g' + c; let m = mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); mats.set(k, m); } return m; };
      const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
      const geo = { box: new THREE.BoxGeometry(1, 1, 1), win: new THREE.BoxGeometry(0.34, 0.42, 0.06), ball: new THREE.IcosahedronGeometry(1, 1), cone: new THREE.ConeGeometry(1, 1, 4), cyl: new THREE.CylinderGeometry(1, 1, 1, 10) };
      /** A mesh with a dark outline drawn behind it, so it reads like a toy at any size. */
      const chunky = (g: THREE.BufferGeometry, m: THREE.Material, s: [number, number, number], at: [number, number, number], line = 0.06) => {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(g, m); body.scale.set(...s); body.castShadow = true; body.receiveShadow = true; grp.add(body);
        const ol = new THREE.Mesh(g, outlineMat); ol.scale.set(s[0] + line * 2, s[1] + line * 2, s[2] + line * 2); grp.add(ol);
        grp.position.set(...at); return grp;
      };

      // bright afternoon sun
      scene.add(new THREE.HemisphereLight(0xffffff, 0x7cb342, 1.6));
      const sun = new THREE.DirectionalLight(0xfff1d0, 3.2);
      sun.position.set(centre.x - 16, 26, centre.z + 12); sun.target.position.copy(centre);
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 }); sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0008;
      scene.add(sun, sun.target);

      // the world around your block: a big lawn, a road, a fence, neighbours, trees
      const R = seq(42), env = new THREE.Group(); scene.add(env);
      const lawn = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 0.6, 48), toon('#7ccb4e')); lawn.position.set(centre.x, -0.32, centre.z); lawn.receiveShadow = true; env.add(lawn);
      const block = new THREE.Mesh(new THREE.BoxGeometry(8 * U, 0.3, 8 * U), toon('#9bd96a')); block.position.set(centre.x, -0.12, centre.z); block.receiveShadow = true; env.add(block);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { const tile = new THREE.Mesh(new THREE.BoxGeometry(U, 0.02, U), toon('#8ed05e')); tile.position.set(i * U + U / 2, 0.04, j * U + U / 2); tile.receiveShadow = true; env.add(tile); }
      const road = new THREE.Mesh(new THREE.BoxGeometry(60, 0.1, 2.2), toon('#6b7280')); road.position.set(centre.x, 0.02, 8 * U + 1.4); road.receiveShadow = true; env.add(road);
      for (let x = -22; x < 36; x += 2) { const d = new THREE.Mesh(new THREE.BoxGeometry(1, 0.04, 0.16), glow('#ffffff')); d.position.set(x, 0.09, 8 * U + 1.4); env.add(d); }
      const path = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 8 * U), toon('#e2c08a')); path.position.set(3.5 * U, 0.06, centre.z); path.receiveShadow = true; env.add(path);
      // fence posts around the block, with a gate on the road side
      for (let i = 0; i <= 16; i++) for (const [x, z] of [[i, 0], [i, 16], [0, i], [16, i]] as [number, number][]) {
        if (z === 16 && Math.abs(x - 7) < 1.5) continue;
        env.add(chunky(geo.box, toon('#c98a4b'), [0.14, 0.5, 0.14], [x, 0.25, z], 0.03));
      }
      // neighbours' houses beyond the fence, in soft colours so yours stand out
      const roofs = ['#f08c7a', '#7fb3e8', '#f2c14e', '#a58fe0', '#78c99a'];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + R() * 0.2, r = 19 + R() * 6;
        const x = centre.x + Math.cos(a) * r, z = centre.z + Math.sin(a) * r;
        if (z > 16 && z < 20) continue; // keep the road clear
        const h = 1.2 + R() * 2.2, w = 1.6 + R() * 1.2;
        env.add(chunky(geo.box, toon('#f7ead2'), [w, h, w], [x, h / 2, z]));
        const roof = chunky(geo.cone, toon(roofs[i % roofs.length]), [w * 0.82, 1, w * 0.82], [x, h + 0.5, z]); roof.rotation.y = Math.PI / 4; env.add(roof);
      }
      for (let i = 0; i < 26; i++) {
        const a = R() * Math.PI * 2, r = 17.5 + R() * 11, x = centre.x + Math.cos(a) * r, z = centre.z + Math.sin(a) * r;
        if (z > 16 && z < 20) continue;
        const s = 0.6 + R() * 0.5;
        env.add(chunky(geo.cyl, toon('#8b5a2b'), [0.14, 0.7, 0.14], [x, 0.35, z], 0.03));
        env.add(chunky(geo.ball, toon(R() > 0.3 ? '#3fae3a' : '#2e8b57'), [s, s, s], [x, 0.7 + s * 0.8, z]));
      }
      // clouds
      const clouds: THREE.Group[] = [];
      for (let i = 0; i < 5; i++) {
        const c = new THREE.Group();
        for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(geo.ball, glow('#ffffff')); const s = 1.2 + R(); p.scale.set(s * 1.4, s * 0.8, s); p.position.set(k * 1.6 - 1.6, R() * 0.4, R() - 0.5); c.add(p); }
        c.position.set(centre.x - 20 + i * 9, 15 + R() * 4, centre.z - 14 + R() * 10); scene.add(c); clouds.push(c);
      }
      // people walking and rickshaws on the road: life whether or not you have launched
      const walkers: { g: THREE.Group; t: number; speed: number; route: THREE.Vector3[] }[] = [];
      const shirts = ['#e5483b', '#1e88e5', '#ffb000', '#8a5cd6', '#2e9d3a', '#ff7aa8'];
      for (let i = 0; i < 7; i++) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(geo.cyl, toon(shirts[i % shirts.length])); body.scale.set(0.16, 0.36, 0.16); body.position.y = 0.32; body.castShadow = true; g.add(body);
        const head = new THREE.Mesh(geo.ball, toon('#c68a5a')); head.scale.setScalar(0.13); head.position.y = 0.62; g.add(head);
        const route = i < 4
          ? [new THREE.Vector3(3.5 * U + (i % 2 ? 0.25 : -0.25), 0, 0.5), new THREE.Vector3(3.5 * U + (i % 2 ? 0.25 : -0.25), 0, 15.5)]
          : [new THREE.Vector3(-14, 0, 17.1), new THREE.Vector3(30, 0, 17.1)];
        walkers.push({ g, t: R() * 2, speed: 0.03 + R() * 0.03, route }); scene.add(g);
      }
      const ricks: THREE.Group[] = [];
      for (let i = 0; i < 2; i++) {
        const g = new THREE.Group();
        g.add(chunky(geo.box, toon('#ffd400'), [0.9, 0.5, 0.6], [0, 0.42, 0], 0.04));
        g.add(chunky(geo.box, toon('#2e9d3a'), [0.7, 0.18, 0.64], [-0.05, 0.78, 0], 0.04));
        g.position.set(0, 0, 18.6 - i * 0.9); g.userData.offset = i * 0.5; g.userData.dir = i ? -1 : 1; scene.add(g); ricks.push(g);
      }

      const world = new THREE.Group(); scene.add(world);
      const vans: THREE.Group[] = [];
      const pops: { g: THREE.Object3D; t: number }[] = [];
      const seen = new Set<string>();
      let first = true;
      let rain: THREE.LineSegments | null = null;

      function build(m: CityModel) {
        for (const c of [...world.children]) world.remove(c);
        vans.length = 0; pops.length = 0;
        for (const it of m.items) {
          const x = it.gx * U + U / 2, z = it.gy * U + U / 2;
          const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.pick = true; world.add(g);
          const k = it.id + (it.building ? 'b' : 'd');
          // pop up anything new since the last week (not everything on first load)
          if (!seen.has(k)) { seen.add(k); if (!first) { g.scale.setScalar(0.01); pops.push({ g, t: 0 }); } }
          if (it.building) {
            g.add(chunky(geo.box, toon('#d9a066'), [1.7, 0.1, 1.7], [0, 0.05, 0]));
            for (const [sx, sz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) g.add(chunky(geo.box, toon('#ffb000'), [0.08, 1.4, 0.08], [sx, 0.7, sz], 0.03));
            g.add(chunky(geo.box, toon('#ffb000'), [1.5, 0.08, 0.08], [0, 1.4, -0.7], 0.03));
            g.add(chunky(geo.box, toon('#f2c14e'), [0.16, 4, 0.16], [-0.9, 2, -0.9], 0.04));
            const jib = chunky(geo.box, toon('#f2c14e'), [3, 0.14, 0.14], [0.4, 4, -0.9], 0.04); jib.userData.spin = true; g.add(jib);
            g.add(chunky(geo.box, toon('#4a5568'), [0.4, 0.3, 0.4], [-0.9, 4.15, -0.9], 0.04));
            continue;
          }
          const h = Math.max(1, it.h * SCALE);
          g.add(chunky(geo.box, toon(it.col[0]), [1.6, h, 1.6], [0, h / 2, 0]));
          const roof = chunky(geo.cone, toon(it.col[2]), [1.45, 0.9, 1.45], [0, h + 0.45, 0]); roof.rotation.y = Math.PI / 4; g.add(roof);
          g.add(chunky(geo.box, toon('#8b5a2b'), [0.42, 0.62, 0.06], [0, 0.31, 0.81], 0.03));
          const rows = Math.max(1, Math.floor((h - 0.7) / 0.62));
          let n = 0;
          for (let r = 0; r < rows && n < it.windows; r++) for (let c = 0; c < 2 && n < it.windows; c++, n++) {
            const on = n < it.lit, colr = on ? '#ffe066' : '#9fc7e8', y = 0.95 + r * 0.62;
            const a = new THREE.Mesh(geo.win, on ? glow(colr) : toon(colr)); a.position.set(-0.4 + c * 0.8, y, 0.81); g.add(a);
            const b = new THREE.Mesh(geo.win, on ? glow(colr) : toon(colr)); b.rotation.y = Math.PI / 2; b.position.set(0.81, y, -0.4 + c * 0.8); g.add(b);
          }
        }
        first = false;
        for (const [gx, gy] of m.trees) {
          const x = gx * U + U / 2, z = gy * U + U / 2, s = 0.55;
          world.add(chunky(geo.cyl, toon('#8b5a2b'), [0.12, 0.6, 0.12], [x, 0.3, z], 0.03));
          world.add(chunky(geo.ball, toon('#3fae3a'), [s, s, s], [x, 0.95, z]));
          world.add(chunky(geo.ball, toon('#ff7aa8'), [0.08, 0.08, 0.08], [x + 0.35, 0.1, z + 0.4], 0.02));
        }
        for (let i = 0; i < m.vans; i++) {
          const v = new THREE.Group();
          v.add(chunky(geo.box, toon('#ffffff'), [0.95, 0.6, 0.6], [0, 0.42, 0], 0.04));
          v.add(chunky(geo.box, toon('#1e88e5'), [0.35, 0.45, 0.58], [0.62, 0.34, 0], 0.04));
          v.position.set(0, 0, 8 * U + 0.9); v.userData.offset = i / Math.max(1, m.vans);
          world.add(v); vans.push(v);
        }
        if (rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
        if (m.rain) {
          const pts: number[] = [];
          for (let i = 0; i < 500; i++) { const x = centre.x - 18 + Math.random() * 36, y = Math.random() * 16, z = centre.z - 18 + Math.random() * 36; pts.push(x, y, z, x - 0.05, y - 0.6, z); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
          rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdfe8f5, transparent: true, opacity: 0.6 }));
          scene.add(rain);
        }
        sun.intensity = m.rain ? 1.2 : 3.2;
        placeTags();
      }

      function placeTags() {
        const w = el.clientWidth, h = el.clientHeight, v = new THREE.Vector3();
        setTags(latest.current.tags.map((t) => {
          v.set(t.gx * U + U / 2, Math.max(1, t.h * SCALE) + 1.5, t.gy * U + U / 2).project(cam);
          return { x: Math.min(w - 60, Math.max(60, ((v.x + 1) / 2) * w)), y: Math.min(h - 16, Math.max(16, ((1 - v.y) / 2) * h)), text: t.text, col: t.col };
        }));
      }
      const aim = () => {
        orbit.pitch = Math.min(1.3, Math.max(0.35, orbit.pitch));
        orbit.dist = Math.min(70, Math.max(14, orbit.dist));
        cam.position.set(centre.x + orbit.dist * Math.cos(orbit.pitch) * Math.sin(orbit.yaw), orbit.dist * Math.sin(orbit.pitch), centre.z + orbit.dist * Math.cos(orbit.pitch) * Math.cos(orbit.yaw));
        cam.lookAt(centre.x, 0, centre.z);
        placeTags();
      };
      function size() {
        const w = el.clientWidth || 1, h = el.clientHeight || 1;
        cam.aspect = w / h;
        if (!moved) orbit.dist = cam.aspect < 0.8 ? 40 : cam.aspect < 1.2 ? 32 : 27;
        cam.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        aim();
      }

      // drag to move around the town, pinch or scroll to zoom, tap a building to open it
      const pts = new Map<number, { x: number; y: number }>();
      let pinch = 0, travel = 0;
      const home = centre.clone();
      const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) travel = 0; };
      const move = (e: PointerEvent) => {
        const p = pts.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        travel += Math.abs(dx) + Math.abs(dy);
        if (pts.size === 1) {
          const k = orbit.dist * 0.0022, sy = Math.sin(orbit.yaw), cy = Math.cos(orbit.yaw);
          centre.x -= (dx * cy + dy * sy) * k; centre.z -= (-dx * sy + dy * cy) * k;
          centre.x = Math.min(home.x + 14, Math.max(home.x - 14, centre.x)); centre.z = Math.min(home.z + 14, Math.max(home.z - 14, centre.z));
        }
        p.x = e.clientX; p.y = e.clientY;
        if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) orbit.dist *= pinch / d; pinch = d; }
        moved = true; aim();
      };
      const ray = new THREE.Raycaster();
      const up = (e: PointerEvent) => {
        const was = pts.size; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
        if (was === 1 && travel < 8 && pick.current) {
          const r = el.getBoundingClientRect();
          ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
          for (const hit of ray.intersectObjects(world.children, true)) { let o: THREE.Object3D | null = hit.object; while (o && !o.userData.pick) o = o.parent; if (o) { pick.current(); break; } }
        }
      };
      const wheel = (e: WheelEvent) => { e.preventDefault(); orbit.dist *= 1 + Math.sign(e.deltaY) * 0.08; moved = true; aim(); };
      el.style.touchAction = 'none';
      el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', wheel, { passive: false });

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const back = (x: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }; // overshoot, then settle
      let raf = 0, last = performance.now(), t = 0;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (document.hidden) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        for (const p of pops) { p.t = Math.min(1, p.t + dt * 2.2); p.g.scale.setScalar(still ? 1 : Math.max(0.01, back(p.t))); }
        if (!still) {
          t += dt;
          for (const v of vans) v.position.x = -10 + ((t * 0.07 + v.userData.offset) % 1) * 36;
          for (const r of ricks) { const p = (t * 0.05 + r.userData.offset) % 1; r.position.x = r.userData.dir > 0 ? -14 + p * 44 : 30 - p * 44; r.rotation.y = r.userData.dir > 0 ? 0 : Math.PI; r.position.y = Math.abs(Math.sin(t * 9 + r.userData.offset * 7)) * 0.04; }
          for (const w of walkers) {
            w.t = (w.t + dt * w.speed) % 2; const f = w.t < 1 ? w.t : 2 - w.t;
            w.g.position.lerpVectors(w.route[0], w.route[1], f); w.g.position.y = Math.abs(Math.sin(t * 8 + w.speed * 50)) * 0.06;
          }
          for (const c of clouds) { c.position.x += dt * 0.5; if (c.position.x > centre.x + 26) c.position.x = centre.x - 26; }
          world.traverse((o) => { if (o.userData.spin) o.rotation.y = Math.sin(t * 0.4) * 0.6; });
          if (rain) { const a = rain.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 16; if (y < 0) y += 16; a.setY(i, y); } a.needsUpdate = true; }
        } else { for (const p of pops) p.g.scale.setScalar(1); }
        renderer.render(scene, cam);
      };
      const ro = new ResizeObserver(size); ro.observe(el);
      api.current = { build };
      size(); build(latest.current);
      raf = requestAnimationFrame(frame);
      setOk(true);
      return () => {
        cancelAnimationFrame(raf); ro.disconnect(); api.current = null;
        el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel);
        scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose(); });
        mats.forEach((m) => m.dispose()); outlineMat.dispose(); ramp.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    } catch (err) {
      // anything failing while the 3D starts: show the flat map instead of an empty box
      console.error('[runway] 3D town failed, using the flat map', err);
      renderer.dispose(); renderer.domElement.remove(); setOk(false);
    }
  }, []);

  const key = JSON.stringify(model);
  useEffect(() => { api.current?.build(latest.current); }, [key]);

  if (ok === false) return <>{fallback}</>;
  return (
    <section className={`ri-city${model.rain ? ' rain' : ''}`} aria-label={label}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      {tags.map((t, i) => <span key={i} className="ri-tag" style={{ left: t.x, top: t.y, color: t.col }}>{t.text}</span>)}
    </section>
  );
}
