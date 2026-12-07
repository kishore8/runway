'use client';
// Leagues, season runs, team companies and advisors: the parts of Runway you play with other people.
import { useEffect, useState } from 'react';
import type { Ctl } from './Game';
import type { Slot } from './client';
import { call } from './client';
import { Icon, Avatar } from './icons';

const pct = (x: number | null) => (x == null ? '–' : `${x >= 0 ? '+' : ''}${Math.round(x * 1000) / 10}%`);
const days = (ms: number) => `${Math.max(1, Math.ceil(ms / 864e5))} day${ms > 864e5 ? 's' : ''}`;

/** Your leagues: friends racing their companies week by week. */
export function Leagues() {
  const [d, setD] = useState<any>(null);
  const [name, setName] = useState(''), [code, setCode] = useState(''), [msg, setMsg] = useState('');
  const load = () => call('/api/leagues').then(setD);
  useEffect(() => { load(); }, []);
  const post = async (body: any) => { setMsg(''); const r = await call('/api/leagues', body); if (r.error) setMsg(r.error); else { setName(''); setCode(''); load(); if (r.code) setMsg(`League created. Share the code ${r.code}.`); } };
  return (
    <section>
      <h2><Icon n="team" size={22} />Leagues</h2>
      <p className="body">Race friends: the table ranks how much each company grew this week.</p>
      {d?.leagues?.map((l: any) => (
        <div key={l.id} className="league">
          <div className="lh"><b>{l.name}</b><span className="codechip">{l.code}</span></div>
          <ol className="board">
            {l.week.slice(0, 10).map((r: any, i: number) => <li key={i} className={r.me ? 'me' : ''}><span>{i + 1}</span><b>{r.me ? 'You' : r.name}</b><em>{r.company || 'No company yet'}</em><strong>{pct(r.week)}</strong></li>)}
          </ol>
          <p className="fine">Week ends in {days(d.endsIn)}. {l.lastWinner ? `Last week: ${l.lastWinner.name} (${pct(l.lastWinner.growth)}).` : ''}</p>
          <button className="link" onClick={() => post({ op: 'leave', id: l.id })}>Leave this league</button>
        </div>
      ))}
      <form className="inline" onSubmit={(e) => { e.preventDefault(); if (code.trim()) post({ op: 'join', code }); }}>
        <label>Join with a code<input value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABC123" /></label>
        <button disabled={!code.trim()}>Join</button>
      </form>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); if (name.trim().length >= 3) post({ op: 'create', name }); }}>
        <label>Start a league<input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="College friends" /></label>
        <button disabled={name.trim().length < 3}>Create</button>
      </form>
      {msg && <p className="lastplay" role="status">{msg}</p>}
    </section>
  );
}

/** Your other companies: a season run with a shared economy, and a company run with friends. */
export function Modes({ slot, onSlot }: { slot: Slot; onSlot: (s: Slot) => void }) {
  const [season, setSeason] = useState<any>(null), [code, setCode] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { call('/api/v2/season').then(setSeason); }, []);
  const join = async () => { setMsg(''); const r = await call('/api/v2/team', { op: 'join', code }); if (r.error) setMsg(r.error); else onSlot('team'); };
  return (
    <section>
      <h2><Icon n="rocket" size={22} />Your companies</h2>
      <div className="modes">
        <button className={slot === 'main' ? 'on' : ''} onClick={() => onSlot('main')}><b>Your company</b><span>Your own story, at your own pace.</span></button>
        <button className={slot === 'season' ? 'on' : ''} onClick={() => onSlot('season')}><b>Season run</b><span>Everyone starts together and shares one economy. {season?.players ? `${season.players} founders this season.` : ''}</span></button>
        <button className={slot === 'team' ? 'on' : ''} onClick={() => onSlot('team')}><b>Team company</b><span>Run one company with up to four friends. Story decisions are votes.</span></button>
        <a className="mode-link" href="/town"><b>Town mode (new, in testing)</b><span>Build your company as a town: hire, upgrade, collect payments, raise money.</span></a>
      </div>
      {season?.top?.length > 0 && (
        <>
          <p className="fine">Season table, ends in {days(season.endsIn)}.</p>
          <ol className="board">{season.top.slice(0, 5).map((r: any, i: number) => <li key={i} className={r.me ? 'me' : ''}><span>{i + 1}</span><b>{r.me ? 'You' : r.name}</b><em>{r.company}</em><strong>{pct(r.growth)}</strong></li>)}</ol>
        </>
      )}
      <form className="inline" onSubmit={(e) => { e.preventDefault(); if (code.trim()) join(); }}>
        <label>Join a friend's team company<input value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Team code" /></label>
        <button disabled={!code.trim()}>Join</button>
      </form>
      {msg && <p className="err" role="alert">{msg}</p>}
    </section>
  );
}

/** The team bar on a team company: who is in, the invite code, and votes on the open decision. */
export function TeamBar({ ctl }: { ctl: Ctl }) {
  const t = ctl.team;
  if (!t) return null;
  const votes = (ctl.v.state.pending?.votes || {}) as Record<string, number>;
  const leave = async () => { if (window.confirm('Leave this team company?')) { await call('/api/v2/team', { op: 'leave' }); window.location.reload(); } };
  return (
    <section className="teambar">
      <h2><Icon n="team" size={22} />Team company</h2>
      <ul className="crew">{t.crew.map((m) => <li key={m.id}><Avatar name={m.name} color={m.role === 'owner' ? '#e0832b' : '#4c7cf0'} size={36} /><span>{m.id === t.me ? 'You' : m.name}{m.role === 'owner' ? ', owner' : ''}{votes[m.id] != null ? `: voted for option ${votes[m.id] + 1}` : ''}</span></li>)}</ul>
      {t.code && <p className="body">Invite friends with the code <span className="codechip">{t.code}</span></p>}
      {t.crew.length > 1 && <p className="fine">Story decisions need a majority. Selling or closing is the owner's call.</p>}
      <button className="link" onClick={leave}>Leave the team</button>
    </section>
  );
}

const WHO: { k: string; n: string; c: string; id: string }[] = [
  { k: 'cofounder', n: 'Ira Menon', c: '#4c7cf0', id: 'ira' }, { k: 'investor', n: 'Zoya Sheikh', c: '#e0832b', id: 'zoya' }, { k: 'cfo', n: 'Kulkarni Uncle', c: '#3aa37a', id: 'kulkarni' }, { k: 'mentor', n: 'Neel Shah', c: '#1f9e95', id: 'neel' },
];
/** Ask an advisor about your company. */
export function Advisor({ slot }: { slot: Slot }) {
  const [who, setWho] = useState('mentor'), [q, setQ] = useState(''), [a, setA] = useState<{ text: string; name: string } | null>(null), [busy, setBusy] = useState(false), [left, setLeft] = useState<number | null>(null), [err, setErr] = useState('');
  useEffect(() => { call('/api/v2/ask').then((r) => r && typeof r.left === 'number' && setLeft(r.left)); }, []);
  const ask = async () => {
    setBusy(true); setErr('');
    const r = await call('/api/v2/ask', { who, q }, slot);
    setBusy(false);
    if (r.error) { setErr(r.code === 'no_asks' ? 'No questions left today. Come back tomorrow.' : r.error); return; }
    setA({ text: r.text, name: r.who?.name || '' }); setQ(''); if (typeof r.left === 'number') setLeft(r.left);
  };
  const w = WHO.find((x) => x.k === who)!;
  return (
    <section className="advisor">
      <h2><Icon n="call" size={22} />Ask an advisor</h2>
      <div className="whos" role="radiogroup" aria-label="Who to ask">
        {WHO.map((x) => <button key={x.k} role="radio" aria-checked={who === x.k} className={who === x.k ? 'on' : ''} onClick={() => setWho(x.k)}><Avatar id={x.id} name={x.n} color={x.c} size={40} /><span>{x.n.split(' ')[0]}</span></button>)}
      </div>
      {a && <ol className="talk"><li><Avatar id={w.id} name={a.name || w.n} color={w.c} size={48} /><div className="bubble"><b>{a.name || w.n}</b><q>{a.text}</q></div></li></ol>}
      <form className="inline" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 3) ask(); }}>
        <label>Your question<input value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} placeholder="Should I raise now or wait?" /></label>
        <button className="primary" disabled={busy || q.trim().length < 3}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      {left != null && <p className="fine">{left} question{left === 1 ? '' : 's'} left today. Advice only; nothing in the game changes.</p>}
    </section>
  );
}
