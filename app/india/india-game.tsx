'use client';
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import './india.css';
import City3D, { type CityModel } from './city3d';
import { newGame, play, view, SECTORS, SECTOR_IDS, ORIGINS, ORIGIN_IDS, CITIES, BASES, type Base, type GameState, type GameEvent, type Play } from '@/lib/india/api';
import { createOutbox } from '@/lib/india/outbox';
import { read, advice, forecast } from '@/lib/india/systems/brain';
import { describe } from '@/lib/india/systems/memory';
import type { SectorId } from '@/lib/india/data/sectors';
import type { OriginId } from '@/lib/india/data/origins';

type View = ReturnType<typeof view>;
type Screen = 'home' | 'inbox' | 'msg' | 'replay' | 'books' | 'brain' | 'company' | 'money';
type Replay = { week: number; cash: number; customers: number; energy: number; events: GameEvent[] };

const KEY = 'runway-india-v1';
const load = (): GameState | null => { try { const t = localStorage.getItem(KEY); return t ? (JSON.parse(t) as GameState) : null; } catch { return null; } };
const save = (s: GameState | null) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* private mode: play without saving */ } };

const rs = (v: number) => {
  const a = Math.abs(v), sign = v < 0 ? '−' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)}Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(1)}L`;
  return `${sign}₹${Math.round(a).toLocaleString('en-IN')}`;
};
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const diff = (v: number, f: (n: number) => string = (n) => n.toLocaleString('en-IN')) => (v === 0 ? 'no change' : `${v > 0 ? '+' : '−'}${f(Math.abs(v))}`);

export default function IndiaGame() {
  const [s, setS] = useState<GameState | null>(null);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>('home');
  const [open, setOpen] = useState<string | null>(null);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // online: saved to your account and played on the server; local: saved in this browser only (not signed in)
  const [online, setOnline] = useState(false);
  const ver = useRef(0);
  const outbox = useRef(createOutbox()).current; // moves go out one at a time, so quick taps never collide

  useEffect(() => {
    let gone = false;
    fetch('/api/india', { cache: 'no-store' }).then(async (r) => {
      if (gone) return;
      if (r.ok) { const j = await r.json(); setOnline(true); ver.current = j.version; setS(j.state ?? null); }
      else setS(load());
    }).catch(() => { if (!gone) setS(load()); }).finally(() => { if (!gone) setReady(true); });
    return () => { gone = true; };
  }, []);

  // one request at a time, each carrying the version the previous one returned, so quick taps never collide
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  function send(body: object): Promise<{ state: GameState | null; version: number; events?: GameEvent[]; error?: string } | null> {
    const run = queue.current.then(() => post({ ...body, ...('action' in body ? { version: ver.current } : {}) }));
    queue.current = run.catch(() => null);
    return run;
  }
  async function post(body: object): Promise<{ state: GameState | null; version: number; events?: GameEvent[]; error?: string } | null> {
    try {
      const r = await fetch('/api/india', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (typeof j.version === 'number') ver.current = j.version;
      if (j.error) setErr(j.error);
      return j;
    } catch { setErr('No connection. Your last move may not be saved.'); return null; }
  }
  // a clock for the timers; when one runs out, settle it (on the server too, when signed in)
  const [, setClock] = useState(0);
  const ticking = useRef(0);
  useEffect(() => {
    const id = setInterval(() => {
      setClock(Date.now());
      const st = stateRef.current;
      if (st?.tasks?.some((x) => x.until <= Date.now()) && Date.now() - ticking.current > 3000) { ticking.current = Date.now(); goRef.current?.({ t: 'tick' }); }
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const stateRef = useRef<GameState | null>(null);
  stateRef.current = s;
  const goRef = useRef<((a: Play) => boolean) | null>(null);
  useEffect(() => { if (!err) return; const t = setTimeout(() => setErr(null), 3500); return () => clearTimeout(t); }, [err]);

  const v = useMemo(() => (s ? view(s) : null), [s]);
  const mind = useMemo(() => (s ? read(s) : null), [s]);

  function go(a: Play) {
    if (!s || (online && busy)) return false; // the week is turning on the server
    const r = play(s, a);
    if (r.error) { setErr(r.error); return false; }
    setS(r.state);
    if (online) outbox.push(() => send({ action: a, version: ver.current })).then(({ res: j, last }) => { if (last && j?.state !== undefined) setS(j.state); });
    else save(r.state);
    return true;
  }
  goRef.current = go;
  async function endWeek() {
    if (!s || busy) return;
    setBusy(true);
    const before = { week: s.week, cash: s.cash, customers: s.customers, energy: s.founder.energy };
    let next: GameState | null = null, events: GameEvent[] = [];
    if (online) { const { res: j } = await outbox.push(() => send({ action: { t: 'endWeek' }, version: ver.current })); if (j?.state) { next = j.state; events = j.events ?? []; } }
    else { const r = play(s, { t: 'endWeek' }); if (r.error) setErr(r.error); else { next = r.state; events = r.events; save(r.state); } }
    setBusy(false);
    if (!next || next.week === s.week) { if (next) setS(next); return; }
    setS(next);
    setReplay({ ...before, events });
    setScreen('replay');
  }
  async function start(g: GameState, setup: { name: string; company: string; sector: SectorId; city: string; origin: OriginId; base: Base }) {
    if (online) { const j = await send({ start: setup }); if (j?.state) { setS(j.state); setScreen('home'); } return; }
    setS(g); save(g); setScreen('home');
  }
  async function quit() {
    if (online) await outbox.push(() => send({ abandon: true })); else save(null);
    setS(null);
  }

  if (!ready) return <div className="ri"><div className="ri-app" /></div>;
  if (!s || !v || !mind) return <Setup online={online} onStart={start} />;

  const waiting = v.inbox.filter((m) => !m.answered);
  const msg = open ? v.inbox.find((m) => m.id === open) : null;

  const close = () => setScreen('home');
  const nowMs = Date.now();
  const fmt = (ms: number) => { const sec = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return h ? `${h}h ${m}m` : `${m}:${String(x).padStart(2, '0')}`; };
  const free = v.tasks.length < v.builders;
  const level = v.brain.level;
  return (
    <div className="ri ri-game">
      {/* the town is the whole screen; everything else floats on it */}
      <City s={s} v={v} rain={v.week > 6 && ((v.runway != null && v.runway < 2) || v.cash < 0)} onPick={() => setScreen('company')} />

      <header className="ri-hud-top">
        <div className="ri-badge-name">
          <span className="ri-shield" aria-label={`Level ${level}`}>{level}</span>
          <span className="who"><b>{s.company.name}</b><span>Week {v.week + 1} · {v.date}</span>
            {!online && <a href="/login?next=/india">Sign in to save online</a>}</span>
        </div>
        <div className="ri-res">
          <span className="ri-bar-res gold"><i style={{ width: `${Math.max(4, Math.min(100, (v.cash / Math.max(1, v.cash + v.payroll * 3)) * 100))}%` }} /><b>{rs(v.cash)}</b></span>
          <span className="ri-bar-res blue"><i style={{ width: `${(v.hours / 60) * 100}%` }} /><b>{v.hours} hrs</b></span>
          <span className="ri-bar-res green"><i style={{ width: `${v.launched ? Math.min(100, 10 + Math.log10(1 + v.customers) * 25) : 4}%` }} /><b>{v.launched ? `${Math.round(v.customers).toLocaleString('en-IN')} ${v.unit[1]}` : 'Not launched'}</b></span>
          {v.brain.rival.alive && v.launched && <span className="ri-bar-res purple" title={`Your share of the market against ${v.brain.rival.name}`}><i style={{ width: `${Math.round(v.brain.share * 100)}%` }} /><b>You {Math.round(v.brain.share * 100)}% · {v.brain.rival.name}</b></span>}
        </div>
      </header>

      {!v.ended && <div className="ri-builders" aria-label={`Builders: ${v.tasks.length} of ${v.builders} busy`}>
        {Array.from({ length: v.builders }, (_, i) => {
          const tk = v.tasks[i];
          if (!tk) return <span key={i} className="ri-slot free" title="Free builder">Free</span>;
          const p = Math.min(1, (nowMs - tk.start) / Math.max(1, tk.until - tk.start));
          return <span key={i} className="ri-slot"><i style={{ width: `${p * 100}%` }} /><b>{tk.label}</b><em>{fmt(tk.until - nowMs)}</em></span>;
        })}
      </div>}
      {!v.ended && <button className="ri-goals" onClick={() => setScreen('brain')}>
        {v.brain.chestReady ? <b className="chest">Chest ready!</b> : <b>Goals {v.brain.goals.filter((g) => g.done).length}/{v.brain.goals.length}</b>}
        <span>{v.brain.goals.find((g) => !g.done)?.text ?? 'All done today'}</span></button>}
      {!v.ended && v.vault > 0 && <button className={`ri-collect${v.vault >= v.vaultCap * 0.9 ? ' full' : ''}`} onClick={() => go({ t: 'collect' })}>
        <span className="coin" aria-hidden="true" />Collect {rs(v.vault)}{v.vault >= v.vaultCap * 0.9 ? ' · full!' : ''}</button>}
      {!v.ended && (waiting[0] ? (
        <button className="ri-bubble" onClick={() => { setOpen(waiting[0].id); setScreen('msg'); }}>
          <span className="ri-face" aria-hidden="true">{initials(waiting[0].from)}</span>
          <span className="txt"><span className="from">{waiting[0].from} · {waiting[0].expiresWeek - v.week <= 1 ? 'reply this week' : `${waiting[0].expiresWeek - v.week} weeks`}</span><b>{waiting[0].title}</b></span>
          {waiting.length > 1 && <span className="ri-badge">{waiting.length}</span>}
        </button>
      ) : (
        <div className="ri-bubble quiet"><span className="txt"><b>{advice(s)[0]?.text ?? 'Spend your hours, then end the week.'}</b></span></div>
      ))}

      {!v.ended && <nav className="ri-hud-bottom" aria-label="Actions and screens">
        <RoundBtn icon="sell" label={v.launched ? 'Sell 5m' : 'Sell'} disabled={!free || !v.launched} tone="green" onClick={() => go({ t: 'sell' })} />
        <RoundBtn icon="build" label="Build 15m" disabled={!free} tone="blue" onClick={() => go({ t: 'build' })} />
        <RoundBtn icon="inbox" label="Inbox" count={waiting.length} onClick={() => setScreen('inbox')} />
        <RoundBtn icon="money" label="Money" onClick={() => setScreen('money')} />
        <RoundBtn icon="books" label="Books" onClick={() => setScreen('books')} />
        <RoundBtn icon="brain" label="Brain" onClick={() => setScreen('brain')} />
        <RoundBtn icon="company" label="Company" onClick={() => setScreen('company')} />
      </nav>}
      {!v.ended && <button className="ri-end" disabled={busy} onClick={endWeek}><span>End</span><b>week {v.week + 1}</b></button>}

      {v.ended && <Sheet title={({ broke: 'The money ran out', ipo: 'You rang the bell!', acquired: 'You sold the company', burnout: 'You burned out', shutdown: 'You closed the company' } as Record<string, string>)[v.ended.kind] ?? 'The company has ended'} onBack={quit}>
        <p>{v.ended.text}</p><button className="ri-main" onClick={quit}>Start a new company</button></Sheet>}
      {screen === 'msg' && msg && <Message m={msg} week={v.week} hours={v.hours} onBack={() => setScreen(waiting.length > 1 ? 'inbox' : 'home')} onPick={(i) => { if (go({ t: 'reply', id: msg.id, choice: i })) setScreen('home'); }} />}
      {screen === 'inbox' && <Inbox v={v} onBack={close} onOpen={(id) => { setOpen(id); setScreen('msg'); }} />}
      {screen === 'replay' && replay && <ReplaySheet r={replay} s={s} v={v} onDone={close} />}
      {screen === 'books' && <Books s={s} v={v} go={go} onBack={close} />}
      {screen === 'money' && <Money v={v} go={go} onBack={close} />}
      {screen === 'brain' && <Brain s={s} v={v} go={go} onBack={close} />}
      {screen === 'company' && <Company s={s} v={v} go={go} onBack={close} onQuit={() => { if (confirmQuit()) quit(); }} />}
      {err && <div className="ri-toast" role="alert">{err}</div>}
    </div>
  );
}

const ICONS: Record<string, string> = {
  sell: 'M3 10v4h3l5 4V6L6 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
  build: 'M22.7 19 13.6 9.9a6.4 6.4 0 0 0-1.5-6.9A6.6 6.6 0 0 0 4.7 1.7L9 6 6 9 1.6 4.7A6.6 6.6 0 0 0 2.9 12a6.4 6.4 0 0 0 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.3z',
  inbox: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
  money: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.5 6H13c.4.4.7.9.8 1.5h1.7v1.5h-1.7A3.2 3.2 0 0 1 11 14l3.6 4h-2.1L9 14v-1.3h1.5c.9 0 1.6-.5 1.8-1.2H8.5V10h3.8c-.2-.7-.9-1.2-1.8-1.2h-2V7.3h7v.7z',
  books: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM8 6h8v2H8V6zm0 4h8v2H8v-2zm0 4h5v2H8v-2z',
  brain: 'M9 21c0 .6.4 1 1 1h4c.6 0 1-.4 1-1v-1H9v1zm3-19a7 7 0 0 0-4 12.7V17c0 .6.4 1 1 1h6c.6 0 1-.4 1-1v-2.3A7 7 0 0 0 12 2z',
  company: 'M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z',
};
function RoundBtn({ icon, label, onClick, disabled, count, tone }: { icon: string; label: string; onClick: () => void; disabled?: boolean; count?: number; tone?: 'green' | 'blue' }) {
  return (
    <button className={`ri-round${tone ? ` ${tone}` : ''}`} onClick={onClick} disabled={disabled} aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[icon]} /></svg>
      <span className="lbl">{label}</span>
      {!!count && <span className="ri-badge">{count}</span>}
    </button>
  );
}
const confirmQuit = () => typeof window !== 'undefined' && window.confirm('Delete this company and start again? This cannot be undone.');

/* ---------- The city: every shape comes from the company's state ---------- */
const iso = (gx: number, gy: number) => [195 + (gx - gy) * 30, 150 + (gx + gy) * 15] as const;
const HEIGHT: Record<string, number> = { home: 34, cafe: 30, house: 46, cowork: 70, office: 96, darkstore: 40, roastery: 56, kitchen: 44, studio: 52, factory: 62, satellite: 58, gpu: 50, lab: 52, charger: 22, packhouse: 40, plant: 60 };
// walls, shaded wall, roof: bright, one roof colour per kind of building
const BODY: Record<string, [string, string, string]> = {
  home: ['#fff1d6', '#e8d2a8', '#e5483b'], cafe: ['#fff4e0', '#f0d6b0', '#2e9d3a'], house: ['#e8f6ff', '#c7e2f2', '#f08c00'], cowork: ['#d8ecff', '#b5d3f2', '#1e88e5'], office: ['#ece6ff', '#cbbff2', '#7e4fe0'],
  darkstore: ['#dff5d0', '#bfe0aa', '#2e9d3a'], roastery: ['#f5dfc4', '#ddbf98', '#8b4a1f'], kitchen: ['#ffe2cc', '#f0c3a0', '#ff7a1a'],
  studio: ['#ffe0f0', '#f2bcd8', '#e0438a'], factory: ['#e6e8ec', '#c6cad2', '#4a5568'], satellite: ['#e0f4ff', '#b8dcf0', '#00a3c4'],
  gpu: ['#e2f7f0', '#bde6d8', '#0f9d7a'], lab: ['#f2fbff', '#cfe7f2', '#16a2d8'], charger: ['#eaffe0', '#c8ecb4', '#6cc417'],
  packhouse: ['#fff6d9', '#ecdcae', '#d9a400'], plant: ['#fbe9ff', '#e3c6ee', '#b040d0'],
};

function Box({ gx, gy, h, col, lit, total }: { gx: number; gy: number; h: number; col: [string, string, string]; lit: number; total: number }) {
  const [x, y] = iso(gx, gy), w = 30, d = 15;
  const L = `${x - w},${y} ${x},${y + d} ${x},${y + d - h} ${x - w},${y - h}`;
  const R = `${x},${y + d} ${x + w},${y} ${x + w},${y - h} ${x},${y + d - h}`;
  const T = `${x - w},${y - h} ${x},${y + d - h} ${x + w},${y - h} ${x},${y - d - h}`;
  const rows = Math.max(1, Math.floor((h - 10) / 16));
  const wins: ReactElement[] = [];
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) {
    const on = n < lit, wx = x - w + 7 + c * 12, wy = y - h + 10 + r * 16 + c * 6;
    if (n < total) wins.push(<polygon key={n} points={`${wx},${wy} ${wx + 8},${wy + 4} ${wx + 8},${wy + 13} ${wx},${wy + 9}`} fill={on ? (n % 2 ? '#ffd27a' : '#ffb020') : col[1]} />);
    n++;
  }
  return <g><polygon points={`${x - w},${y} ${x},${y + d} ${x + w},${y} ${x},${y - d}`} fill="#0b1020" opacity=".45" transform="translate(4 4)" /><polygon points={L} fill={col[0]} /><polygon points={R} fill={col[1]} /><polygon points={T} fill={col[2]} />{wins}</g>;
}

function City({ s, v, rain, onPick }: { s: GameState; v: View; rain: boolean; onPick: () => void }) {
  const people = v.team.filter((p) => p.joined).length + 1;
  const vans = v.launched ? Math.min(5, Math.ceil(v.newPerWeek / 15) || (v.customers > 0 ? 1 : 0)) : 0;
  const tags: { x: number; y: number; text: string; col: string }[] = [];
  const SLOTS = v.plots;
  const model: CityModel = { items: [], trees: SLOTS.slice(v.campus.length).filter((_, i) => i % 3 === 0), vans, rain, tags: [], land: v.land, rival: v.brain.rival.alive && v.week >= 3 ? { name: v.brain.rival.name, level: v.brain.rival.level } : null };
  const drawn = v.campus.map((b, i) => {
    const [gx, gy] = SLOTS[i % SLOTS.length];
    const [x, y] = iso(gx, gy);
    const h = (HEIGHT[b.type] ?? 40) + (b.level - 1) * 14;
    if (b.building) {
      const text = `${b.name} · ${b.readyIn} wk${b.readyIn === 1 ? '' : 's'}`;
      tags.push({ x, y: y - 70, text, col: 'var(--saffron)' });
      model.items.push({ id: b.id, gx, gy, h: 0, col: BODY.home, lit: 0, windows: 0, building: true });
      model.tags.push({ gx, gy, h: 80, text, col: 'var(--saffron)' });
      return <g key={b.id}><polygon points={`${x - 30},${y} ${x},${y + 15} ${x + 30},${y} ${x},${y - 15}`} fill="none" stroke="#ffb020" strokeWidth="2" strokeDasharray="5 4" />
        <line x1={x} y1={y} x2={x} y2={y - 90} stroke="#ffb020" strokeWidth="3" /><line x1={x - 18} y1={y - 84} x2={x + 40} y2={y - 84} stroke="#ffb020" strokeWidth="3" /><line x1={x + 34} y1={y - 84} x2={x + 34} y2={y - 60} stroke="#ffb020" strokeWidth="1.5" /></g>;
    }
    const work = ['home', 'cafe', 'house', 'cowork', 'office'].includes(b.type);
    const desks = b.type === 'home' ? 2 : b.type === 'cafe' ? 2 : work ? Math.max(4, Math.floor((h - 10) / 16) * 2) : 4;
    const lit = work ? Math.min(desks, people) : v.launched ? desks : 0;
    { tags.push({ x, y: y - h - 22, text: b.name, col: 'var(--lav)' }); model.tags.push({ gx, gy, h, text: b.name, col: 'var(--lav)' }); }
    model.items.push({ id: b.id, gx, gy, h, col: BODY[b.type] ?? BODY.home, lit, windows: desks, building: false });
    return <Box key={b.id} gx={gx} gy={gy} h={h} col={BODY[b.type] ?? BODY.home} lit={lit} total={desks} />;
  });
  const used = v.campus.length;
  const trees = SLOTS.slice(used, used + 6).map(([gx, gy], i) => { const [x, y] = iso(gx, gy); return <g key={i}><ellipse cx={x} cy={y + 4} rx="9" ry="4" fill="#0b1020" opacity=".4" /><circle cx={x} cy={y - 8} r="9" fill="#2f7a52" /><circle cx={x + 4} cy={y - 12} r="5" fill="#3ccb7f" opacity=".6" /></g>; });
  if (v.launched) tags.push({ x: 110, y: 340, text: `${v.customers.toLocaleString('en-IN')} ${v.unit[v.customers === 1 ? 0 : 1]}`, col: 'var(--green)' });
  else tags.push({ x: 195, y: 360, text: v.blockers.length ? 'Not launched yet' : 'Ready to launch', col: 'var(--coral)' });
  const last = tags[tags.length - 1];
  model.tags.push({ gx: v.launched ? 1.5 : 3.5, gy: 7.6, h: 0, text: last.text, col: last.col });
  const label = `Your company: ${v.campus.length} buildings, ${people} people, ${v.customers} ${v.unit[1]}`;
  return <City3D model={model} label={label} onPick={onPick} fallback={
    <section className={`ri-city${rain ? ' rain' : ''}`} aria-label={`Your company: ${v.campus.length} buildings, ${people} people, ${v.customers} ${v.unit[1]}`}>
      <svg viewBox="0 0 390 470" role="img" aria-hidden="true">
        <polygon points="195,45 405,150 195,255 -15,150" transform="translate(0 60)" fill="#1b2a22" />
        <polygon points="-15,210 195,315 195,327 -15,222" fill="#15251c" /><polygon points="195,315 405,210 405,222 195,327" fill="#122019" />
        <polygon points="45,330 255,225 285,240 75,345" fill="#2a3350" />
        <line x1="60" y1="337" x2="270" y2="232" stroke="#3f4a6e" strokeWidth="2" strokeDasharray="8 8" />
        {trees}{drawn}
        {Array.from({ length: vans }, (_, i) => (
          <g key={i} className="ri-van" style={{ animationDelay: `${-i * 1.2}s` }}>
            <g transform="translate(250 236)"><polygon points="-14,0 0,-7 14,0 0,7" fill="#eef2f8" /><polygon points="-14,0 0,7 0,-1 -14,-8" fill="#c9d1e0" /><polygon points="0,7 14,0 14,-8 0,-1" fill="#aeb8cc" /><polygon points="-14,-8 0,-1 14,-8 0,-15" fill="#fff" /></g>
          </g>
        ))}
        {rain && Array.from({ length: 40 }, (_, i) => <line key={i} x1={(i * 37) % 390} y1={(i * 53) % 470} x2={(i * 37) % 390 - 4} y2={(i * 53) % 470 + 12} stroke="#7d8db3" strokeWidth="1" opacity=".4" />)}
      </svg>
      {tags.map((t, i) => <span key={i} className="ri-tag" style={{ left: `${(t.x / 390) * 100}%`, top: `${(t.y / 470) * 100}%`, color: t.col }}>{t.text}</span>)}
    </section>} />;
}

/* ---------- Sheets ---------- */
function Sheet({ title, sub, onBack, right, children }: { title: string; sub?: string; onBack: () => void; right?: ReactNode; inline?: boolean; children: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onBack]);
  return (
    <div className="ri-shade" onClick={(e) => { if (e.target === e.currentTarget) onBack(); }}>
      <div className="ri-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="ri-banner"><div className="title">{sub && <span className="sub">{sub}</span>}<h1>{title}</h1></div>{right}
          <button className="ri-x" onClick={onBack} aria-label="Close">×</button></div>
        <div className="ri-body">{children}</div>
      </div>
    </div>
  );
}

function Message({ m, week, hours, onBack, onPick }: { m: View['inbox'][number]; week: number; hours: number; onBack: () => void; onPick: (i: number) => void }) {
  const left = m.expiresWeek - week;
  return (
    <Sheet title={m.title} sub={`From ${m.from}`} onBack={onBack} right={!m.answered && <span className={`ri-chip ${left <= 1 ? 'c' : 't'}`}>{left <= 1 ? 'Reply this week' : `${left} weeks`}</span>}>
      <p style={{ fontSize: 16 }}>{m.text}</p>
      {m.why && <div className="ri-card"><span className="mut small" style={{ display: 'block', marginBottom: 4 }}>Why this reached you now</span><span style={{ fontSize: 14, lineHeight: 1.45 }}>{m.why}</span></div>}
      {m.answered ? (
        <div className="ri-card"><span className="mut small">You chose</span><p style={{ fontWeight: 700 }}>{m.choices[m.answered.choice]?.label}</p><p className="mut" style={{ fontSize: 14 }}>{m.answered.result}</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
          {m.choices.map((c, i) => {
            const fx = describe(c.effect, c.cash ?? 0, c.hours ?? 0);
            if (c.lasting?.length) fx.push('lasts a while');
            if (c.later?.length) fx.push('more comes later');
            const short = (c.hours ?? 0) > hours;
            return <button key={i} className="ri-btn" disabled={short} onClick={() => onPick(i)}><span>{c.label}</span><span className="sub">{short ? `Needs ${c.hours} hours, you have ${hours}` : fx.join(' · ') || 'Nothing changes right away'}</span></button>;
          })}
        </div>
      )}
    </Sheet>
  );
}

function Inbox({ v, onBack, onOpen }: { v: View; onBack: () => void; onOpen: (id: string) => void }) {
  const list = [...v.inbox].reverse();
  return (
    <Sheet title="Inbox" onBack={onBack}>
      {list.length === 0 && <p className="mut">Nothing yet. People write to you as the company grows.</p>}
      {list.map((m) => (
        <button key={m.id} className="ri-card ri-msg" onClick={() => onOpen(m.id)} style={{ opacity: m.answered ? 0.65 : 1 }}>
          <span className="ri-face" aria-hidden="true">{initials(m.from)}</span>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}><span className="mut small">{m.from} · week {m.week + 1}</span><span style={{ fontWeight: 700 }}>{m.title}</span>
            {m.answered && <span className="mut small">{m.choices[m.answered.choice]?.label}</span>}</span>
        </button>
      ))}
    </Sheet>
  );
}

function ReplaySheet({ r, s, v, onDone }: { r: Replay; s: GameState; v: View; onDone: () => void }) {
  const dc = Math.round(s.cash - r.cash), du = Math.round(s.customers - r.customers), de = Math.round(s.founder.energy - r.energy);
  const choices = s.decisions.filter((d) => d.week === r.week);
  const head = du > 0 ? `You won ${du} ${v.unit[du === 1 ? 0 : 1]}` : du < 0 ? `You lost ${-du} ${v.unit[-du === 1 ? 0 : 1]}` : dc >= 0 ? 'A steady week' : 'A costly week';
  const f = forecast(s);
  return (
    <Sheet title={head} sub={`Week ${r.week + 1} is done`} onBack={onDone}>
      <div className="ri-card ri-big">
        <div><span className="num">{rs(s.cash)}</span><span className={`small ${dc >= 0 ? 'g' : 'c'}`}>{diff(dc, rs)}</span></div>
        <div><span className="num">{Math.round(s.customers).toLocaleString('en-IN')}</span><span className={`small ${du >= 0 ? 'g' : 'c'}`}>{diff(du)}</span></div>
        <div><span className="num">{Math.round(s.founder.energy)}%</span><span className={`small ${de >= 0 ? 'g' : 'c'}`}>energy {diff(de)}</span></div>
      </div>
      {choices.length > 0 && <><h2 className="ri-sec">What your choices did</h2>
        <div>{choices.map((d) => <div key={d.id} className="ri-row"><span>{d.choice}<span className="mut small" style={{ display: 'block' }}>{d.title}</span></span><b className={d.cash < 0 ? 'c' : 'g'}>{d.effects[0] ?? (d.cash ? rs(d.cash) : '')}</b></div>)}</div></>}
      {r.events.length > 0 && <><h2 className="ri-sec">What happened</h2>
        <div>{r.events.map((e, i) => <div key={i} className="ri-row"><span className={e.kind === 'bad' ? 'c' : e.kind === 'good' ? 'g' : ''}>{e.text}</span></div>)}</div></>}
      <div className="ri-card" style={{ fontSize: 14, lineHeight: 1.5 }}><span className="mut small" style={{ display: 'block', marginBottom: 4 }}>If nothing changes</span>
        {f.outInMonths != null ? <>Cash runs out in about <b className="c">{f.outInMonths} months</b>.</> : <>You keep about <b className="g">{rs(f.net)}</b> a month.</>}</div>
      <button className="ri-main" onClick={onDone}>Start week {s.week + 1}</button>
    </Sheet>
  );
}

function Books({ s, v, go, onBack }: { s: GameState; v: View; go: (a: Play) => boolean; onBack: () => void }) {
  const last = v.books[v.books.length - 1];
  const m = v.monthSoFar;
  const due = v.filings.filter((f) => f.status === 'due');
  return (
    <Sheet title={`${m.label} books`} onBack={onBack}>
      <div className="ri-card"><span className="mut small">Runway at this burn</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="num" style={{ fontSize: 34 }}>{v.runway == null ? 'Profitable' : `${v.runway.toFixed(1)} months`}</span></div>
        <div className="ri-bar" style={{ marginTop: 8 }}><i style={{ width: `${v.runway == null ? 100 : Math.min(100, (v.runway / 12) * 100)}%`, background: v.runway != null && v.runway < 3 ? 'var(--coral)' : 'var(--green)' }} /></div></div>
      <h2 className="ri-sec">This month so far</h2>
      <div>
        <div className="ri-row"><span>Revenue</span><b className="g num">{rs(m.revenue)}</b></div>
        {m.cogs > 0 && <div className="ri-row"><span>Partners and cost of sales</span><b className="c num">{rs(-m.cogs)}</b></div>}
        {m.salaries > 0 && <div className="ri-row"><span>Payroll · {v.headcount} people</span><b className="c num">{rs(-m.salaries)}</b></div>}
        {m.rent > 0 && <div className="ri-row"><span>Rent</span><b className="c num">{rs(-m.rent)}</b></div>}
        {m.marketing > 0 && <div className="ri-row"><span>Marketing</span><b className="c num">{rs(-m.marketing)}</b></div>}
        {m.items.map((it, i) => <div key={i} className="ri-row"><span>{it.label}{it.source && <span className="mut small"> · your choice</span>}</span><b className={`num ${it.amount < 0 ? 'c' : 'g'}`}>{rs(it.amount)}</b></div>)}
        <div className="ri-row" style={{ border: 0 }}><b>Payroll and rent at month end</b><b className="num c">{rs(-(v.payroll + v.rent))}</b></div>
      </div>
      {last && <><h2 className="ri-sec">Last month: {last.label}</h2><div className="ri-row"><span>Kept after everything</span><b className={`num ${last.net < 0 ? 'c' : 'g'}`}>{rs(last.net)}</b></div></>}
      <h2 className="ri-sec">Filings</h2>
      {v.returns.apply && !v.returns.done && !v.returns.covered && (
        <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><span>This month’s GST and TDS returns</span>
          <div className="ri-row3" style={{ gridTemplateColumns: '1fr 1fr' }}><button className="ri-btn mid" onClick={() => go({ t: 'returns', via: 'self' })}>Myself · {v.returns.hours}h</button><button className="ri-btn mid" onClick={() => go({ t: 'returns', via: 'ca' })}>CA · {rs(v.returns.caFee)}</button></div></div>)}
      {v.filings.map((f) => (
        <div key={f.id} className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ fontWeight: 700 }}>{f.name}</span>
            <span className={`ri-chip ${f.status === 'done' ? 'g' : f.status === 'due' ? 'c' : f.status === 'filed' ? 't' : 'mut'}`}>{f.status === 'filed' ? `${f.readyIn} wk` : f.status === 'optional' ? 'optional' : f.status}</span></div>
          {f.why && <span className="mut small">{f.why}</span>}
          {(f.status === 'due' || f.status === 'optional') && <div className="ri-row3" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button className="ri-btn mid" onClick={() => go({ t: 'file', id: f.id, via: 'self' })}>Myself · 10 min</button>
            <button className="ri-btn mid" onClick={() => go({ t: 'file', id: f.id, via: 'ca' })}>CA · {rs(f.fee + f.caFee)}</button></div>}
        </div>
      ))}
      {due.length === 0 && <p className="mut small">Nothing overdue.</p>}
    </Sheet>
  );
}

function Brain({ s, v, go, onBack }: { s: GameState; v: View; go: (a: Play) => boolean; onBack: () => void; inline?: boolean }) {
  const b = v.brain, tips = advice(s);
  const top = read(s).all.filter((x) => x.level >= 0.2).sort((x, y) => y.level - x.level).slice(0, 6);
  return (
    <Sheet title="The brain" sub="What the game has learned about you" onBack={onBack}>
      <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>Founder level {b.level}</b><span className="mut small">{b.xp - b.levelFrom} / {b.levelTo - b.levelFrom} XP</span></div>
        <div className="ri-bar"><i style={{ width: `${((b.xp - b.levelFrom) / Math.max(1, b.levelTo - b.levelFrom)) * 100}%`, background: 'linear-gradient(#d6b4ff,#8a5cd6)' }} /></div>
      </div>
      <h2 className="ri-sec">Today</h2>
      {b.chestReady && <button className="ri-btn mid" onClick={() => go({ t: 'chest' })}>Open today&apos;s chest</button>}
      {b.goals.map((g) => (
        <div key={g.id} className="ri-row"><span>{g.done ? '✓ ' : ''}{g.text}{g.skill && <span className="mut small"> · trains {g.skill}</span>}</span><b className={g.done ? 'g' : ''}>{g.have}/{g.need} · {g.xp} XP</b></div>
      ))}
      <h2 className="ri-sec">Mood: {({ calm: 'calm', buildup: 'building up', crisis: 'crisis', breather: 'breather' } as Record<string, string>)[b.mood]}</h2>
      <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 14 }}>{b.moodText}</span>
        <div className="ri-bar"><i style={{ width: `${Math.round(b.tension * 100)}%`, background: b.tension > 0.7 ? 'linear-gradient(#ff8a7a,#e5483b)' : b.tension > 0.45 ? 'linear-gradient(#ffe27a,#f5b400)' : 'linear-gradient(#b4f07e,#4cbb2e)' }} /></div>
        <span className="mut small">Next visitor in about {Math.max(1, Math.round(b.nextVisitIn / 60000))} min, if you are here.</span>
      </div>
      <h2 className="ri-sec">Your founder profile</h2>
      {b.profile.map((p) => (
        <div key={p.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span>{p.name}{p.key === b.weakest ? ' · your weakest: today\'s goal trains it' : ''}</span><b>{p.value}</b></div>
          <div className="ri-bar"><i style={{ width: `${p.value}%`, background: p.key === b.weakest ? 'linear-gradient(#ffb3a8,#e5483b)' : 'linear-gradient(#9fe0ff,#2f8fe0)' }} /></div>
        </div>
      ))}
      <h2 className="ri-sec">Your rival: {b.rival.name}</h2>
      <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
        {!b.rival.alive ? <b className="g">They gave up. You won your market.</b> : <>
          <span>A real competitor in your market, with its building across the road. Every customer they win is one you cannot. They watch {b.rival.habitText} and will come for it.</span>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>You: {v.customers.toLocaleString('en-IN')}</b><b className="c">{b.rival.name}: {b.rival.customers.toLocaleString('en-IN')}</b></div>
          <div className="ri-bar"><i style={{ width: `${Math.round(b.share * 100)}%`, background: 'linear-gradient(#d6b4ff,#8a5cd6)' }} /></div>
          <span className="mut small">Hold more than 80% of the market for two months and they give up, or offer to sell to you. Their strength: {Math.round(b.rival.strength * 100)}%.</span>
        </>}
      </div>
      {b.rival.news.length > 0 && b.rival.news.slice(0, 5).map((n, i) => <div key={i} className="ri-row"><span className={n.good ? 'g' : ''}>{n.text}</span><span className="mut small">wk {n.week + 1}</span></div>)}
      {tips.length > 0 && <><h2 className="ri-sec">Advice</h2>{tips.slice(0, 3).map((x, i) => <div key={i} className="ri-card" style={{ fontSize: 14 }}><b>{x.text}</b><span className="mut small" style={{ display: 'block', marginTop: 4 }}>{x.why}</span></div>)}</>}
      <h2 className="ri-sec">What it sees in your company</h2>
      {top.map((x) => (
        <div key={x.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 14 }}>{x.text}</span>
          <div className="ri-bar"><i style={{ width: `${Math.round(x.level * 100)}%`, background: x.good ? 'linear-gradient(#b4f07e,#4cbb2e)' : x.level > 0.7 ? 'linear-gradient(#ff8a7a,#e5483b)' : 'linear-gradient(#ffe27a,#f5b400)' }} /></div>
        </div>
      ))}
      <p className="mut small">The brain is a set of clear rules and running averages, not a black box: every number here comes from your choices and your books.</p>
    </Sheet>
  );
}

function Company({ s, v, go, onBack, onQuit }: { s: GameState; v: View; go: (a: Play) => boolean; onBack: () => void; onQuit: () => void }) {
  const free = v.tasks.length < v.builders;
  return (
    <Sheet title="Company" sub={`${SECTORS[s.company.sector].name} · ${s.company.city}`} onBack={onBack}>
      <h2 className="ri-sec">Your chain</h2>
      {v.chain.map((c) => (
        <div key={c.id} className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ fontWeight: 700 }}>{c.name}</span>
            <span className={`ri-chip ${c.live ? 'g' : c.chosen ? 't' : 'c'}`}>{c.live ? 'live' : c.chosen ? `${c.readyIn} wk` : 'needed'}</span></div>
          <span className="mut small">{c.what}</span>
          {!c.chosen && c.options.map((o) => <button key={o.id} className="ri-btn" disabled={!free} onClick={() => go({ t: 'sign', stage: c.id, option: o.id })}><span>{o.name}</span><span className="sub">{o.note} · {o.cut ? `${Math.round(o.cut * 100)}% of revenue` : 'in-house'}{o.fixed ? ` · ${rs(o.fixed)}/month` : ''} · {o.setupWeeks} wk · 10 min</span></button>)}
          {c.canNegotiate && <button className="ri-btn mid" onClick={() => go({ t: 'negotiate', stage: c.id })}>Negotiate · 10 min</button>}
        </div>
      ))}
      <h2 className="ri-sec">Team · {v.headcount} of {v.desks} desks</h2>
      {v.team.map((p) => <div key={p.id} className="ri-row"><span>{p.name} <span className="mut small">{p.roleName}{p.joined ? '' : ` · joins in ${p.joinsIn} wk`}</span></span><b className="num">{rs(p.salary)}/mo</b></div>)}
      {v.roles.map((r) => <button key={r.id} className="ri-btn" disabled={!free} onClick={() => go({ t: 'hire', role: r.id })}><span>Hire a {r.name.toLowerCase()} · {rs(r.salary)}/month</span><span className="sub">{r.does} · {r.noticeWeeks} wk notice · 20 min interviews</span></button>)}
      <h2 className="ri-sec">Build · {v.campus.length} of {v.plots.length} spots used</h2>
      {v.nextLand && <button className="ri-btn" disabled={!free || v.cash < v.nextLand.cost} onClick={() => go({ t: 'expand' })}>
        <span>Buy the plot next door: {v.nextLand.size}×{v.nextLand.size}</span>
        <span className="sub">{rs(v.nextLand.cost)} · {v.nextLand.minutes >= 60 ? `${v.nextLand.minutes / 60} h` : `${v.nextLand.minutes} min`} to clear · room for more buildings</span></button>}
      {v.buildable.map((b) => <button key={b.id} className="ri-btn" disabled={b.max || b.busy || !free} onClick={() => go({ t: 'construct', type: b.id })}>
        <span>{b.name}{b.next > 1 ? ` level ${b.next}` : ''}</span><span className="sub">{b.max ? 'At the top level' : b.busy ? 'Already building' : `${b.what} · ${rs(b.level.cost)} · ${Math.max(10, b.level.weeks * 30) >= 60 ? `${Math.max(10, b.level.weeks * 30) / 60} h` : `${Math.max(10, b.level.weeks * 30)} min`} · ${rs(b.level.monthly)}/month`}</span></button>)}
      <h2 className="ri-sec">Price and marketing</h2>
      <div className="ri-row"><span>Price · {rs(v.listPrice * v.price)} a month</span><span style={{ display: 'flex', gap: 6 }}>
        <button className="ri-back" aria-label="Lower price" onClick={() => go({ t: 'price', value: Math.round((v.price - 0.05) * 100) / 100 })}>−</button>
        <button className="ri-back" aria-label="Raise price" onClick={() => go({ t: 'price', value: Math.round((v.price + 0.05) * 100) / 100 })}>+</button></span></div>
      <div className="ri-row"><span>Marketing · {rs(v.marketing)} a month</span><span style={{ display: 'flex', gap: 6 }}>
        <button className="ri-back" aria-label="Spend less" onClick={() => go({ t: 'marketing', value: Math.max(0, v.marketing - 25000) })}>−</button>
        <button className="ri-back" aria-label="Spend more" onClick={() => go({ t: 'marketing', value: v.marketing + 25000 })}>+</button></span></div>
      <button className="ri-btn mid" disabled={v.hours <= 0} onClick={() => go({ t: 'rest', hours: v.hours })}>Rest for the rest of the week · {v.hours}h</button>
      <button className="ri-btn mid" style={{ marginTop: 16 }} onClick={onQuit}>Delete this company</button>
    </Sheet>
  );
}

function Money({ v, go, onBack }: { v: View; go: (a: Play) => boolean; onBack: () => void }) {
  const free = v.tasks.length < v.builders;
  const m = v.money;
  const ready = Math.min(1, m.next.readiness);
  return (
    <Sheet title="Money" sub={`You own ${m.own}%`} onBack={onBack}>
      <div className="ri-card ri-big" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div><span className="num">{rs(m.revenueMonth)}</span><span className="mut small">revenue a month</span></div>
        <div><span className={`num ${m.growth >= 0 ? 'g' : 'c'}`}>{m.growth >= 0 ? '+' : ''}{Math.round(m.growth * 100)}%</span><span className="mut small">growth a month</span></div>
      </div>
      {m.raised.length > 0 && <><h2 className="ri-sec">Raised so far</h2>
        {m.raised.map((r, i) => <div key={i} className="ri-row"><span>{r.name} · {r.investor}</span><b className="num">{rs(r.amount)} for {r.pct}%</b></div>)}</>}
      <h2 className="ri-sec">{m.round ? `${m.round.name} round is open` : `Next: ${m.next.name}`}</h2>
      {!m.round && <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="mut small">How ready investors will think you are</span>
        <div className="ri-bar"><i style={{ width: `${Math.round(ready * 100)}%`, background: ready >= 0.9 ? 'var(--green)' : 'var(--saffron)' }} /></div>
        <span style={{ fontSize: 14 }}>{m.next.revenue ? `They expect about ${rs(m.next.revenue)} of revenue a month.` : `They expect a product past ${m.next.product}.`} Likely value: about {rs(m.next.valuation)}.</span>
        <button className="ri-btn mid" disabled={v.hours < m.hours.raise} onClick={() => go({ t: 'raise' })}>Open the round · {m.hours.raise}h</button>
      </div>}
      {m.round && m.investors.map((i) => (
        <button key={i.id} className="ri-btn" disabled={i.pitched || !free} onClick={() => go({ t: 'pitch', investor: i.id })}>
          <span>{i.name} <span className="mut small">· {i.firm}</span></span>
          <span className="sub">{i.waiting ? 'Pitched: waiting for their answer' : i.pitched ? 'Pitched this round' : `${i.note}${i.focus ? '' : ' Not your sector.'} · 20 min`}</span>
        </button>))}
      {m.grants.length > 0 && <h2 className="ri-sec">Government grants</h2>}
      {m.grants.map((g) => (
        <button key={g.id} className="ri-btn" disabled={!!g.state || !!g.blocker} onClick={() => go({ t: 'grant', id: g.id })}>
          <span>{g.name}{g.amount ? ` · ${rs(g.amount)}` : ''}</span>
          <span className="sub">{g.state === 'applied' ? `Applied · decision in ${g.decideIn} wk` : g.state === 'won' ? 'Approved' : g.state === 'lost' ? 'Turned down' : g.blocker ?? `${g.what} · ${g.hours}h`}</span>
        </button>))}
      <h2 className="ri-sec">Listing on the stock exchange</h2>
      {m.ipo ? <div className="ri-card">Your IPO is with SEBI. Listing in about <b className="t">{m.ipo.readyIn} weeks</b>, if revenue holds.</div> : (
        <div className="ri-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {m.ipoBlockers.map((b, i) => <span key={i} className="mut" style={{ fontSize: 14 }}>· {b}</span>)}
          <button className="ri-main" disabled={m.ipoBlockers.length > 0} onClick={() => go({ t: 'ipo' })}>{m.ipoBlockers.length ? 'Not ready to list yet' : 'File for an IPO'}</button>
        </div>)}
    </Sheet>
  );
}

/* ---------- New company ---------- */
const NAME_IDEAS: Record<SectorId, string[]> = {
  qcom: ['Gully Mart', 'Dash Kirana', 'Sabzi Now'], saas: ['Ledgerly', 'Khata Cloud', 'Rota'], coffee: ['Malnad Roasters', 'Bean Kaapi', 'Estate Cup'],
  upi: ['PayNook', 'Chillr', 'Setu Pay'], edtech: ['Padhai', 'Class Ninety', 'Vidya Lab'], kitchen: ['Tiffin Tales', 'Dabba Co', 'Ghar Ka Khana'],
  defence: ['Kavach Systems', 'Trishul Dynamics', 'Sentinel Labs'], space: ['Akash Orbital', 'Garuda Space', 'Nakshatra'], ai: ['Bhasha AI', 'Sutra Labs', 'Vaani'],
  diag: ['Sehat Labs', 'Nabz', 'Test Ghar'], lend: ['Udhaar Capital', 'Khata Credit', 'Munim'], ev: ['Charge Adda', 'Bijli Hub', 'Volt Gali'],
  agri: ['Mandi Direct', 'Kheti Fresh', 'Haryali'], skin: ['Dhoop Care', 'Tvacha', 'Glow Ritual'], chip: ['Silicon Kaveri', 'Vajra Semi', 'Tejas Micro'],
};
const BASE_INFO: Record<Base, { name: string; cost: string; note: string }> = {
  home: { name: 'Your flat', cost: 'Free · 2 desks', note: 'The dining table. Hard to bring people in.' },
  cafe: { name: 'A café table', cost: '₹6,000 a month in coffee · 1 desk', note: 'Noisy, cheap, and you meet people.' },
  cowork: { name: 'Coworking desks', cost: '₹60,000 a month · 6 desks', note: 'Look serious from day one. Dear per desk.' },
  house: { name: 'Rent a house', cost: '₹35,000 a month + ₹1.05L deposit · 5 desks', note: 'Room for a first team, and a door with your name on it.' },
};
function Setup({ online, onStart }: { online: boolean; onStart: (s: GameState, setup: { name: string; company: string; sector: SectorId; city: string; origin: OriginId; base: Base }) => void }) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [sector, setSector] = useState<SectorId>('coffee');
  const [city, setCity] = useState<string>('Bengaluru');
  const [origin, setOrigin] = useState<OriginId>('quit');
  const [base, setBase] = useState<Base>('home');
  const ok = name.trim().length > 0 && company.trim().length > 0;
  return (
    <div className="ri"><div className="ri-app"><div className="ri-body" style={{ paddingTop: 24 }}>
      <span className="mut small">Runway India · preview</span>
      <h1 style={{ fontSize: 34, lineHeight: 1.05 }}>Start a company in India</h1>
      <p className="mut">Every week you get 60 hours. Everything that happens after comes from what you do with them.</p>
      {!online && <p className="mut small">Not signed in: this company is saved in this browser only. <a href="/login?next=/india" style={{ color: 'var(--teal)' }}>Sign in</a> to keep it in your account.</p>}
      <label className="ri-field">Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kishore" maxLength={24} /></label>
      <h2 className="ri-sec">What will you build?</h2>
      <div className="ri-pick">{SECTOR_IDS.map((id) => <button key={id} className="ri-btn" aria-pressed={sector === id} onClick={() => setSector(id)}><span>{SECTORS[id].name}</span><span className="sub">{SECTORS[id].pitch}</span></button>)}</div>
      <label className="ri-field">Company name<input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={NAME_IDEAS[sector][0]} maxLength={28} /></label>
      <div className="ri-sugg">{NAME_IDEAS[sector].map((n) => <button key={n} onClick={() => setCompany(n)}>{n}</button>)}</div>
      <label className="ri-field">City<select value={city} onChange={(e) => setCity(e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <h2 className="ri-sec">How did you get here?</h2>
      <div className="ri-pick" style={{ gridTemplateColumns: '1fr' }}>{ORIGIN_IDS.map((id) => <button key={id} className="ri-btn" aria-pressed={origin === id} onClick={() => setOrigin(id)}><span>{ORIGINS[id].name} · {rs(ORIGINS[id].cash)}</span><span className="sub">{ORIGINS[id].story}</span></button>)}</div>
      <h2 className="ri-sec">Where will you work from?</h2>
      <div className="ri-pick">{BASES.map((id) => { const b = BASE_INFO[id]; return <button key={id} className="ri-btn" aria-pressed={base === id} onClick={() => setBase(id)}><span>{b.name}</span><span className="sub">{b.cost}</span><span className="sub">{b.note}</span></button>; })}</div>
      <button className="ri-main" disabled={!ok} style={{ marginTop: 8 }} onClick={() => { const setup = { name: name.trim(), company: company.trim(), sector, city, origin, base }; onStart(newGame({ ...setup, seed: (Math.random() * 2 ** 32) >>> 0 }), setup); }}>{ok ? 'Start week 1' : 'Add your name and a company name'}</button>
    </div></div></div>
  );
}
