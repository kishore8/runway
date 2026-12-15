'use client';
/*
 * The 3D city. Every object comes from the company's state: one building per campus entry (height by type and level),
 * a lit window per person at the desks, a crane over anything under construction, a van per batch of weekly orders,
 * rain when money is short. Falls back to the flat map when WebGL is not available.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';

export type CityItem = { id: string; gx: number; gy: number; h: number; col: [string, string, string]; lit: number; windows: number; building: boolean };
export type CityTag = { gx: number; gy: number; h: number; text: string; col: string };
export type CityModel = { items: CityItem[]; trees: [number, number][]; vans: number; rain: boolean; tags: CityTag[] };

const U = 2; // world units per grid square
const SCALE = 1 / 26; // svg pixels of height to world units

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export default function City3D({ model, label, fallback }: { model: CityModel; label: string; fallback: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ build: (m: CityModel) => void; tags: () => void } | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [tags, setTags] = useState<{ x: number; y: number; text: string; col: string }[]>([]);
  const latest = useRef(model);
  latest.current = model;

  useEffect(() => {
    if (!box.current || !webgl()) { setOk(false); return; }
    const el = box.current;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { setOk(false); return; }
    setOk(true);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';

    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
    const centre = new THREE.Vector3(3.5 * U, 0, 3.5 * U);
    cam.position.set(centre.x + 22, 20, centre.z + 22);
    cam.lookAt(centre);

    // dusk light: cool sky, warm low sun
    scene.add(new THREE.HemisphereLight(0x8fa6d8, 0x1b2a22, 1.4));
    const sun = new THREE.DirectionalLight(0xffc68a, 1.6);
    sun.position.set(centre.x - 14, 22, centre.z + 8);
    sun.target.position.copy(centre);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 });
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun, sun.target);

    // the block: grass, an edge, the road
    const ground = new THREE.Mesh(new THREE.BoxGeometry(8 * U, 0.4, 8 * U), new THREE.MeshLambertMaterial({ color: 0x1f3327 }));
    ground.position.set(centre.x, -0.2, centre.z); ground.receiveShadow = true; scene.add(ground);
    const road = new THREE.Mesh(new THREE.BoxGeometry(8 * U, 0.05, 1.4), new THREE.MeshLambertMaterial({ color: 0x2a3350 }));
    road.position.set(centre.x, 0.03, 7.2 * U); road.receiveShadow = true; scene.add(road);
    for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x3f4a6e })); d.position.set(i * U + 0.6, 0.05, 7.2 * U); scene.add(d); }

    const world = new THREE.Group(); scene.add(world);
    const vans: THREE.Object3D[] = [];
    let rain: THREE.LineSegments | null = null;
    const mats = new Map<string, THREE.Material>();
    const mat = (c: string, emissive = false) => {
      const k = c + emissive; let m = mats.get(k);
      if (!m) { m = emissive ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }); mats.set(k, m); }
      return m;
    };
    const geo = { box: new THREE.BoxGeometry(1, 1, 1), win: new THREE.BoxGeometry(0.34, 0.42, 0.04) };

    function build(m: CityModel) {
      for (const c of [...world.children]) world.remove(c);
      vans.length = 0;
      for (const it of m.items) {
        const x = it.gx * U + U / 2, z = it.gy * U + U / 2;
        if (it.building) {
          // a dashed plot and a crane
          const plot = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5), mat('#ffb020'));
          plot.position.set(x, 0.04, z); world.add(plot);
          const mast = new THREE.Mesh(geo.box, mat('#ffb020')); mast.scale.set(0.12, 3.4, 0.12); mast.position.set(x - 0.5, 1.7, z - 0.5); world.add(mast);
          const jib = new THREE.Mesh(geo.box, mat('#ffb020')); jib.scale.set(2.4, 0.1, 0.1); jib.position.set(x + 0.4, 3.35, z - 0.5); world.add(jib);
          const hook = new THREE.Mesh(geo.box, mat('#c9d1e0')); hook.scale.set(0.03, 1, 0.03); hook.position.set(x + 1.3, 2.8, z - 0.5); world.add(hook);
          continue;
        }
        const h = Math.max(0.8, it.h * SCALE);
        const body = new THREE.Mesh(geo.box, mat(it.col[0]));
        body.scale.set(1.5, h, 1.5); body.position.set(x, h / 2, z); body.castShadow = true; body.receiveShadow = true; world.add(body);
        const roof = new THREE.Mesh(geo.box, mat(it.col[2])); roof.scale.set(1.56, 0.08, 1.56); roof.position.set(x, h + 0.04, z); world.add(roof);
        // windows on the two faces the camera sees; lit ones glow
        const rows = Math.max(1, Math.floor((h - 0.3) / 0.62)), per = 2;
        let n = 0;
        for (let r = 0; r < rows && n < it.windows; r++) for (let c = 0; c < per && n < it.windows; c++, n++) {
          const on = n < it.lit, colr = on ? (n % 2 ? '#ffd27a' : '#ffb020') : it.col[1];
          const y = 0.45 + r * 0.62;
          const a = new THREE.Mesh(geo.win, mat(colr, on)); a.position.set(x - 0.35 + c * 0.7, y, z + 0.77); world.add(a);
          const b = new THREE.Mesh(geo.win, mat(colr, on)); b.rotation.y = Math.PI / 2; b.position.set(x + 0.77, y, z - 0.35 + c * 0.7); world.add(b);
        }
      }
      for (const [gx, gy] of m.trees) {
        const x = gx * U + U / 2, z = gy * U + U / 2;
        const trunk = new THREE.Mesh(geo.box, mat('#5a4527')); trunk.scale.set(0.12, 0.4, 0.12); trunk.position.set(x, 0.2, z); world.add(trunk);
        const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mat('#2f7a52')); top.position.set(x, 0.75, z); top.castShadow = true; world.add(top);
      }
      for (let i = 0; i < m.vans; i++) {
        const v = new THREE.Group();
        const b = new THREE.Mesh(geo.box, mat('#eef2f8')); b.scale.set(0.7, 0.4, 0.38); b.position.y = 0.26; b.castShadow = true; v.add(b);
        const c = new THREE.Mesh(geo.box, mat('#34c6d3')); c.scale.set(0.24, 0.3, 0.36); c.position.set(0.42, 0.2, 0); v.add(c);
        v.position.set(0, 0, 7.2 * U + (i % 2 ? 0.3 : -0.3)); v.userData.offset = i / Math.max(1, m.vans);
        world.add(v); vans.push(v);
      }
      if (rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
      if (m.rain) {
        const pts: number[] = [];
        for (let i = 0; i < 400; i++) { const x = Math.random() * 8 * U, y = Math.random() * 12, z = Math.random() * 8 * U; pts.push(x, y, z, x - 0.05, y - 0.5, z); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x7d8db3, transparent: true, opacity: 0.45 }));
        scene.add(rain);
      }
      sun.intensity = m.rain ? 0.6 : 1.6;
      placeTags();
    }

    function size() {
      const w = el.clientWidth || 1, h = el.clientHeight || 1, view = 11;
      const aspect = w / h;
      Object.assign(cam, aspect > 1 ? { left: -view * aspect, right: view * aspect, top: view, bottom: -view } : { left: -view, right: view, top: view / aspect, bottom: -view / aspect });
      cam.zoom = aspect > 1 ? 1.25 : 1.05;
      cam.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      placeTags();
    }
    function placeTags() {
      const w = el.clientWidth, h = el.clientHeight, v = new THREE.Vector3();
      setTags(latest.current.tags.map((t) => {
        v.set(t.gx * U + U / 2, Math.max(0.8, t.h * SCALE) + 0.9, t.gy * U + U / 2).project(cam);
        return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, text: t.text, col: t.col };
      }));
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now(), t = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!still) t += dt;
      for (const v of vans) { const p = ((t * 0.08 + v.userData.offset) % 1); v.position.x = p * 8 * U; }
      if (rain && !still) { const a = rain.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * 14; if (y < 0) y += 12; a.setY(i, y); } a.needsUpdate = true; }
      renderer.render(scene, cam);
    };
    const ro = new ResizeObserver(size); ro.observe(el);
    api.current = { build, tags: placeTags };
    size(); build(latest.current);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); api.current = null;
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose(); });
      mats.forEach((m) => m.dispose()); renderer.dispose(); renderer.domElement.remove();
    };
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
