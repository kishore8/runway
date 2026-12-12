'use client';
import { useEffect, useRef } from 'react';

/*
 * Development-only sandbox: the full game running against an in-browser copy of the engine,
 * with no sign-in and no database. Used to look at the 3D world while working on it.
 * In production this page renders nothing.
 */
export default function DevWorld() {
  const ref = useRef<HTMLDivElement>(null);
  const dev = process.env.NODE_ENV === 'development';
  useEffect(() => {
    if (!dev) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const E: any = await import('@/lib/engine/core');
      // this page plays the server too, so it needs every country, like the real server
      E.registerCountries((await import('@/lib/engine/countries/foreign')).FOREIGN);
      let SV: any = null;
      const T = () => Date.now();
      const json = (o: any, st = 200) => new Response(JSON.stringify({ ...o, now: T() }), { status: st, headers: { 'content-type': 'application/json' } });
      const strip = (r: any) => ({ state: E.publicState(r.state), events: r.events.filter((e: any) => !['need_ai', 'news', 'pts'].includes(e.t)) });
      const real = window.fetch.bind(window);
      (window as any).__dev = { get s() { return SV; }, set s(v) { SV = v; }, E };
      window.fetch = (async (url: any, o: any = {}) => {
        const u = String(url);
        if (!u.startsWith('/api/')) return real(url, o);
        const b = o.body ? JSON.parse(o.body) : null;
        if (u === '/api/game' && !b) { if (!SV) return json({ state: null, aiAvailable: false }); const r = E.advance(SV, T()); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
        if (u === '/api/game') { const r = E.newGame({ ...b, seed: 4242, now: T(), lvl: 3, pace: 4 }); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
        if (u === '/api/game/action') { const r = E.act(SV, b, T()); SV = r.state; return json({ ...strip(r), error: r.error }); }
        if (u === '/api/me') return json({ wallet: { gems: 500, skins: ['classic', 'monsoon', 'heritage', 'diwali', 'neon'], skin: localStorage.getItem('devskin') || 'classic', streak: 1, wildcards: { left: 0, free: 3, bonus: 0 }, ads: { wildcard: 0, boost: 0, gems: 0 }, payments: false }, missions: [], skins: [], prices: { wildcard: 15 }, founder: { rep: 0, level: 3, runs: 0, next: 300, perks: [] }, season: { id: 'dev', endsIn: 0, rank: null, reward: null } });
        if (u.startsWith('/api/news')) return json({ news: [{ id: 1, text: 'Dev mode: playing against a local copy of the engine' }] });
        if (u.startsWith('/api/leaderboard')) return json({ rows: [] });
        return json({ error: 'not in dev sandbox' }, 404);
      }) as any;
      const { mountGame } = await import('@/lib/client/game-ui');
      if (!cancelled && ref.current) cleanup = mountGame(ref.current, { adsMode: 'off' });
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [dev]);
  if (!dev) return null;
  return <div ref={ref} />;
}
