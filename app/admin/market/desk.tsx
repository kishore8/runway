'use client';
import { useEffect, useState } from 'react';
import { shockCard, type ShockKind } from '@/lib/engine/shock';

type Row = { id: string; kind: ShockKind; title: string; body: string; sectors: string[]; pct: number; months: number; ends_at: string; active: boolean };
const KINDS: [ShockKind, string][] = [['cost_up', 'Costs go up'], ['cost_down', 'Costs come down'], ['demand_up', 'More people want it'], ['demand_down', 'Fewer people want it']];
const IDEAS: { kind: ShockKind; title: string; body: string; pct: number; months: number; sectors: string[] }[] = [
  { kind: 'cost_up', title: 'Steel is dearer', body: 'Your steel supplier sends a new price list this morning. It starts on Monday.', pct: 18, months: 5, sectors: ['ev', 'solar', 'deeptech'] },
  { kind: 'cost_up', title: 'Diesel jumps again', body: 'Fuel went up twice this month. Your transporters want the difference from you.', pct: 14, months: 4, sectors: ['logistics', 'qcom', 'agri', 'food'] },
  { kind: 'cost_up', title: 'Coffee beans hit a record price', body: 'A bad harvest in Brazil. Your bean supplier says the old price is gone.', pct: 22, months: 6, sectors: ['coffee'] },
  { kind: 'cost_down', title: 'Cloud prices fall', body: 'The big cloud companies cut prices to win customers from each other.', pct: 12, months: 6, sectors: ['saas', 'aiglobal', 'gaming'] },
  { kind: 'demand_up', title: 'A heatwave nobody planned for', body: 'It is 44 degrees, and nobody wants to leave the house.', pct: 20, months: 2, sectors: ['qcom', 'food'] },
  { kind: 'demand_down', title: 'Families cut back', body: 'Prices are up everywhere, and people are putting off what they can.', pct: 15, months: 4, sectors: [] },
];
const inr = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)}Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`);
const RICH = { co: 'A strong company', users: 'customers', cash: 9e8, costs: 6e6, runway: 40, profitable: true, heads: 60, price: 1, rival: 'Tezz', rivalStr: 0.6, money: inr };
const POOR = { ...RICH, co: 'A company in trouble', cash: 4e6, costs: 2e6, runway: 2.5, profitable: false, heads: 9 };

export default function MarketDesk({ sectors }: { sectors: { id: string; name: string }[] }) {
  const [f, setF] = useState({ ...IDEAS[0], days: 14 });
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const set = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setSure(false); };
  const call = async (body?: object) => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/admin/shocks', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
      const j = await r.json();
      if (!r.ok) setMsg(j.error || 'That did not work. Try again.');
      else { setRows(j.shocks || []); if (body) setMsg('op' in body && (body as any).op === 'send' ? 'Sent. Players meet it the next time they open the game.' : 'Stopped. Companies that already decided keep their result.'); }
    } catch { setMsg('No connection. Try again.'); }
    setBusy(false);
  };
  useEffect(() => { call(); }, []);
  const name = (id: string) => sectors.find((s) => s.id === id)?.name || id;
  const show = (w: typeof RICH) => (
    <div className="story" style={{ flex: '1 1 300px' }}>
      <b>{w.co}</b>
      <ul>{shockCard({ id: 'x', kind: f.kind, title: f.title, text: f.body, pct: f.pct, months: f.months, sectors: [] }, w).c.map((c: any) => <li key={c.l}>{c.l}{c.odds ? ` · ${Math.round(c.odds * 100)}% chance` : ''}</li>)}</ul>
    </div>
  );
  return (
    <>
      <h2>Start from an idea</h2>
      <div className="row">{IDEAS.map((i) => <button key={i.title} type="button" className="btn alt sm" onClick={() => set(i)}>{i.title}</button>)}</div>
      <h2>What happened</h2>
      <div className="row">{KINDS.map(([k, n]) => <button key={k} type="button" className={`btn sm ${f.kind === k ? '' : 'alt'}`} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}>{n}</button>)}</div>
      <p><label>Headline<br /><input value={f.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>What the player reads<br /><textarea value={f.body} maxLength={400} rows={3} onChange={(e) => set({ body: e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>How much: <b>{f.pct}%</b><br /><input type="range" min={5} max={40} value={f.pct} onChange={(e) => set({ pct: +e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>For how many game months: <b>{f.months}</b><br /><input type="range" min={2} max={12} value={f.months} onChange={(e) => set({ months: +e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>Keep sending it for <b>{f.days}</b> real days<br /><input type="range" min={1} max={60} value={f.days} onChange={(e) => set({ days: +e.target.value })} style={{ width: '100%' }} /></label></p>
      <h2>Who it hits</h2>
      <div className="row">
        <button type="button" className={`btn sm ${f.sectors.length ? 'alt' : ''}`} aria-pressed={!f.sectors.length} onClick={() => set({ sectors: [] })}>Everyone</button>
        {sectors.map((s) => { const on = f.sectors.includes(s.id); return <button key={s.id} type="button" className={`btn sm ${on ? '' : 'alt'}`} aria-pressed={on} onClick={() => set({ sectors: on ? f.sectors.filter((x) => x !== s.id) : [...f.sectors, s.id] })}>{s.name}</button>; })}
      </div>
      <h2>What players will be offered</h2>
      <div className="row" style={{ alignItems: 'stretch' }}>{show(RICH)}{show(POOR)}</div>
      <p>{sure
        ? <><button type="button" className="btn" disabled={busy} onClick={() => { setSure(false); call({ op: 'send', ...f }); }}>Yes, send to {f.sectors.length ? f.sectors.map(name).join(', ') : 'every trade'}</button> <button type="button" className="btn alt" onClick={() => setSure(false)}>Not yet</button></>
        : <button type="button" className="btn" disabled={busy} onClick={() => setSure(true)}>Send to players</button>}</p>
      <p role="status">{msg}</p>
      <h2>Sent before</h2>
      {rows.length ? rows.map((r) => { const live = r.active && Date.parse(r.ends_at) > Date.now(); return (
        <div className="story" key={r.id}><b>{r.title}</b><p className="muted">{KINDS.find((k) => k[0] === r.kind)?.[1]} · {r.pct}% · {r.months} months · {r.sectors?.length ? r.sectors.map(name).join(', ') : 'every trade'} · {live ? `running until ${new Date(r.ends_at).toLocaleDateString('en-IN')}` : 'over'}</p>
          {live && <button type="button" className="btn alt sm" disabled={busy} onClick={() => call({ op: 'stop', id: r.id })}>Stop</button>}</div>); }) : <p className="muted">Nothing sent yet.</p>}
    </>
  );
}
