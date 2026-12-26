'use client';
import { useCallback, useEffect, useState } from 'react';
import MarketDesk from '@/app/admin/market/desk';
import { IDEAS, LIMIT, LOANS, POINT, TURF, landing, type MarketEvent, type MarketTurf, type Prep } from '@/lib/engine/the-market';

type Draft = Omit<MarketEvent, 'id'>;
type Idea = Draft & { headline: string; why: string };
type Reach = { all: number; up: number; down: number; other: number; risk: number; ahead: number; owing: number };
type Board = { met: number; through: number; under: number; grew: number; top: { company: string; city: string; side: string; pct: number }[] };
type Sent = Draft & { id: string; reach: Reach; starts_at: string; ends_at: string; cancelled_at: string | null; live: boolean; waiting: boolean; board: Board | null; testers?: string[] | null };
type Open = { step: 'open'; email: string; events: Sent[]; log: { id: number; at: string; who: string; what: string; event_id: string | null }[]; trades: { id: string; name: string }[]; testers: string[] };
type State = { step: 'closed' | 'signin' | 'refused' | 'setup' | 'code'; why?: string; factor?: string } | Open;

const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const many = (n: number, one: string, more: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : more}`;
async function call(body?: object) {
  const r = await fetch('/api/desk', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'That did not work. Try again.');
  return j;
}

export default function Desk() {
  const [s, setS] = useState<State | null>(null), [err, setErr] = useState('');
  const load = useCallback(() => call().then((j) => { setS(j); setErr(''); }, (e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const out = () => call({ op: 'signout' }).then(load, load);
  return (
    <main className="mk">
      <header className="mk-top"><b>The Market</b>{s && s.step !== 'signin' && s.step !== 'closed' && <button type="button" className="mk-link" onClick={out}>Sign out</button>}</header>
      {err && <p className="mk-err" role="alert">{err}</p>}
      {!s ? !err && <p role="status">Opening…</p> : s.step === 'open' ? <Table s={s} set={setS} /> : <Door s={s} load={load} />}
    </main>
  );
}

function Door({ s, load }: { s: Exclude<State, Open>; load: () => void }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [code, setCode] = useState(''), [app, setApp] = useState<{ factor: string; qr: string; secret: string } | null>(null);
  const go = async (body: object, then: (j: any) => void) => { setBusy(true); setMsg(''); try { then(await call(body)); } catch (e: any) { setMsg(e.message); } setBusy(false); };
  const factor = app?.factor || s.factor;
  if (s.step === 'closed') return <p>There is no desk here.</p>;
  if (s.step === 'refused') return <section className="mk-door"><h1>Not with this account</h1><p>{s.why}</p><p>Sign out above, then choose the desk’s own Google account.</p></section>;
  if (s.step === 'signin') return (
    <section className="mk-door"><h1>Sign in to the desk</h1><p>This is not your game account. Use the email you keep only for this.</p>
      <button type="button" className="mk-btn" disabled={busy} onClick={() => go({ op: 'signin' }, (j) => { window.location.href = j.url; })}>Continue with Google</button><p role="alert">{msg}</p></section>);
  return (
    <section className="mk-door">
      {s.step === 'setup' && !app ? <>
        <h1>Set up your second step</h1><p>You need an authenticator app on your phone, such as Google Authenticator or 1Password. The desk asks for its code every time, so a stolen password is not enough.</p>
        <button type="button" className="mk-btn" disabled={busy} onClick={() => go({ op: 'setup' }, setApp)}>Show the code to scan</button>
      </> : <>
        <h1>{app ? 'Scan this, then type the code' : 'Type the code from your app'}</h1>
        {app && <><img className="mk-qr" src={app.qr} alt="Code to scan with your authenticator app" width={200} height={200} /><p>Cannot scan it? Type this into the app instead: <code>{app.secret}</code></p></>}
        <form onSubmit={(e) => { e.preventDefault(); go({ op: 'code', factor, code }, load); }}>
          <label>Six digits<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></label>
          <button className="mk-btn" disabled={busy || code.length !== 6}>Open the desk</button>
        </form>
      </>}
      <p role="alert">{msg}</p>
    </section>
  );
}

const site = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'the story'; } };
const PREPS: [Prep, Prep] = ['half', 'ride'];
function Table({ s, set }: { s: Open; set: (s: State) => void }) {
  const [d, setD] = useState<Draft>(IDEAS[4]), [seen, setSeen] = useState<{ wrong: string[]; reach: Reach | null } | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [own, setOwn] = useState(false), [news, setNews] = useState<Idea[] | null>(null), [reading, setReading] = useState(false);
  const read = async () => { setReading(true); await go({ op: 'news-ideas' }, (j) => setNews(j.ideas)); setReading(false); };
  const use = ({ headline, why, ...x }: Idea) => { setD(x); setSeen(null); setMsg(''); };
  const change = (x: Partial<Draft>) => { setD({ ...d, ...x }); setSeen(null); setMsg(''); };
  const kind = (k: Draft['kind']) => { const L = LIMIT[k], c = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v)); change({ kind: k, pct: c(d.pct, L.pct), months: c(d.months, L.months), ...(k === 'twist' ? { turf: null } : {}) }); };
  const go = async (body: object, then: (j: any) => void) => { setBusy(true); setMsg(''); try { then(await call(body)); } catch (e: any) { setMsg(e.message); } setBusy(false); };
  const keep = (j: any) => set({ ...s, ...j, step: 'open' });
  const side = (id: string) => (d.up.includes(id) ? 'up' : d.down.includes(id) ? 'down' : '');
  const turn = (id: string) => { const now = side(id); change({ up: now === '' ? [...d.up, id] : d.up.filter((x) => x !== id), down: now === 'up' ? [...d.down, id] : d.down.filter((x) => x !== id) }); };
  const L = LIMIT[d.kind], [soft, full] = PREPS.map((prep) => landing({ side: 'down', pct: d.pct, months: d.months, prep })), win = landing({ side: 'up', pct: d.pct, months: d.months, prep: 'keep' });
  const now = s.events.find((e) => !e.testers && (e.live || e.waiting)), trial = s.events.find((e) => e.testers && e.live), r = seen?.reach;
  return (
    <>
      <p className="mk-muted">{s.email}</p>
      {now && <section className="mk-now"><h2>{now.waiting ? 'On its way out' : 'Running now'}: {now.title}</h2>
        <p>{now.waiting ? `Nobody has seen it yet. It starts reaching players at ${when(now.starts_at)}.` : `Reaching players until ${when(now.ends_at)}. Taking it back stops it for every company it has not landed on yet. Companies it already hit keep what happened.`}</p>
        <Result b={now.board} /><button type="button" className="mk-btn ghost" disabled={busy} onClick={() => go({ op: 'back', id: now.id }, keep)}>Take it back</button></section>}
      {trial && <section className="mk-now"><h2>Test running: {trial.title}</h2><p>Only your test accounts can see this. Open the game with one of them, on the campus, and refresh.</p><button type="button" className="mk-btn ghost" disabled={busy} onClick={() => go({ op: 'back', id: trial.id }, keep)}>Take it back</button></section>}

      <h1>What happens next?</h1>
      <section className="mk-news"><div><b>From this week’s news</b><p>Reads what is happening in India and drafts events from it. You check and change them. Nothing goes out until you send it.</p></div>
        <button type="button" className="mk-btn" disabled={busy} onClick={read}>{reading ? 'Reading the news, about half a minute…' : news ? 'Read it again' : 'Read the news'}</button>
        {news && !news.length && <p role="status">Nothing this week that would make a fair event.</p>}
        {news?.map((i) => <article key={i.title} className={d.title === i.title ? 'on' : ''}><p><b>{i.headline}</b> {i.source && <a href={i.source} target="_blank" rel="noopener noreferrer">{site(i.source)}</a>}</p><p>{i.why}</p><button type="button" className="mk-btn ghost" onClick={() => use(i)}>Use “{i.title}”</button></article>)}
      </section>
      <h2>Or start from one of these</h2>
      <div className="mk-ideas">{IDEAS.map((i) => <button key={i.title} type="button" aria-pressed={d.title === i.title} onClick={() => { setD(i); setSeen(null); setMsg(''); }}><small>{i.kind === 'boss' ? 'Boss event' : 'Small twist'}</small>{i.title}</button>)}</div>
      <div className="mk-form">
        <div className="mk-two">{(['twist', 'boss'] as const).map((k) => <button key={k} type="button" className="mk-pill" aria-pressed={d.kind === k} onClick={() => kind(k)}>{k === 'boss' ? 'Boss event, about once a month' : 'Small twist, about once a week'}</button>)}</div>
        <label>Headline<input value={d.title} maxLength={70} onChange={(e) => change({ title: e.target.value })} /></label>
        <label>What players read when they are warned<textarea value={d.body} maxLength={300} rows={3} onChange={(e) => change({ body: e.target.value })} /></label>
        <div className="mk-three">
          <label>How hard: {d.pct}%<input type="range" min={L.pct[0]} max={L.pct[1]} value={d.pct} onChange={(e) => change({ pct: +e.target.value })} /></label>
          <label>How long: {d.months} game months<input type="range" min={L.months[0]} max={L.months[1]} value={d.months} onChange={(e) => change({ months: +e.target.value })} /></label>
          <label>Warning: {d.warn === 1 ? '1 month' : '2 months'} ahead<input type="range" min={1} max={2} value={d.warn} onChange={(e) => change({ warn: +e.target.value })} /></label>
        </div>
        <fieldset><legend>How strong a company it goes for</legend><div className="mk-two">{([['all', 'Everybody in the losing trades'], ['top', 'Only the ones far ahead']] as const).map(([k, n]) => <button key={k} type="button" className="mk-pill" aria-pressed={(d.aim || 'all') === k} onClick={() => change({ aim: k })}>{n}</button>)}</div>{d.aim === 'top' && <p className="mk-muted">Far ahead means it made money last month and has 18 months of costs in the bank. The same rule for everybody.</p>}</fieldset>
        <label>Interest rates: {d.loans ? `${d.loans > 0 ? 'up' : 'down'} ${Math.abs(d.loans)} point${Math.abs(d.loans) === 1 ? '' : 's'}, so loan payments ${d.loans > 0 ? 'rise' : 'fall'} ${Math.round(Math.abs(d.loans) * POINT * 100)}%` : 'no change'}<input type="range" min={-LOANS} max={LOANS} value={d.loans || 0} onChange={(e) => change({ loans: +e.target.value })} /></label>
        <fieldset><legend>Who wins and who loses. Tap a trade to change it.</legend><div className="mk-trades">{s.trades.map((t) => { const x = side(t.id); return <button key={t.id} type="button" className={x} onClick={() => turn(t.id)}>{t.name}<small>{x === 'up' ? 'wins' : x === 'down' ? 'loses' : 'not touched'}</small></button>; })}</div></fieldset>
        {d.kind === 'boss' && <label>What it does to the fight for the city<select value={d.turf || ''} onChange={(e) => change({ turf: (e.target.value || null) as MarketTurf | null })}><option value="">Nothing</option>{(Object.keys(TURF) as MarketTurf[]).map((k) => <option key={k} value={k}>{TURF[k][0].toUpperCase() + TURF[k].slice(1)}</option>)}</select></label>}
        <ul className="mk-what">
          <li><b>Loses, and prepared:</b> costs up {soft.costs}%, {Math.abs(soft.users)}% fewer customers</li>
          <li><b>Loses, and did nothing:</b> costs up {full.costs}%, {Math.abs(full.users)}% fewer customers</li>
          <li><b>Wins:</b> costs down {Math.abs(win.costs)}%, {win.users}% more customers</li>
        </ul>
        {!seen ? <button type="button" className="mk-btn" disabled={busy} onClick={() => go({ op: 'preview', draft: d }, setSeen)}>See who this hits</button> : <div className="mk-check" role="status">
          {r && <p className="mk-big">This reaches {many(r.all, 'company', 'companies')}. {many(r.down, 'loses', 'lose')} from it, and about <b>{r.risk.toLocaleString('en-IN')}</b> of those could run out of money if they do nothing. {many(r.up, 'wins', 'win')}.{d.loans ? ` ${many(r.owing, 'has', 'have')} a loan and will feel the rates.` : ''}</p>}
          {seen.wrong.map((w) => <p key={w} className="mk-err">{w}</p>)}
          {!seen.wrong.length && <><button type="button" className="mk-btn" disabled={busy} onClick={() => go({ op: 'send', draft: d }, (j) => { keep(j); setSeen(null); setMsg('Sent. You have ten minutes before anyone sees it.'); })}>Send it to everybody</button><button type="button" className="mk-link" onClick={() => setSeen(null)}>Change something</button></>}
        </div>}
        <div className="mk-check"><b>Try it on yourself first</b>{s.testers.length ? <><p>Reaches only {s.testers.join(', ')}, straight away. Nobody else sees it, and it replaces the last test.</p><button type="button" className="mk-btn ghost" disabled={busy} onClick={() => go({ op: 'test', draft: d }, (j) => { keep(j); setMsg('Sent to your test accounts. Open the game with one of them and refresh.'); })}>Send it to my test accounts</button></> : <p>Put the emails you play with in MARKET_TESTERS in Vercel, sign in to the game with them once, and you can try any event here before anybody else sees it.</p>}</div>
        <p role="status">{msg}</p>
      </div>

      <h2>Sent before</h2>
      {s.events.filter((e) => e !== now && e !== trial).length ? s.events.filter((e) => e !== now && e !== trial).map((e) => <article key={e.id} className="mk-row"><b>{e.title}</b><small>{e.testers && 'Test · '}{e.source && <><a href={e.source} target="_blank" rel="noopener noreferrer">From the news</a> · </>}{e.kind === 'boss' ? 'Boss event' : 'Small twist'} · {when(e.starts_at)}{e.cancelled_at ? ' · taken back' : ''}</small><Result b={e.board} /></article>) : <p className="mk-muted">Nothing yet.</p>}

      <h2>Your own scenario</h2>
      <p className="mk-muted">A story with choices you write yourself, for one trade or everybody.</p>
      {own ? <MarketDesk desk sectors={s.trades} /> : <button type="button" className="mk-btn ghost" onClick={() => setOwn(true)}>Write one</button>}

      <h2>Log</h2>
      <p className="mk-muted">Everything done here. Nobody can change it or clear it, you included.</p>
      <ol className="mk-log">{s.log.map((l) => <li key={l.id}><time>{when(l.at)}</time> {l.what}{l.event_id ? `: ${s.events.find((e) => e.id === l.event_id)?.title || 'an older event'}` : ''} <small>{l.who}</small></li>)}</ol>
    </>
  );
}
function Result({ b }: { b: Board | null }) {
  if (!b || !b.met) return null;
  return (
    <div className="mk-res"><p>It landed on {many(b.met, 'company', 'companies')}. {many(b.through, 'came', 'came')} through it, {b.grew.toLocaleString('en-IN')} of them bigger than before. {many(b.under, 'went', 'went')} under.</p>
      {b.top.length > 0 && <ol>{b.top.slice(0, 5).map((t, i) => <li key={i}><span>{t.company}, {t.city}</span><b>{t.pct > 0 ? '+' : ''}{t.pct}%</b></li>)}</ol>}</div>
  );
}
