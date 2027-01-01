// A test player who uses what an established company is offered: a long aim, agreements with the rival, what a department
// puts first, and handing the company on. Without this no simulated player touched any of them, so a win rate said nothing
// about them. Everything is read from what the screen is given and done with the taps a player has.
//
//   average   picks any of what is offered, by a coin
//   skilled   reads: an aim the company already meets, what each department gives against what the company is short of,
//             and an agreement only with a rival that has not just refused; hands over only while the company earns
import * as E from '../lib/engine/core.ts';
const X = E as any;
export type Use = 'aim' | 'pact' | 'prio' | 'heir';
export const USES: Use[] = ['aim', 'pact', 'prio', 'heir'];
export type Did = Record<Use, number>;
export function user(who: 'average' | 'skilled', on: Use[], coin: () => number) {
  const did: Did = { aim: 0, pact: 0, prio: 0, heir: 0 };
  let month = -1, heirs = 0;
  const any = <T,>(l: T[]): T | undefined => l[Math.floor(coin() * l.length)];
  return {
    did,
    /** Once a month on the campus, with nothing waiting to be answered. */
    step(s: any) {
      if (s.phase !== 'hq' || s.mi === month || s.pending || s.pendingEv) return;
      month = s.mi;
      const tap = (use: Use, a: any) => {
        const r = X.act(s, a, (s.ts || 0) + 1), n = r.state;
        if (r.error || !n) return false;
        if (n !== s) { for (const k of Object.keys(s)) if (!(k in n)) delete s[k]; Object.assign(s, n); }
        did[use]++; return true;
      };
      const see = <T,>(f: () => T): T | null => { X.bindView(s); try { return f(); } catch { return null; } };
      const reads = who === 'skilled';
      if (on.includes('aim')) { const x: any = see(() => X.aimInfo()); if (x && !x.now && x.open.length) { const w: any = reads ? x.open.find((o: any) => !o.short) : coin() < 0.2 ? any(x.open) : null; if (w) tap('aim', { type: 'ambition', id: w.k }); } }
      if (on.includes('pact')) { const x: any = see(() => X.betweenInfo()); if (x?.open.length && (reads || coin() < 0.2)) { const w: any = reads ? x.open.find((o: any) => o.k === (s.hype >= 50 ? 'truce' : 'share') && o.n !== x.no?.n) || any(x.open.filter((o: any) => o.n !== x.no?.n)) : any(x.open); if (w) tap('pact', { type: 'pact', id: w.k }); } }
      if (on.includes('prio')) for (const t of ['acad', 'mkt', 'fin']) {
        const x: any = see(() => X.prioInfo(t)); if (!x || x.held) continue;
        const low = (s.morale ?? 50) < 55, run = see(() => E.runwayM()) ?? 12;
        const id = reads ? (t === 'acad' ? (low ? 'stay' : 'teach') : t === 'mkt' ? ((s.hype ?? 0) < 35 ? 'name' : 'own') : low ? 'time' : run < 12 ? 'raise' : 'spend') : coin() < 0.2 ? (any(x.ways) as any)?.k : '';
        if (id && id !== x.now) tap('prio', { type: 'prio', t, id });
      }
      if (on.includes('heir') && !heirs && s.mi >= 60) {
        const y = (s.fin?.months || []).slice(-12), earns = y.reduce((n: number, m: any) => n + (m.net || 0) - (m.oneoff || 0), 0) > 0;
        if (reads ? earns : coin() < 0.1) {
          const was = s.hold; s.hold = 1;
          if (tap('heir', { type: 'succMenu' }) && s.pending?.k === 'succ') { const o = s.pending.opts, w = reads ? o.find((x: any) => x.who === 'inside') || o[1] : any(o); tap('heir', { type: 'succeed', k: (w as any).k }); heirs = 1; }
          s.hold = was;
        }
      }
    },
  };
}
