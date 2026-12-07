// The 3D campus. A small, calm diorama of the company's real state: your building grows with the team,
// windows light up with morale, server racks glow red under load, customers walk in, and the rival's
// tower rises across the road. It renders only while visible, and never more than 30 frames a second.
import * as THREE from 'three';
import type { CampusModel } from './campus-model';

const C = { ground: 0x8c7bc0, road: 0x5e4b8f, ink: 0x16213b, win: 0x33415f, lit: 0xffd277, home: 0xf4efe3, roof: 0xb3352b, rival: 0x8a94a6, rack: 0x3c4a66, hot: 0xd9443a, person: 0x4a556b, sky: 0xdfe9f2, gold: 0xe2950f };

export function mountCampus(el: HTMLElement, first: CampusModel) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0); // the card's dusk gradient shows through
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xb99ae6, 45, 95);
  const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 200);
  camera.position.set(26, 20, 30);
  camera.lookAt(0, 3, 0);

  scene.add(new THREE.HemisphereLight(0xffe6c7, 0x5e4b8f, 1.7));
  const sun = new THREE.DirectionalLight(0xffc98a, 1.6);
  sun.position.set(12, 24, 10);
  scene.add(sun);

  // ground and the road between you and the rival
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4, 120), new THREE.MeshStandardMaterial({ color: C.road, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(7, 0.01, 0);
  scene.add(road);

  const world = new THREE.Group();
  scene.add(world);
  const mats = {
    ink: new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.7 }),
    win: new THREE.MeshStandardMaterial({ color: C.win, roughness: 0.4 }),
    lit: new THREE.MeshStandardMaterial({ color: C.lit, emissive: C.lit, emissiveIntensity: 0.8 }),
    home: new THREE.MeshStandardMaterial({ color: C.home, roughness: 0.9 }),
    roof: new THREE.MeshStandardMaterial({ color: C.roof, roughness: 0.8 }),
    rival: new THREE.MeshStandardMaterial({ color: C.rival, roughness: 0.6 }),
    rack: new THREE.MeshStandardMaterial({ color: C.rack, emissive: 0x000000, roughness: 0.5 }),
    hot: new THREE.MeshStandardMaterial({ color: C.hot, emissive: C.hot, emissiveIntensity: 0.6 }),
    person: new THREE.MeshStandardMaterial({ color: C.person, roughness: 0.9 }),
    gold: new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.5 }),
  };
  const box = new THREE.BoxGeometry(1, 1, 1), roofGeo = new THREE.ConeGeometry(5.2, 3, 4), personGeo = new THREE.CylinderGeometry(0.25, 0.3, 1.1, 8);
  const people: { m: THREE.Object3D; t: number; speed: number }[] = [];

  function build(m: CampusModel) {
    for (const ch of [...world.children]) world.remove(ch);
    people.length = 0;
    if (m.home) {
      const h = new THREE.Mesh(box, mats.home); h.scale.set(6, 4, 6); h.position.set(-4, 2, 0); world.add(h);
      const roof = new THREE.Mesh(roofGeo, mats.roof); roof.position.set(-4, 5.5, 0); roof.rotation.y = Math.PI / 4; world.add(roof);
      const door = new THREE.Mesh(box, mats.gold); door.scale.set(1.2, 2, 0.1); door.position.set(-4, 1, 3.05); world.add(door);
    } else {
      const fh = 2.2, w = 8, d = 7;
      for (let i = 0; i < m.floors; i++) {
        const f = new THREE.Mesh(box, mats.ink); f.scale.set(w, fh - 0.15, d); f.position.set(-4, fh / 2 + i * fh, 0); world.add(f);
        // windows on the two faces the camera sees; lit share follows morale
        for (let j = 0; j < 6; j++) {
          const lit = j < Math.round(m.lit * 6);
          const a = new THREE.Mesh(box, lit ? mats.lit : mats.win); a.scale.set(0.8, 0.9, 0.05); a.position.set(-4 - w / 2 + 0.9 + j * 1.25, fh / 2 + i * fh, d / 2 + 0.03); world.add(a);
          const b = new THREE.Mesh(box, lit ? mats.lit : mats.win); b.scale.set(0.05, 0.9, 0.8); b.position.set(-4 + w / 2 + 0.03, fh / 2 + i * fh, -d / 2 + 0.9 + j * 1.05); world.add(b);
        }
      }
      const sign = new THREE.Mesh(box, mats.gold); sign.scale.set(w * 0.6, 0.5, 0.2); sign.position.set(-4, m.floors * fh + 0.4, d / 2 - 0.5); world.add(sign);
    }
    // server racks beside the building
    for (let i = 0; i < m.servers; i++) {
      const r = new THREE.Mesh(box, m.hot ? mats.hot : mats.rack); r.scale.set(0.9, 2.4, 1.4); r.position.set(2 + (i % 5) * 1.1, 1.2, -3 + Math.floor(i / 5) * 1.8); world.add(r);
    }
    // the rival across the road
    if (m.rival > 0) {
      const h = 2 + m.rival * 22;
      const t = new THREE.Mesh(box, mats.rival); t.scale.set(5, h, 5); t.position.set(14, h / 2, -6); world.add(t);
    }
    // customers walking towards your door
    for (let i = 0; i < m.crowd; i++) {
      const p = new THREE.Mesh(personGeo, mats.person);
      const g = new THREE.Group(); g.add(p); p.position.y = 0.55; world.add(g);
      people.push({ m: g, t: (i * 0.137) % 1, speed: 0.03 + (i % 5) * 0.006 });
    }
  }
  build(first);

  // sizing
  const size = () => { const w = el.clientWidth || 360, h = Math.round(w * 17 / 36); renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = 'auto'; camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null;
  ro?.observe(el);

  // render only while visible
  let visible = true, raf = 0, last = 0, t0 = performance.now();
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; if (visible) loop(performance.now()); }) : null;
  io?.observe(el);
  function loop(now: number) {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return;
    last = now;
    const t = (now - t0) / 1000;
    // a slow drift around the campus
    const a = 0.75 + Math.sin(t * 0.05) * 0.18;
    camera.position.set(Math.cos(a) * 30, 15, Math.sin(a) * 30);
    camera.lookAt(1, 2.5, 0);
    for (const p of people) {
      p.t = (p.t + p.speed / 30) % 1;
      // from the road to your door
      p.m.position.set(6.5 - p.t * 10, 0, 8 - p.t * 4.5 + Math.sin(p.t * 20) * 0.1);
    }
    try { renderer.render(scene, camera); } catch { cancelAnimationFrame(raf); el.dispatchEvent(new Event('campus-fail')); }
  }
  const onVis = () => { if (!document.hidden) loop(performance.now()); };
  document.addEventListener('visibilitychange', onVis);
  loop(performance.now());

  return {
    update(m: CampusModel) { build(m); renderer.render(scene, camera); },
    dispose() {
      cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); });
      Object.values(mats).forEach((x) => x.dispose());
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
