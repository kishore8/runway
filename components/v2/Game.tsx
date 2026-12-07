'use client';
// The play screen for the rebuilt game. One state object from the server, five tabs, one primary action.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { View } from '@/lib/engine2/game/view';
import type { GameClient, Act, StartOpts, Slot, TeamInfo } from './client';
import { Start } from './Start';
import { Today } from './Today';
import { Company } from './Company';
import { Team } from './Team';
import { Money } from './Money';
import { You } from './You';
import { Over } from './Over';
import { Activity } from './Activity';
import { Header } from './Header';
import { coachStep } from './Today';
import { Scene } from './Scene';
import { Icon } from './icons';
import { money } from './format';
import { call } from './client';
import { play as sfx } from './sfx';

export type Tab = 'today' | 'company' | 'team' | 'money' | 'you';
const TABS: { k: Tab; n: string }[] = [
  { k: 'today', n: 'Today' }, { k: 'company', n: 'Company' }, { k: 'team', n: 'Team' }, { k: 'money', n: 'Money' }, { k: 'you', n: 'You' },
];
export type Ctl = { v: View; act: (a: Act) => Promise<boolean>; busy: boolean; go: (t: Tab) => void; now: number; at: number; slot: Slot; setSlot: (s: Slot) => void; team: TeamInfo; refresh: () => void };

export function Game({ clientFor }: { clientFor: (slot: Slot) => GameClient }) {
  const [slot, setSlot] = useState<Slot>(() => (typeof window !== 'undefined' && (new URLSearchParams(window.location.search).get('slot') as Slot)) || 'main');
  const client = useMemo(() => clientFor(slot), [clientFor, slot]);
  const [team, setTeam] = useState<TeamInfo>(undefined);
  const [v, setV] = useState<View | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [tab, setTabRaw] = useState<Tab>('today');
  const [dir, setDir] = useState<'l' | 'r'>('r');
  const setTab = (t: Tab) => { setDir(TABS.findIndex((x) => x.k === t) >= TABS.findIndex((x) => x.k === tab) ? 'r' : 'l'); setTabRaw(t); };
  const [now, setNow] = useState(() => Date.now());
  const [at, setAt] = useState(() => Date.now()); // when the server computed this view
  const take = (nv: View | null) => { setV(nv); setAt(Date.now()); };

  useEffect(() => {
    setLoaded(false);
    client.load().then((r) => {
      if (r.error === 'signin') { window.location.href = '/login?next=/play'; return; }
      take(r.view); setTeam(r.team); setLoaded(true); if (r.error) setErr(r.error);
    });
  }, [client]);
  // a slow clock for countdowns
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  // invite links (/join/CODE for leagues, /team/CODE for team companies) leave a code on this device
  useEffect(() => {
    let lc: string | null = null, tc: string | null = null;
    try { lc = localStorage.getItem('runway_join'); tc = localStorage.getItem('runway_team'); localStorage.removeItem('runway_join'); localStorage.removeItem('runway_team'); } catch { /* private mode */ }
    if (lc) call('/api/leagues', { op: 'join', code: lc }).then((r) => (r.error ? setErr(r.error) : setInfo(`You joined ${r.joined || 'the league'}. See it under You.`)));
    if (tc) call('/api/v2/team', { op: 'join', code: tc }).then((r) => { if (r.error) setErr(r.error); else setSlot('team'); });
  }, []);
  // coming back to the tab: fetch the latest (months may have arrived while you were away)
  useEffect(() => {
    const on = () => { if (document.visibilityState === 'visible') client.load().then((r) => r.view && take(r.view)); };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [client]);
  // when the next month becomes ready, fetch a fresh view so the button turns on by itself
  useEffect(() => {
    if (!v || v.months.ok || v.state.phase === 'over') return;
    const t = setTimeout(() => client.load().then((r) => r.view && take(r.view)), Math.max(1000, v.months.inMs - (Date.now() - at) + 500));
    return () => clearTimeout(t);
  }, [v, at, client]);

  const [fx, setFx] = useState<{ text: string; good: boolean; id: number } | null>(null);
  const act = useCallback(async (a: Act) => {
    setBusy(true); setErr('');
    const r = await client.act(a);
    setBusy(false); setNow(Date.now());
    if (r.view) take(r.view);
    if (r.team) setTeam(r.team);
    const c = celebrate(r.events || []);
    cue(a, r.events || [], r.view as View | null, !!r.error);
    if (c) { setFx({ ...c, id: Date.now() }); setTimeout(() => setFx(null), 2800); }
    if (r.error) { setErr(friendly(r.error)); return false; }
    return true;
  }, [client]);

  const start = useCallback(async (o: StartOpts) => {
    setBusy(true); setErr('');
    const r = await client.start(o);
    setBusy(false);
    if (r.view) { take(r.view); setTab('today'); }
    if (r.team) setTeam(r.team);
    if (r.error) setErr(friendly(r.error));
  }, [client]);

  if (!loaded) return <div className="rw2 boot2" role="status"><Scene /><span>Opening the books…</span></div>;
  const refresh = () => client.load().then((r) => { if (r.view) take(r.view); setTeam(r.team); });
  if (!v) return <div className="rw2"><Scene /><Start onStart={start} busy={busy} err={err} slot={slot} onSlot={(x) => { setSlot(x); setTab('today'); }} /></div>;
  const s = v.state;
  const coachGo = (() => { try { return coachStep({ v, act, busy, go: setTab, now, at, slot, setSlot, team, refresh } as Ctl)?.go; } catch { return undefined; } })();
  const ctl: Ctl = { v, act, busy, go: setTab, now, at, slot, setSlot: (x) => { setSlot(x); setTab('today'); }, team, refresh };
  if (s.phase === 'over') return <div className="rw2"><Scene /><Burst fx={fx} /><Over ctl={ctl} onAgain={() => { setV(null); setTeam(undefined); }} /></div>;

  return (
    <div className="rw2">
      <Scene />
      <Header ctl={ctl} />
      <Burst fx={fx} />
      {err && <p className="err" role="alert">{err}</p>}
      {info && <p className="info" role="status" onClick={() => setInfo('')}>{info}</p>}
      <main className={'page in-' + dir} key={tab + slot}>
        {tab === 'today' && <Today ctl={ctl} />}
        {tab === 'company' && <Company ctl={ctl} />}
        {tab === 'team' && <Team ctl={ctl} />}
        {tab === 'money' && <Money ctl={ctl} />}
        {tab === 'you' && <You ctl={ctl} />}
      </main>
      {v.activities.cur && <Activity ctl={ctl} />}
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.k} className={(tab === t.k ? 'on' : '') + (coachGo === t.k && tab !== t.k ? ' pulse' : '')} aria-current={tab === t.k ? 'page' : undefined} onClick={() => setTab(t.k)}>
            <Icon n={t.k} size={22} /><span>{t.n}</span>{t.k === 'today' && s.pending && <i className="dot" aria-label="decision waiting" />}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Engine messages are written for players already; a few need context. */
function friendly(e: string) {
  if (e === 'decide first') return 'Make the decision on Today first.';
  if (e === 'next month is not ready yet') return 'The next month is not ready yet. Try something from "While you wait".';
  return e.charAt(0).toUpperCase() + e.slice(1) + (/[.?]$/.test(e) ? '' : '.');
}

/** The sound and touch for what just happened. */
function cue(a: Act, ev: { t: string; [k: string]: unknown }[], v: View | null, err: boolean) {
  if (err) return sfx('tap');
  if (ev.some((e) => e.t === 'game.over')) return sfx(ev.some((e) => e.t === 'game.over' && (e.kind === 'ipo' || (e.kind === 'acq' && Number(e.payout) > 0))) ? 'win' : 'bad');
  if (ev.some((e) => e.t === 'funding.closed' || e.t === 'product.launched')) return sfx('win');
  if (ev.some((e) => e.t === 'funding.offer' || e.t === 'funding.acq')) return sfx('good');
  if (a.type === 'decide' && v?.state.last) return sfx(v.state.last.ok ? 'good' : 'bad');
  if (a.type === 'month') return sfx('month');
  if (a.type === 'hire' || a.type === 'accept') return sfx('coin');
  sfx('tap');
}

/** Big moments get a moment: launches, money raised, exits. */
function celebrate(ev: { t: string; [k: string]: unknown }[]): { text: string; good: boolean } | null {
  for (const e of ev) {
    if (e.t === 'product.launched') return { text: 'You launched', good: true };
    if (e.t === 'funding.closed') return { text: `Raised ${money(Number(e.amount))}`, good: true };
    if (e.t === 'funding.offer') return { text: 'A term sheet arrived', good: true };
    if (e.t === 'funding.acq') return { text: 'Someone wants to buy you', good: true };
    if (e.t === 'game.over' && (e.kind === 'ipo' || (e.kind === 'acq' && Number(e.payout) > 0))) return { text: e.kind === 'ipo' ? 'You are listed' : 'You sold the company', good: true };
    if (e.t === 'team.quit') return { text: 'Someone quit', good: false };
  }
  return null;
}

const COLORS = ['#ffb52e', '#19c2a6', '#ff5f5f', '#8fd3ff', '#b28bff', '#7ef0b5'];
function Burst({ fx }: { fx: { text: string; good: boolean; id: number } | null }) {
  if (!fx) return null;
  return (
    <>
      <div key={'t' + fx.id} className={'toast' + (fx.good ? '' : ' bad')} role="status">{fx.text}</div>
      {fx.good && (
        <div key={'c' + fx.id} className="confetti" aria-hidden="true">
          {Array.from({ length: 36 }).map((_, i) => <i key={i} style={{ left: `${(i * 29) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 9) * 0.06}s`, transform: `rotate(${i * 37}deg)` }} />)}
        </div>
      )}
    </>
  );
}
