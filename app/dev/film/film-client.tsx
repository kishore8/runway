'use client';
import { useEffect, useRef } from 'react';

/* The shots. Each returns where the camera is at k (0 to 1 through the shot), given the campus it is filming:
   hq = the head office, mid = the middle of the campus, D = the game's own "whole campus" distance, y0 = the yaw the
   game opened at. yaw turns the camera round the target, pitch is its height angle (0.3 low, 1.3 overhead). */
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out = (k: number) => 1 - Math.pow(1 - k, 3);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
type Ctx = { hq: { x: number; z: number }; mid: { x: number; z: number }; D: number; y0: number; R: number };
const SHOTS: Record<string, { secs: number; light: number; cam: (k: number, c: Ctx) => any }> = {
  /* 1. start close and low on the head office, then rise and pull back until the whole campus is in view */
  reveal: { secs: 6, light: 1, cam: (k, c) => ({ x: mix(c.hq.x, c.mid.x, io(k)), z: mix(c.hq.z, c.mid.z, io(k)), yaw: c.y0 - 0.9 + 0.9 * io(k), pitch: mix(0.34, 0.66, io(k)), dist: c.D * mix(0.3, 0.95, io(k)) }) },
  /* 2. a slow turn round the campus */
  orbit: { secs: 7, light: 0, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 2.3 * k, pitch: 0.56, dist: c.D * mix(0.82, 0.72, k) }) },
  /* 3. low along the street, past the buildings */
  street: { secs: 5, light: 1, cam: (k, c) => ({ x: c.mid.x + mix(-c.R, c.R, k) * Math.cos(c.y0), z: c.mid.z - mix(-c.R, c.R, k) * Math.sin(c.y0), yaw: c.y0 + 0.35, pitch: 0.36, dist: c.D * 0.3 }) },
  /* 4. from straight overhead, tilting down and backing off to show the city around it */
  top: { secs: 5, light: 0, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 0.5 * k, pitch: mix(1.3, 0.8, io(k)), dist: c.D * mix(0.7, 1.5, io(k)) }) },
  /* 5. a fast push in to the head office */
  push: { secs: 3, light: 2, cam: (k, c) => ({ x: c.hq.x, z: c.hq.z, yaw: c.y0 + 0.6 - 0.5 * out(k), pitch: mix(0.75, 0.4, out(k)), dist: c.D * mix(1.25, 0.26, out(k)) }) },
  /* 6. the same turn at night, lights on */
  night: { secs: 6, light: 2, cam: (k, c) => ({ x: c.mid.x, z: c.mid.z, yaw: c.y0 + 1.2 - 1.6 * k, pitch: mix(0.5, 0.42, k), dist: c.D * mix(0.6, 0.48, k) }) },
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
      film.pose = (name: string, k = 0.5) => {
        const s = SHOTS[name], c = ctx();
        kit().light(s.light);
        kit().cam(() => s.cam(k, c));
        return s.cam(k, c);
      };
      /* play a shot in real time; with rec, record the canvas and save a .webm */
      film.run = async (name: string, rec = false, fps = 30, mbps = 24) => {
        const s = SHOTS[name], c = ctx();
        kit().light(s.light);
        kit().cam(() => s.cam(0, c));
        await wait(900);
        let mr: MediaRecorder | null = null;
        const chunks: Blob[] = [];
        if (rec) {
          const cv: HTMLCanvasElement = kit().canvas();
          const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
          mr = new MediaRecorder(cv.captureStream(fps), { mimeType: type, videoBitsPerSecond: mbps * 1e6 });
          mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
          mr.start();
          await wait(250);
        }
        let t0 = 0;
        await new Promise<void>((done) => {
          kit().cam((ms: number) => {
            if (!t0) t0 = ms;
            const k = Math.min(1, (ms - t0) / (s.secs * 1000));
            if (k >= 1) setTimeout(done, 0);
            return s.cam(k, c);
          });
        });
        kit().cam(() => s.cam(1, c));
        let bytes = 0;
        if (mr) {
          await wait(250);
          const stopped = new Promise((r) => (mr!.onstop = r));
          mr.stop();
          await stopped;
          const blob = new Blob(chunks, { type: 'video/webm' });
          bytes = blob.size;
          film.last = blob;
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `runway-film-${name}.webm`;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        film.log.push(`${name}: ${s.secs}s${rec ? `, saved ${(bytes / 1e6).toFixed(1)} MB` : ''}`);
        return { name, secs: s.secs, bytes };
      };
      film.all = async () => {
        const out = [];
        for (const n of Object.keys(SHOTS)) out.push(await film.run(n, true));
        return out;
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
      btn('● Record all six', () => film.all());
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
