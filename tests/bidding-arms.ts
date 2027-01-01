// The contest for a round, played several ways on the same companies: what each way ends with, next to the best offer on the
// table on the first day. Run: node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/bidding-arms.ts [companies]
import * as E from '../lib/engine/core.ts';
const X = E as any, N = Number(process.argv[2]) || 60, CR = 1e7, T0 = 1_800_000_000_000;
const VC = X.INV.filter((x: any) => x.t !== 'govt' && x.t !== 'angel').map((x: any) => x.id);
const start = (k: number, n: number): any => {
  const s: any = E.newGame({ name: 'Asha', co: 'Works ' + k, city: 'Hyderabad', sector: ['saas', 'coffee', 'qcom'][k % 3], year: 2026, seed: 19 + k, now: T0, demo: true, lvl: 4 } as any).state;
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, nextRaid: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, morale: 30 + (k * 13) % 65 });
  const m = s.hist.length; if (m > 1) s.hist[m - 1] = s.hist[m - 2] * (0.95 + ((k * 7) % 20) / 100);
  const ids = Array.from({ length: n }, (_, i) => VC[(k * 3 + i * 5) % VC.length]).filter((x, i, l) => l.indexOf(x) === i);
  s.fr = { g: 1, lead: 'traction', story: 0, intros: 1, inv: ids.map((id) => ({ id, st: 'sheet', at: 0, warm: 0, pitched: 1 })), dd: null, start: s.clock, sheets: ids.map((id, i) => ({ id, pre: (20 + ((k * 5 + i * 7) % 9)) * CR, amt: 4 * CR, inst: 'CCPS', liq: 1 + Number((k + i) % 4 === 0), part: Number((k + i) % 3 === 0), ratchet: 'broad', board: 1, esop: 10, proRata: 1, foreign: 0, countered: 1, mi: s.mi, arr: 1 })) };
  return s;
};
const room = (s: any) => (X.bindView(s), X.bidInfo());
const best = (v: any) => v?.offers.slice().sort((a: any, b: any) => b.now - a.now)[0];
type Way = (v: any, day: number, mem: any) => any;
const sign = (v: any) => ({ type: 'sign', k: best(v).k });
const WAYS: Record<string, Way> = {
  'sign the best at once': (v) => sign(v),
  'sign after 8 days': (v, d) => (d >= 8 ? sign(v) : null),
  'sign after 16 days': (v, d) => (d >= 16 ? sign(v) : null),
  'sign after 28 days': (v, d) => (d >= 28 ? sign(v) : null),
  'sign the first dated price': (v, d) => (v.offers.some((o: any) => o.dated && o.lead) || d >= 28 ? sign(v) : null),
  'ask for last offers at once': (v, d, m) => (v.last ? sign(v) : !m.a && v.offers.length > 1 ? ((m.a = 1), { type: 'bid', t: 'last' }) : d > 20 ? sign(v) : null),
  'wait 12 days, then last offers': (v, d, m) => (v.last ? sign(v) : d >= 12 && !m.a ? (v.offers.length > 1 ? ((m.a = 1), { type: 'bid', t: 'last' }) : sign(v)) : null),
  'tell each about the other, then sign': (v, d, m) => { const o = v.offers.find((x: any) => x.tell); m.n = (m.n || 0) + 1; return o && m.n < 7 ? { type: 'bid', t: 'tell', k: o.k, i: o.tell.i } : sign(v); },
  'tell, then last offers': (v, d, m) => { if (v.last) return sign(v); const o = v.offers.find((x: any) => x.tell); m.n = (m.n || 0) + 1; return o && m.n < 7 ? { type: 'bid', t: 'tell', k: o.k, i: o.tell.i } : !m.a && v.offers.length > 1 ? ((m.a = 1), { type: 'bid', t: 'last' }) : d > 20 || v.offers.length < 2 ? sign(v) : null; },
  // reads only what the page shows: takes a dated price while it leads, lets people who have moved fight on, and asks for last offers once they have
  'read the room': (v, d, m) => {
    if (v.last) return sign(v);
    const b = best(v), moved = v.feed.filter((f: any) => /raised to/.test(f.t)).length;
    if (b.dated && b.dated.days <= 2) return sign(v);
    if (b.walks && b.walks.days <= 2) return sign(v);
    if (v.offers.length < 2 || d > 24) return sign(v);
    const o = v.offers.find((x: any) => x.tell && !/once|second choice/.test(x.say)); m.n = m.n || 0;
    if (o && m.n < 4 && d >= 4) { m.n++; return { type: 'bid', t: 'tell', k: o.k, i: o.tell.i }; }
    return moved >= 3 && !m.a && !b.dated ? ((m.a = 1), { type: 'bid', t: 'last' }) : null;
  },
  'name a false offer, then sign': (v, d, m) => (!m.b ? ((m.b = 1), { type: 'bid', t: 'bluff', k: best(v).k }) : sign(v)),
};
for (const n of [2, 3]) for (const [name, way] of Object.entries(WAYS)) {
  const r: number[] = []; let none = 0;
  for (let k = 0; k < N; k++) {
    let s = (E.advance(start(k, n), T0 + 1000).state as any); const v0 = room(s); if (!v0) continue;
    const base = best(v0).now, mem: any = {}; let got = 0;
    for (let d = 0; d < 60 && s.fr; d++) {
      for (let j = 0; j < 8; j++) { const v = room(s); if (!v || !v.offers.length) break; const a = way(v, d, mem); if (!a) break; const x = E.act(s, a, s.ts + 5); if (x.error) break; s = x.state; if (s.fr?.dd) break; }
      if (s.fr?.dd) { got = s.fr.dd.sheet.pre; break; }
      s = E.advance(s, s.ts + 4000).state as any; if (s.pending) s.pending = null;
      if (!s.fr?.sheets.length) break;
      if (!room(s)) break;
    }
    if (got) r.push(got / base); else none++;
  }
  r.sort((a, b) => a - b); const q = (p: number) => Math.round((r[Math.floor(p * (r.length - 1))] || 0) * 100);
  console.log(`${n} investors  ${name.padEnd(38)} middle ${q(0.5)}%  worst tenth ${q(0.1)}%  best tenth ${q(0.9)}%  left with nobody ${none}`);
}
