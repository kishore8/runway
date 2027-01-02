// UI harness: the real game UI and engine in a page, with the server faked in the browser (like /dev/world).
import * as E from '../../lib/engine/core.ts';
import { mountGame } from '../../lib/client/game-ui.ts';
import { trimForClient, historyOf } from '../../lib/game/history.ts';
let SV: any = null;
const T = () => Date.now();
const json = (o: any, st = 200) => new Response(JSON.stringify({ ...o, now: T() }), { status: st, headers: { 'content-type': 'application/json' } });
// like resolveAi on the server with no AI: every need_ai gets the built-in card
const ai = (r: any) => { let s = r.state; for (const e of r.events.filter((x: any) => x.t === 'need_ai')) s = (E as any).applyAiCard(s, null, e.kind, T()).state; SV = s; return { ...r, state: s }; };
// like forClient on the server: long histories as a recent tail (?full=1 sends them whole, to compare)
const FULL = new URLSearchParams(location.search).get('full');
const strip0 = (r: any) => ({ state: FULL ? E.publicState(r.state) : trimForClient(E.publicState(r.state)), events: r.events.filter((e: any) => !['need_ai', 'news', 'pts'].includes(e.t)) });
const strip = (r: any) => strip0(ai(r));
const real = window.fetch.bind(window);
const BYSLOT: Record<string, any> = {};
let CUR = 'main';
(window as any).__h = { get s() { return SV; }, set s(v) { SV = v; }, E };
window.fetch = (async (url: any, o: any = {}) => {
  const u = String(url);
  if (!u.startsWith('/api/')) return real(url, o);
  const b = o.body ? JSON.parse(o.body) : null;
  // one stored company per slot, like the real server
  const slot = (o.headers && o.headers['x-runway-slot']) || 'main';
  if (slot !== CUR) { BYSLOT[CUR] = SV; SV = BYSLOT[slot] || null; CUR = slot; }
  if (u === '/api/game' && b && slot === 'team') { const r = E.newGame({ ...b, seed: 4242, now: T(), lvl: 3, pace: 1 }); SV = r.state; return json({ ...strip(r), aiAvailable: false, team: { code: 'K7M2QX', role: 'ceo' } }); }
  if (u === '/api/game' && !b) { if (!SV) return json({ state: null, aiAvailable: false }); const r = E.advance(SV, T()); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
  if (u === '/api/game') { const r = E.newGame({ ...b, seed: 4242, now: T(), lvl: 3, pace: 1 }); SV = r.state; return json({ ...strip(r), aiAvailable: false }); }
  if (u === '/api/game/history') { (window as any).__histCalls = ((window as any).__histCalls || 0) + 1; return SV ? json({ history: historyOf(SV) }) : json({ error: 'no active company' }, 404); }
  if (u === '/api/game/action') { // like the real route: a batch applies in order, the last error is reported
    let ev: any[] = [], err: any; for (const a of b.batch || [b]) { const r = E.act(SV, a, T()); SV = r.state; ev = ev.concat(r.events); if (r.error) err = r.error; }
    return json({ ...strip({ state: SV, events: ev }), error: err }); }
  if (u === '/api/feed') return json({ friends: 3, items: [
    { id: 1, me: false, name: 'Kiran', company: 'Chaiwala', kind: 'round', text: 'Chaiwala raised a ₹4 crore seed round', at: new Date(Date.now() - 50 * 6e4).toISOString(), counts: { clap: 2, fire: 1, oof: 0, idea: 0 }, my: 'clap' },
    { id: 2, me: true, name: 'You', company: 'Test Co', kind: 'world', text: 'An AI hype wave: chose "Ship one small, real AI feature"', at: new Date(Date.now() - 5 * 36e5).toISOString(), counts: { clap: 0, fire: 0, oof: 0, idea: 1 }, my: null },
    { id: 3, me: false, name: 'Ravi', company: 'ShipFast', kind: 'ended', text: 'ShipFast ran out of money and shut down after 22 months.', at: new Date(Date.now() - 2 * 864e5).toISOString(), counts: { clap: 0, fire: 0, oof: 3, idea: 0 }, my: null }] });
  if (u === '/api/pledge') return json({ ok: true, pledge: 'runway' });
  if (u === '/api/offers') return json({ incoming: [{ id: '11111111-1111-1111-1111-111111111111', price: 250000000, by: 'Ravi', company: 'ShipFast' }], outgoing: [] });
  if (u === '/api/demo') return json({ available: true, week: '2026-11-30', endsIn: 3 * 864e5, entered: false, left: 75, picks: 1, lastWinners: [{ name: 'Kiran', company: 'Chaiwala', backing: 420 }],
    table: [{ key: 'aaaaaaaaaaaaaaaa', me: false, name: 'Asha', company: 'Kirana Cloud', country: 'in', city: 'Pune', sector: 'saas', pitch: { stage: 'Raising Series A', arr: 42e7, growth: 0.12, users: 5200 }, backing: 310, backers: 9, mine: 25 },
      { key: 'bbbbbbbbbbbbbbbb', me: false, name: 'Ravi', company: 'ShipFast', country: 'in', city: 'Delhi NCR', sector: 'logistics', pitch: { stage: 'Garage', arr: 2e6, growth: 0.4, users: 180 }, backing: 120, backers: 5, mine: 0 }] });
  if (u === '/api/seasons') return json({ available: true, season: '2026-11-30', endsIn: 12 * 864e5, players: 38, me: { rank: 4, growth: 0.27 }, lastChampion: { name: 'Kiran', company: 'Chaiwala', growth: 1.8 }, myLast: null,
    top: [{ name: 'Asha', company: 'Kirana Cloud', growth: 0.62 }, { name: 'Ravi', company: 'ShipFast', growth: 0.41 }, { name: 'Meena', company: 'Tiffin Box', growth: 0.33 }, { name: 'You', company: 'BotCo', growth: 0.27, me: true }, { name: 'Dev', company: 'Fixit', growth: -0.1, ended: 'broke' }] });
  if (u === '/api/team') return json(new URL(location.href).searchParams.get('team') ? { team: { code: 'K7M2QX', role: 'ceo', company: 'BotCo', crew: [{ n: 'You', r: 'ceo', share: 50, me: true }, { n: 'Asha', r: 'cto', share: 50, me: false }] } } : { team: null });
  if (u === '/api/leagues') return json({ endsIn: 3 * 864e5, seasonEndsIn: 12 * 864e5, publicLeagues: [{ code: 'IITM42', name: 'IIT Madras founders', members: 214 }, { code: 'TCSX77', name: 'Ex-TCS founders', members: 88 }], leagues: [{ id: 'l1', name: 'Office friends', code: 'K7M2QX', members: 4, mine: true,
    week: [{ name: 'Asha', company: 'Kirana Cloud', value: 9e7, growth: 0.21, key: 'aaaaaaaaaaaaaaaa', country: 'in' }, { name: 'You', company: 'BotCo', value: 6e7, growth: 0.12, me: true }],
    season: [{ name: 'Asha', company: 'Kirana Cloud', value: 9e7, growth: 0.41, key: 'aaaaaaaaaaaaaaaa', country: 'in' }, { name: 'Ravi', company: 'ShipFast', value: 3e7, growth: 0.3 }, { name: 'You', company: 'BotCo', value: 6e7, growth: 0.18, me: true }] }] });
  if (u === '/api/me') return json({ wallet: { gems: 500, skins: ['classic'], skin: 'classic', streak: 1, wildcards: { left: 0, free: 3, bonus: 0 }, ads: { wildcard: 0, boost: 0, gems: 0 }, payments: false }, missions: [], skins: [], prices: { wildcard: 15 }, founder: { rep: 0, level: 3, runs: 0, next: 300, perks: [] }, season: { id: 'h', endsIn: 0, rank: null, reward: null } });
  if (u.startsWith('/api/news')) return json({ news: [] });
  return json({ rows: [], ok: true });
}) as any;
(async () => {
  // ?energy=1: the founder's energy and the team's morale as two numbers (lib/engine/energy.ts), which is off in the game
  if (new URLSearchParams(location.search).get('energy')) (E as any).setEnergyOn(true);
  const q = new URLSearchParams(location.search).get('state');
  if (q) SV = await (await real(q)).json();
  mountGame(document.getElementById('root'), { adsMode: 'off' });
})();
