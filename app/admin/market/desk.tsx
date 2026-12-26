'use client';
import { useEffect, useState } from 'react';
import { shockCard, type ShockKind } from '@/lib/engine/shock';
import { problems, type Effects, type Every, type StoryChoice } from '@/lib/engine/story-news';

type Row = { id: string; kind: ShockKind; title: string; body: string; sectors: string[]; pct: number; months: number; ends_at: string; active: boolean; every?: Every; stage?: string };
const KINDS: [ShockKind, string][] = [['story', 'Your own scenario'], ['cost_up', 'Costs go up'], ['cost_down', 'Costs come down'], ['demand_up', 'More people want it'], ['demand_down', 'Fewer people want it']];
const IDEAS: { kind: ShockKind; title: string; body: string; pct: number; months: number; sectors: string[] }[] = [
  { kind: 'cost_up', title: 'Steel is dearer', body: 'Your steel supplier sends a new price list this morning. It starts on Monday.', pct: 18, months: 5, sectors: ['ev', 'solar', 'deeptech'] },
  { kind: 'cost_up', title: 'Diesel jumps again', body: 'Fuel went up twice this month. Your transporters want the difference from you.', pct: 14, months: 4, sectors: ['logistics', 'qcom', 'agri', 'food'] },
  { kind: 'cost_up', title: 'Coffee beans hit a record price', body: 'A bad harvest in Brazil. Your bean supplier says the old price is gone.', pct: 22, months: 6, sectors: ['coffee'] },
  { kind: 'cost_down', title: 'Cloud prices fall', body: 'The big cloud companies cut prices to win customers from each other.', pct: 12, months: 6, sectors: ['saas', 'aiglobal', 'gaming'] },
  { kind: 'demand_up', title: 'A heatwave nobody planned for', body: 'It is 44 degrees, and nobody wants to leave the house.', pct: 20, months: 2, sectors: ['qcom', 'food'] },
  { kind: 'demand_down', title: 'Families cut back', body: 'Prices are up everywhere, and people are putting off what they can.', pct: 15, months: 4, sectors: [] },
];
const START: StoryChoice[] = [
  { l: 'Call an all-hands and tell them everything', t: 'Some people cry. Nobody leaves.', fx: { morale: 6, hype: -4 } },
  { l: 'Keep it between the founders for now', t: 'You carry it for three weeks. It shows.', fx: { morale: -5, usersPct: 3 } },
];
const FX: [keyof Effects, string, number, number, number, string][] = [
  ['cash', 'Cash, in months of their costs', -6, 6, 0.5, ' months'],
  ['usersPct', 'Customers', -20, 20, 1, '%'],
  ['morale', 'Morale', -25, 25, 1, ''],
  ['hype', 'Hype', -20, 20, 1, ''],
  ['costs', 'Running costs', -30, 40, 1, '%'],
];
const EVERY: [Every, string][] = [['once', 'Once'], ['week', 'Every week'], ['month', 'Every month']];
const STAGE: [string, string][] = [['all', 'Everyone'], ['garage', 'Garage companies'], ['campus', 'Campus companies']];
function EffectsForm({ fx, onChange }: { fx: Effects; onChange: (fx: Effects) => void }) {
  return (
    <>
      {FX.map(([k, name, min, max, step, unit]) => (
        <p key={k}><label>{name}: <b>{(fx[k] || 0) > 0 ? '+' : ''}{fx[k] || 0}{unit}</b><br /><input type="range" min={min} max={max} step={step} value={fx[k] || 0} onChange={(e) => onChange({ ...fx, [k]: +e.target.value })} style={{ width: '100%' }} /></label></p>
      ))}
      {!!fx.costs && <p><label>Running costs change for <b>{fx.months || 3}</b> game months<br /><input type="range" min={1} max={12} value={fx.months || 3} onChange={(e) => onChange({ ...fx, months: +e.target.value })} style={{ width: '100%' }} /></label></p>}
    </>
  );
}
function ChoiceForm({ c, n, onChange, onRemove }: { c: StoryChoice; n: number; onChange: (c: StoryChoice) => void; onRemove?: () => void }) {
  const wide = { width: '100%' };
  return (
    <div className="story">
      <b>Choice {n}</b>
      <p><label>What the button says<br /><input value={c.l} maxLength={70} onChange={(e) => onChange({ ...c, l: e.target.value })} style={wide} /></label></p>
      <p><label><input type="checkbox" checked={c.odds != null} onChange={(e) => onChange(e.target.checked ? { ...c, odds: 0.5, bad: { t: '', fx: {} } } : { l: c.l, t: c.t, fx: c.fx })} /> This is a gamble</label></p>
      {c.odds != null && <p><label>Chance it works: <b>{Math.round(c.odds * 100)}%</b><br /><input type="range" min={10} max={90} step={5} value={Math.round(c.odds * 100)} onChange={(e) => onChange({ ...c, odds: +e.target.value / 100 })} style={wide} /></label></p>}
      <p><label>{c.odds != null ? 'If it works, what happens' : 'What happens'}<br /><textarea value={c.t} maxLength={240} rows={2} onChange={(e) => onChange({ ...c, t: e.target.value })} style={wide} /></label></p>
      <EffectsForm fx={c.fx} onChange={(fx) => onChange({ ...c, fx })} />
      {c.bad && <><p><label>If it fails, what happens<br /><textarea value={c.bad.t} maxLength={240} rows={2} onChange={(e) => onChange({ ...c, bad: { ...c.bad!, t: e.target.value } })} style={wide} /></label></p><EffectsForm fx={c.bad.fx} onChange={(fx) => onChange({ ...c, bad: { ...c.bad!, fx } })} /></>}
      {onRemove && <button type="button" className="btn alt sm" onClick={onRemove}>Remove choice {n}</button>}
    </div>
  );
}
const inr = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)}Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`);
const RICH = { co: 'A strong company', users: 'customers', cash: 9e8, costs: 6e6, runway: 40, profitable: true, heads: 60, price: 1, rival: 'Dhadaak', rivalStr: 0.6, money: inr };
const POOR = { ...RICH, co: 'A company in trouble', cash: 4e6, costs: 2e6, runway: 2.5, profitable: false, heads: 9 };

/** `desk`: used on /desk, behind its own sign-in, instead of the older admin page. */
export default function MarketDesk({ sectors, desk = false }: { sectors: { id: string; name: string }[]; desk?: boolean }) {
  const [f, setF] = useState<(typeof IDEAS)[number] & { days: number; every: Every; stage: string }>({ ...IDEAS[0], days: 14, every: 'once', stage: 'all' });
  const [choices, setChoices] = useState<StoryChoice[]>(START);
  const story = f.kind === 'story', wrong = [...(f.title.trim().length < 4 ? ['Write a headline.'] : []), ...(f.body.trim().length < 10 ? ['Write what the player reads.'] : []), ...(story ? problems({ c: choices }) : [])];
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const set = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setSure(false); };
  const call = async (body?: object) => {
    setBusy(true); setMsg('');
    try {
      const r = await fetch(desk ? '/api/desk' : '/api/admin/shocks', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(desk ? { op: 'news', body } : body) } : undefined);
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
      <ul>{shockCard({ id: 'x', kind: f.kind, title: f.title, text: f.body, pct: f.pct, months: f.months, sectors: [], card: { c: choices } }, w).c.map((c: any) => <li key={c.l}>{c.l}{c.odds ? ` · ${Math.round(c.odds * 100)}% chance` : ''}</li>)}</ul>
    </div>
  );
  return (
    <>
      <h2 style={{ margin: '24px 0 8px' }}>Start from an idea</h2>
      <div className="row">{IDEAS.map((i) => <button key={i.title} type="button" className="btn alt sm" onClick={() => set({ ...i })}>{i.title}</button>)}</div>
      <h2 style={{ margin: '24px 0 8px' }}>What happened</h2>
      <div className="row">{KINDS.map(([k, n]) => <button key={k} type="button" className={`btn sm ${f.kind === k ? '' : 'alt'}`} aria-pressed={f.kind === k} onClick={() => set(k === 'story' && !story ? { kind: k, title: '', body: '', sectors: [] } : { kind: k })}>{n}</button>)}</div>
      <p><label>Headline<br /><input value={f.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>What the player reads<br /><textarea value={f.body} maxLength={400} rows={3} onChange={(e) => set({ body: e.target.value })} style={{ width: '100%' }} /></label></p>
      {story && <>
        <h2 style={{ margin: '24px 0 8px' }}>What they can choose</h2>
        {choices.map((c, i) => <ChoiceForm key={i} c={c} n={i + 1} onChange={(x) => { setChoices(choices.map((y, j) => (j === i ? x : y))); setSure(false); }} onRemove={choices.length > 2 ? () => setChoices(choices.filter((_, j) => j !== i)) : undefined} />)}
        {choices.length < 3 && <button type="button" className="btn alt sm" onClick={() => setChoices([...choices, { l: '', t: '', fx: {} }])}>Add a choice</button>}
        <h2 style={{ margin: '24px 0 8px' }}>Which companies</h2>
        <div className="row">{STAGE.map(([k, n]) => <button key={k} type="button" className={`btn sm ${f.stage === k ? '' : 'alt'}`} aria-pressed={f.stage === k} onClick={() => set({ stage: k })}>{n}</button>)}</div>
      </>}
      <h2 style={{ margin: '24px 0 8px' }}>How often</h2>
      <div className="row">{EVERY.map(([k, n]) => <button key={k} type="button" className={`btn sm ${f.every === k ? '' : 'alt'}`} aria-pressed={f.every === k} onClick={() => set({ every: k, days: k === 'once' ? 14 : k === 'week' ? 56 : 180 })}>{n}</button>)}</div>
      {!story && <><p><label>How much: <b>{f.pct}%</b><br /><input type="range" min={5} max={40} value={f.pct} onChange={(e) => set({ pct: +e.target.value })} style={{ width: '100%' }} /></label></p>
      <p><label>For how many game months: <b>{f.months}</b><br /><input type="range" min={2} max={12} value={f.months} onChange={(e) => set({ months: +e.target.value })} style={{ width: '100%' }} /></label></p></>}
      <p><label>Keep sending it for <b>{f.days}</b> real days<br /><input type="range" min={1} max={365} value={f.days} onChange={(e) => set({ days: +e.target.value })} style={{ width: '100%' }} /></label></p>
      <h2 style={{ margin: '24px 0 8px' }}>Who it hits</h2>
      <div className="row">
        <button type="button" className={`btn sm ${f.sectors.length ? 'alt' : ''}`} aria-pressed={!f.sectors.length} onClick={() => set({ sectors: [] })}>Everyone</button>
        {sectors.map((s) => { const on = f.sectors.includes(s.id); return <button key={s.id} type="button" className={`btn sm ${on ? '' : 'alt'}`} aria-pressed={on} onClick={() => set({ sectors: on ? f.sectors.filter((x) => x !== s.id) : [...f.sectors, s.id] })}>{s.name}</button>; })}
      </div>
      <h2 style={{ margin: '24px 0 8px' }}>What players will be offered</h2>
      <div className="row" style={{ alignItems: 'stretch' }}>{show(RICH)}{show(POOR)}</div>
      <p>{sure
        ? <><button type="button" className="btn" disabled={busy} onClick={() => { setSure(false); call({ op: 'send', ...f, card: story ? { c: choices } : null }); }}>Yes, send to {f.sectors.length ? f.sectors.map(name).join(', ') : 'every trade'}</button> <button type="button" className="btn alt" onClick={() => setSure(false)}>Not yet</button></>
        : <button type="button" className="btn" disabled={busy || wrong.length > 0} onClick={() => setSure(true)}>Send to players</button>}</p>
      {wrong.length > 0 && <ul>{wrong.map((w) => <li key={w}>{w}</li>)}</ul>}
      <p role="status">{msg}</p>
      <h2 style={{ margin: '24px 0 8px' }}>Sent before</h2>
      {rows.length ? rows.map((r) => { const live = r.active && Date.parse(r.ends_at) > Date.now(); return (
        <div className="story" key={r.id}><b>{r.title}</b><p className="muted">{KINDS.find((k) => k[0] === r.kind)?.[1]}{r.kind === 'story' ? '' : ` · ${r.pct}% · ${r.months} months`} · {EVERY.find((e) => e[0] === (r.every || 'once'))?.[1].toLowerCase()} · {r.sectors?.length ? r.sectors.map(name).join(', ') : 'every trade'} · {live ? `running until ${new Date(r.ends_at).toLocaleDateString('en-IN')}` : 'over'}</p>
          {live && <button type="button" className="btn alt sm" disabled={busy} onClick={() => call({ op: 'stop', id: r.id })}>Stop</button>}</div>); }) : <p className="muted">Nothing sent yet.</p>}
    </>
  );
}
