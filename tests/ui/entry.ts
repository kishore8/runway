// UI harness: the real game UI and engine in a page, with the server faked in the browser (like /dev/world).
import * as E from '../../lib/engine/core.ts';
import { mountGame } from '../../lib/client/game-ui.ts';
let SV: any = null;
const T = () => Date.now();
const json = (o: any, st = 200) => new Response(JSON.stringify({ ...o, now: T() }), { status: st, headers: { 'content-type': 'application/json' } });
const strip = (r: any) => ({ state: E.publicState(r.state), events: r.events.filter((e: any) => !['need_ai', 'news', 'pts'].includes(e.t)) });
const real = window.fetch.bind(window);
(window as any).__h = { get s() { return SV; }, set s(v) { SV = v; }, E };
window.fetch = (async (url: any, o: any = {}) => {
  const u = String(url);
  if (!u.startsWith('/api/')) return real(url, o);
  const b = o.body ? JSON.parse(o.body) : null;
  if (u === '/api/game' && !b) { if (!SV) return json({ state: null, aiAvailable: false }); const r = E.advance(SV, T()); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
  if (u === '/api/game') { const r = E.newGame({ ...b, seed: 4242, now: T(), lvl: 3, pace: 1 }); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
  if (u === '/api/game/action') { const r = E.act(SV, b, T()); SV = r.state; return json({ ...strip(r), error: r.error }); }
  if (u === '/api/me') return json({ wallet: { gems: 500, skins: ['classic'], skin: 'classic', streak: 1, wildcards: { left: 0, free: 3, bonus: 0 }, ads: { wildcard: 0, boost: 0, gems: 0 }, payments: false }, missions: [], skins: [], prices: { wildcard: 15 }, founder: { rep: 0, level: 3, runs: 0, next: 300, perks: [] }, season: { id: 'h', endsIn: 0, rank: null, reward: null } });
  if (u.startsWith('/api/news')) return json({ news: [] });
  return json({ rows: [], ok: true });
}) as any;
(async () => {
  const q = new URLSearchParams(location.search).get('state');
  if (q) SV = await (await real(q)).json();
  mountGame(document.getElementById('root'), { adsMode: 'off' });
})();
