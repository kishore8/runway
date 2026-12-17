'use client';
/*
 * The landing page's moving parts.
 *  LiveBoard   The departures board runs like a real one: statuses move on, founders depart or get cancelled, new
 *              ones are posted, and each changed cell flips. A clock shows the visitor's own time.
 *  RunwayPath  The five stops light up as you scroll, with a plane taxiing along the line and taking off at the end.
 *  FirstCall   One real decision to try before signing up: the numbers roll to what your answer does.
 * All of it stands still for people who ask for reduced motion.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

type Row = { id: number; from: string; to: string; st: string };
/* every kind of start, and no single one first in line */
const POOL: [string, string][] = [
  ['Student, Pune', 'First 100 users'], ['Quit a bank, London', 'Profitable'], ['Family shop, Lagos', 'Listed on NGX'],
  ['Laid off, Bengaluru', 'Series A'], ['New in town, Dubai', 'Acquired'], ['Second try, Singapore', 'IPO'],
  ['Dropped out, Austin', 'Seed round'], ['Night shifts, Chennai', 'First hire'], ['Ex-teacher, Abuja', '10,000 users'],
  ['Side project, Seattle', 'Series B'], ['Freelancer, Sharjah', 'Break-even'], ['Sold the car, Hyderabad', 'Listed on NSE'],
  ['Third try, Manchester', 'Unicorn'], ['One laptop, Ibadan', 'First customer'], ['Consultant, Singapore', 'Acquired'],
  ['Came home, Kochi', 'Series C'],
];
const START = ['Boarding', 'On time', 'Delayed', 'Final call', 'Cancelled', 'Boarding'];
const KIND: Record<string, string> = { Boarding: 'on', 'On time': 'on', Departed: 'on', Cancelled: 'gone' };
const NEXT: Record<string, string[]> = { 'On time': ['Boarding'], Boarding: ['Final call'], 'Final call': ['Departed'], Delayed: ['Boarding', 'Boarding', 'Cancelled'] };
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function LiveBoard() {
  const [rows, setRows] = useState<Row[]>(() => POOL.slice(0, 6).map(([from, to], i) => ({ id: i, from, to, st: START[i] })));
  const [clock, setClock] = useState('Today');
  const next = useRef(6);
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    tick();
    const c = setInterval(tick, 20000);
    if (reduced()) return () => clearInterval(c);
    const t = setInterval(() => {
      if (document.hidden) return;
      setRows((rs: Row[]) => {
        const i = Math.floor(Math.random() * rs.length), r = rs[i], opts = NEXT[r.st], out = rs.slice();
        if (opts) out[i] = { ...r, st: opts[Math.floor(Math.random() * opts.length)] };
        else { // departed or cancelled: the slot goes to the next founder
          let k = next.current++ % POOL.length;
          while (rs.some((x: Row) => x.from === POOL[k][0])) k = next.current++ % POOL.length;
          out[i] = { id: next.current + 100, from: POOL[k][0], to: POOL[k][1], st: Math.random() < .25 ? 'Delayed' : 'On time' };
        }
        return out;
      });
    }, 2300);
    return () => { clearInterval(c); clearInterval(t); };
  }, []);
  return (
    <div className="lp-board lpx-board" role="img" aria-label="A departures board of founders: where each one started, where they are heading, and whether they are boarding, delayed or cancelled">
      <p className="lp-board-h" aria-hidden="true">
        Departures <small suppressHydrationWarning><i className="lpx-live" /> {clock}</small>
      </p>
      <table aria-hidden="true">
        <thead>
          <tr><th>From</th><th>To</th><th>Status</th></tr>
        </thead>
        <tbody>
          {rows.map((r: Row, i: number) => (
            <tr key={i}>
              <td><span key={r.from} className="lpx-flap">{r.from}</span></td>
              <td><span key={r.to + r.id} className="lpx-flap">{r.to}</span></td>
              <td className={`st ${KIND[r.st] || ''}`}><span key={r.st + r.id} className="lpx-flap">{r.st}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RunwayPath({ stops }: { stops: { icon: string; t: string; d: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reduced()) { setP(1); return; }
    let raf = 0;
    const calc = () => {
      raf = 0;
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect(), vh = window.innerHeight, tall = r.height > vh * .5;
      const start = vh * .8, span = tall ? r.height * .85 : vh * .45;
      setP(Math.max(0, Math.min(1, (start - r.top) / span)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    calc();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const n = stops.length;
  return (
    <ol className={`lpx-path${p >= 1 ? ' done' : ''}`} ref={ref} style={{ ['--p' as any]: p }}>
      <li className="lpx-track" aria-hidden="true"><i /></li>
      <li className="lpx-plane" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="30" height="30"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 00-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" /></svg>
      </li>
      {stops.map((s, i) => (
        <li key={s.t} className={`lpx-stop${p >= (i + .35) / n ? ' lit' : ''}`}>
          <span className="lpx-coin" aria-hidden="true">{i + 1}</span>
          <b><span className="lpx-ic" aria-hidden="true">{s.icon}</span> {s.t}</b>
          <span>{s.d}</span>
        </li>
      ))}
    </ol>
  );
}

/* One decision from month one, for whichever start the visitor picks. Figures in lakh of rupees. */
const STARTS = [
  { k: 'student', l: 'Student', cash: 5, who: 'A senior from college', t: 'Placement week starts Monday and you are not going. You have ₹5 lakh and a side project people use.' },
  { k: 'quit', l: 'Quit a good job', cash: 11, who: 'Your old manager', t: 'You turned down a promotion to do this. You have ₹11 lakh saved and one idea.' },
  { k: 'laidoff', l: 'Laid off', cash: 8, who: 'Your old manager', t: 'You were laid off on Friday. You have ₹8 lakh of severance and one idea.' },
  { k: 'heir', l: 'Family business', cash: 16, who: 'An uncle', t: 'Your father gave you ₹16 lakh and two years to prove you can build your own.' },
];
const ANY = { k: '', l: '', cash: 8, who: 'Someone who believes in you', t: 'You have ₹8 lakh in savings and one idea.' };
const months = (lakh: number) => Math.round(lakh / (8 / 6));
const CALLS = [
  { l: 'Take the money', add: 5, own: 75, say: (r0: number, r1: number) => `${r1} months of runway instead of ${r0}. But a quarter of the company is gone before your first customer, and every later investor will take more.` },
  { l: 'Ask for 10% instead', add: 5, own: 85, say: () => 'They meet you at 15%. Same money, ten points more of your own company. Asking cost you nothing.' },
  { l: 'Say no, stay lean', add: 0, own: 100, say: (r0: number) => `You own all of it. You also have ${r0} months to find a paying customer, and nobody to call when it gets hard.` },
];

function Roll({ v, f }: { v: number; f: (n: number) => string }) {
  const [shown, setShown] = useState(v);
  const from = useRef(v);
  useEffect(() => {
    if (reduced() || from.current === v) { setShown(v); from.current = v; return; }
    const a = from.current, t0 = performance.now();
    let raf = 0;
    const step = (t: number) => { const q = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - q, 4); setShown(a + (v - a) * e); if (q < 1) raf = requestAnimationFrame(step); else from.current = v; };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <b>{f(Math.round(shown))}</b>;
}
export function FirstCall() {
  const [pick, setPick] = useState<number | null>(null);
  const [start, setStart] = useState<string>('');
  const st = STARTS.find((x) => x.k === start) || ANY, r0 = months(st.cash);
  const o = pick == null ? null : CALLS[pick];
  const c = { cash: st.cash + (o ? o.add : 0), own: o ? o.own : 100, run: months(st.cash + (o ? o.add : 0)) };
  return (
    <section className="lpx-call" aria-labelledby="call-h">
      <h2 id="call-h">Make your first call</h2>
      <div className="lpx-card">
        <p className="lpx-when">Practice decision · Month 1</p>
        <div className="lpx-starts" role="group" aria-label="Your start">
          <span>Your start</span>
          {STARTS.map((x) => (
            <button key={x.k} type="button" className={`lpx-start${start === x.k ? ' on' : ''}`} aria-pressed={start === x.k} onClick={() => setStart(start === x.k ? '' : x.k)}>{x.l}</button>
          ))}
        </div>
        <p className="lpx-story">{st.t} {st.who} offers <b>₹5 lakh for 25%</b> of the company you have not started yet.</p>
        <div className="lpx-stats" aria-live="polite">
          <span><small>Cash</small><Roll v={c.cash} f={(n) => `₹${n}L`} /></span>
          <span><small>You own</small><Roll v={c.own} f={(n) => `${n}%`} /></span>
          <span><small>Runway</small><Roll v={c.run} f={(n) => `${n} mo`} /></span>
        </div>
        <div className="lpx-opts">
          {CALLS.map((o, i) => (
            <button key={o.l} type="button" className={`lpx-opt${pick === i ? ' on' : ''}`} aria-pressed={pick === i} onClick={() => setPick(i)}>{o.l}</button>
          ))}
        </div>
        {pick != null && (
          <div className="lpx-res" key={pick}>
            <p>{CALLS[pick].say(r0, c.run)}</p>
            <Link className="btn lp-go" href={start ? `/play?start=${start}` : '/play'}>Start your company</Link>
          </div>
        )}
      </div>
    </section>
  );
}
