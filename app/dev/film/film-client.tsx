'use client';
import { useEffect, useRef } from 'react';

/* The shots. Each returns where the camera is at k (0 to 1 through the shot), given the campus it is filming:
   hq = the head office, mid = the middle of the campus, D = the game's own "whole campus" distance, y0 = the yaw the
   game opened at. yaw turns the camera round the target, pitch is its height angle (0.3 low, 1.3 overhead). */
const out = (k: number) => 1 - Math.pow(1 - k, 3);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
type Ctx = { hq: { x: number; z: number }; mid: { x: number; z: number }; D: number; y0: number; R: number };
const sm = (k: number) => k * k * (3 - 2 * k);
/* n = how many frames the shot lasts at 30 a second; clean: false keeps the level badges and signs in the picture */
const SHOTS: Record<string, { n: number; light: number; clean?: boolean; cam: (k: number, c: Ctx) => any }> = {
  /* start close under the head office, then rise and pull back until the whole campus is in view */
  open: { n: 180, light: 1, cam: (k, c) => { const e = out(k); return { x: mix(c.hq.x, c.mid.x, e), z: mix(c.hq.z, c.mid.z, e), y: mix(4.5, 0, e), yaw: c.y0 - 1.1 + 1.1 * e, pitch: mix(0.1, 0.5, e), dist: mix(12, 42, e) }; } },
  /* low along the street, past the buildings */
  street: { n: 150, light: 0, cam: (k, c) => { const s = mix(-7, 7, k); return { x: c.mid.x + s * Math.cos(c.y0), z: c.mid.z - s * Math.sin(c.y0), y: 2.2, yaw: c.y0, pitch: 0.17, dist: 24 }; } },
  /* from straight overhead, turning and backing off */
  top: { n: 120, light: 0, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 0.9 * k, pitch: 1.38, dist: mix(26, 52, sm(k)) }) },
  /* a slow turn round the campus */
  orbit: { n: 180, light: 0, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 0.4 + 1.8 * k, pitch: 0.5, dist: mix(44, 40, k) }) },
  /* close round the head office tower */
  tower: { n: 120, light: 1, cam: (k, c) => ({ x: c.hq.x, z: c.hq.z, y: mix(2.5, 5, k), yaw: c.y0 - 0.6 + 1.3 * k, pitch: mix(0.24, 0.4, k), dist: mix(15, 18, k) }) },
  /* the same streets with the game's badges showing */
  badges: { n: 90, light: 0, clean: false, cam: (k, c) => ({ x: mix(c.mid.x - 3, c.mid.x + 3, k), z: c.mid.z + 1, y: 1, yaw: c.y0 + 0.1, pitch: 0.42, dist: mix(20, 17, k) }) },
  /* the turn at night, lights on */
  night: { n: 180, light: 2, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 1.3 - 1.5 * k, pitch: 0.42, dist: mix(40, 34, k) }) },
  /* a fast push in to the head office */
  push: { n: 90, light: 2, cam: (k, c) => { const e = out(k); return { x: c.hq.x, z: c.hq.z, y: mix(0, 3.2, e), yaw: c.y0 + 0.9 - 0.8 * e, pitch: mix(0.62, 0.26, e), dist: mix(62, 10, e) }; } },
  /* a low, close turn at dusk */
  orbit2: { n: 150, light: 1, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, y: 1.5, yaw: c.y0 - 0.9 + 1.5 * k, pitch: 0.3, dist: mix(30, 26, k) }) },
};

export default function FilmClient() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const E: any = await import('@/lib/engine/core');
      E.registerCountries((await import('@/lib/engine/countries/foreign')).FOREIGN);
      let SV: any = JSON.parse(JSON.stringify((await import('./campus.json')).default));
      const T = () => Date.now();
      const json = (o: any, st = 200) => new Response(JSON.stringify({ ...o, now: T() }), { status: st, headers: { 'content-type': 'application/json' } });
      const strip = (r: any) => ({ state: E.publicState(r.state), events: [] });
      const real = window.fetch.bind(window);
      window.fetch = (async (url: any, o: any = {}) => {
        const u = String(url);
        if (!u.startsWith('/api/')) return real(url, o);
        const b = o.body ? JSON.parse(o.body) : null;
        if (u === '/api/game' && !b) { const r = E.advance(SV, Math.max(T(), SV.ts)); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
        if (u === '/api/game/action') { const r = E.act(SV, b, Math.max(T(), SV.ts)); SV = r.state; return json({ ...strip(r), error: r.error }); }
        if (u === '/api/me') return json({ wallet: { gems: 0, skins: ['classic'], skin: 'classic', streak: 1, wildcards: { left: 0, free: 0, bonus: 0 }, ads: { wildcard: 0, boost: 0, gems: 0 }, payments: false }, missions: [], skins: [], prices: { wildcard: 15 }, founder: { rep: 0, level: 3, runs: 0, next: 300, perks: [] }, season: { id: 'film', endsIn: 0, rank: null, reward: null } });
        if (u.startsWith('/api/news')) return json({ news: [] });
        if (u.startsWith('/api/leaderboard')) return json({ rows: [] });
        return json({ error: 'not in film mode' }, 404);
      }) as any;
      const { mountGame } = await import('@/lib/client/game-ui');
      if (cancelled || !ref.current) return;
      cleanup = mountGame(ref.current, { adsMode: 'off' });

      const W: any = window;
      const kit = () => W.__rw && W.__rw.film;
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const film: any = { state: 'loading', log: [] as string[], shots: Object.keys(SHOTS) };
      W.__film = film;
      /* wait for the city, then take the canvas out of the page and put it on top of everything */
      for (let i = 0; i < 300 && !(kit() && kit().ready()); i++) await wait(200);
      if (!kit() || !kit().ready()) { film.state = 'no city'; return; }
      await wait(1500);
      const size = (w: number, h: number) => {
        const cv: HTMLCanvasElement = kit().size(w, h);
        if (cv.parentElement !== document.body) document.body.appendChild(cv);
        cv.style.cssText = `position:fixed;left:50%;top:50%;height:100vh;width:auto;max-width:100vw;aspect-ratio:${w}/${h};transform:translate(-50%,-50%);z-index:2147483000;background:#000`;
        film.w = w;
        film.h = h;
        return cv;
      };
      const back = document.createElement('div');
      back.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147482999';
      document.body.appendChild(back);
      size(1080, 1920);
      const ctx = (): Ctx => {
        const v = kit().view(),
          all = kit().plots().filter((p: any) => p.city === v.city),
          hq = all.find((p: any) => p.t === 'hq') || all[0],
          mid = { x: all.reduce((s: number, p: any) => s + p.x, 0) / all.length, z: all.reduce((s: number, p: any) => s + p.z, 0) / all.length },
          R = Math.max(...all.map((p: any) => Math.hypot(p.x - mid.x, p.z - mid.z)), 6);
        return { hq, mid, D: v.home, y0: film.y0 ?? (film.y0 = v.yaw), R };
      };
      film.ctx = ctx;
      film.size = size;
      /* hold one moment of a shot: for looking at framing without recording */
      const set = (name: string) => {
        const s = SHOTS[name];
        kit().light(s.light);
        kit().clean(s.clean !== false);
        return s;
      };
      film.pose = (name: string, k = 0.5) => {
        const s = set(name), c = ctx();
        kit().cam(() => s.cam(k, c));
        return s.cam(k, c);
      };
      /* play a shot on screen in real time, to look at it */
      film.run = async (name: string) => {
        const s = set(name), c = ctx();
        let t0 = 0;
        await new Promise<void>((done) => {
          kit().cam((ms: number) => {
            if (!t0) t0 = ms;
            const k = Math.min(1, (ms - t0) / ((s.n / 30) * 1000));
            if (k >= 1) setTimeout(done, 0);
            return s.cam(k, c);
          });
        });
        kit().cam(() => s.cam(1, c));
        return { name, frames: s.n };
      };
      /* Record shots frame by frame: the game's clock is stepped 1/30 s at a time and every frame goes to an H.264
         encoder, so nothing is dropped however slow the computer is. Saves one runway-film.h264 holding the shots
         end to end (wrap it with: ffmpeg -framerate 30 -i runway-film.h264 -c copy film.mp4) and returns each
         shot's frame count. */
      film.record = async (names: string[] = Object.keys(SHOTS), mbps = 24, save = true) => {
        const VE = (window as any).VideoEncoder, VF = (window as any).VideoFrame;
        if (!VE || !VF) throw new Error('this browser cannot encode video');
        const cv: HTMLCanvasElement = kit().canvas();
        const realRAF = window.requestAnimationFrame.bind(window);
        let Q: FrameRequestCallback[] = [], vt = performance.now();
        window.requestAnimationFrame = ((cb: FrameRequestCallback) => (Q.push(cb), 1e6 + Q.length)) as any;
        const tick = () => {
          vt += 1000 / 30;
          const q = Q;
          Q = [];
          q.forEach((cb) => cb(vt));
        };
        const yld = () => new Promise<void>((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
        const parts: Uint8Array[] = [], list: any[] = [];
        film.state = 'recording';
        try {
          for (let i = 0; i < 200 && !Q.length; i++) await wait(20);
          if (!Q.length) throw new Error('the city is not drawing: keep this tab in view');
          for (const name of names) {
            const s = set(name), c = ctx();
            let k = 0, bytes = 0, bad: any = null;
            kit().cam(() => s.cam(k, c));
            /* let the light settle on this shot's time of day before the first frame is kept */
            for (let i = 0; i < 75; i++) { tick(); if (i % 5 === 0) await yld(); }
            const enc = new VE({ output: (chunk: any) => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); parts.push(b); bytes += b.length; }, error: (e: any) => (bad = e) });
            enc.configure({ codec: 'avc1.640033', width: cv.width, height: cv.height, bitrate: mbps * 1e6, framerate: 30, latencyMode: 'quality', avc: { format: 'annexb' } });
            for (let i = 0; i < s.n; i++) {
              k = s.n > 1 ? i / (s.n - 1) : 0;
              tick();
              const vf = new VF(cv, { timestamp: Math.round((i * 1e6) / 30), duration: 33333 });
              enc.encode(vf, { keyFrame: i % 30 === 0 });
              vf.close();
              await yld();
              for (let g = 0; enc.encodeQueueSize > 2 && g < 2000; g++) await wait(2);
            }
            await enc.flush();
            enc.close();
            if (bad) throw bad;
            list.push({ name, frames: s.n, bytes });
            film.log.push(`${name}: ${s.n} frames, ${(bytes / 1e6).toFixed(1)} MB`);
          }
        } finally {
          window.requestAnimationFrame = realRAF;
          Q.forEach((cb) => realRAF(cb));
          film.state = 'ready';
        }
        const blob = new Blob(parts as any, { type: 'application/octet-stream' });
        film.last = blob;
        if (save) {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'runway-film.h264';
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        return { bytes: blob.size, shots: list };
      };
      /* a small panel for a person: preview or record each shot */
      const bar = document.createElement('div');
      bar.style.cssText = 'position:fixed;left:8px;top:8px;z-index:2147483600;display:flex;flex-direction:column;gap:6px;font:600 13px system-ui;';
      const btn = (label: string, fn: () => void) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.style.cssText = 'padding:8px 10px;border-radius:8px;border:0;background:#ffb020;color:#1c1300;font:inherit;cursor:pointer;text-align:left';
        b.onclick = fn;
        bar.appendChild(b);
      };
      Object.keys(SHOTS).forEach((n) => btn(`▶ ${n}`, () => film.run(n)));
      btn('● Record all', () => film.record());
      btn('Hide this panel', () => bar.remove());
      document.body.appendChild(bar);
      film.state = 'ready';
      film.pose('orbit', 0);
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  return <div ref={ref} />;
}
