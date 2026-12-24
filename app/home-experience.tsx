'use client';

import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { groups, markets } from '@/lib/founding';
import { loginCookie, startOf } from '@/lib/after-login';
import { originFor } from '@/lib/engine/origins';
import { dealt } from '@/lib/start-paper';
import { Board, FoundingPaper, Odds } from './founding-paper';
import Link from 'next/link';
import './home-experience.css';

/*
 * The start screen: the whole way into the game on one screen.
 *
 *   a new visitor        the set-up, then "Continue with Google" (first) or "Play as a guest"
 *   signed in, no company  the set-up, then "Open for business"
 *   signed in, a company   "Continue <company>", with "Start a new company" under it
 *
 * The set-up is one piece of paper pinned beside the garage (founding-paper.tsx): pick how it started, and the paper becomes
 * that story's document; write the company on it. Starting pulls the view in through the garage door while /play opens.
 *
 * The painted sign over the garage repeats the company's name as it is typed, and shows a returning player's company.
 * /play never asks these questions again: it starts the company from what is left here (HOME_KEY), and if that fails
 * it sends the player back with their answers and the reason (DRAFT_KEY).
 */

const STORIES = [
  { id: 'laidoff', name: 'Laid off', start: 'Severance in the bank and a point to prove.' },
  { id: 'quit', name: 'Quit a good job', start: 'More savings, and a promotion you walked away from.' },
  { id: 'sidehustle', name: 'Side hustle', start: 'You keep the job and its salary, and build at night.' },
  { id: 'student', name: 'Student founder', start: 'Little money, and a side project with real users.' },
  { id: 'heir', name: 'Family business', start: 'Family backing, and an idea of your own.' },
  { id: 'returnee', name: 'Coming home', start: 'Savings from abroad, and a market to relearn.' },
] as const;
/* offered only to a founder who has finished a run; the game gives a second-timer this story when the start is left to it */
const SECOND = { id: 'serial', name: 'Second-time founder', start: 'You know the mistakes now, and some investors remember you.' } as const;

/* the mark on each story's sheet: a box, a letter, the moon, a cap, a shop, a paper plane, another go */
const MARK: Record<string, string> = {
  laidoff: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  quit: 'M3 6h18v13H3zM3 7l9 7 9-7',
  sidehustle: 'M19.5 14.5A8 8 0 1 1 10 4.6a6.6 6.6 0 0 0 9.5 9.9z',
  student: 'M2 9.5 12 5l10 4.5L12 14zM6.5 11.8V16c3 2.4 8 2.4 11 0v-4.2',
  heir: 'M4.5 10v9.5h15V10M3 10l2.2-5h13.6L21 10zM10 19.5V14h4v5.5',
  returnee: 'M21 4 3 11l6.2 2.6L12 20zM9.2 13.6 21 4',
  serial: 'M5 12.5a7 7 0 1 0 2.4-5.3M7 3v4.4h4.4',
};

const BUSINESSES = groups.flatMap(group => group.ideas.map(idea => idea));
const CITIES = Object.keys(markets);

const HOME_KEY = 'runway-home-setup'; // read once by the game on /play, which starts this company
const DRAFT_KEY = 'rw-start-draft'; // answers kept across a sign-in, or sent back by /play with the reason it could not start
const AGAIN_KEY = 'rw-again'; // "Start a new game" inside the game

/* base savings before opening twists: the story's share of ₹10 lakh, plus what founder levels add */
const savings = (story: string, level: number) => {
  const n = Math.round((1e6 * originFor(story, 'in').start.cash) / 1e4) * 1e4 + (level >= 2 ? 5e5 : 0) + (level >= 6 ? 15e5 : 0);
  return '₹' + (n / 1e5).toFixed(n % 1e5 ? 1 : 0) + 'L';
};

const GoogleMark = () => (
  <span className="st-g" aria-hidden="true">
    <svg width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z" />
      <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  </span>
);

const Logo = () => (
  <svg viewBox="0 0 425 96" aria-hidden="true" fill="currentColor">
    <g transform="translate(18 3) skewX(-10)" fillRule="evenodd">
      <path d="M0 90V0H43Q58 0 58 16V41Q58 52 47 55L61 90H38L26 58H22V90ZM22 18V41H33Q37 41 37 37V22Q37 18 33 18Z" />
      <path d="M66 0H88V68Q88 73 93 73H98Q103 73 103 68V0H125V71Q125 90 107 90H84Q66 90 66 71Z" />
      <path d="M134 90V0H155L176 48V0H196V90H175L154 42V90Z" />
      <path d="M202 0H224L230 56L240 0H258L268 56L274 0H296L281 90H258L249 46L240 90H217Z" />
      <path d="M288 90L308 0H337L357 90H334L332 75H312L310 90ZM315 57H329L322 19Z" />
      <path d="M343 0H367L378 34L389 0H412L389 56V90H367V56Z" />
    </g>
  </svg>
);

type Session = { guest: boolean } | false | null; // null until the browser has said whether anyone is signed in

export default function HomeExperience() {
  const [origin, setOrigin] = useState<string>('');
  const [sector, setSector] = useState('qcom');
  const [city, setCity] = useState('Bengaluru');
  const [founder, setFounder] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'google' | 'guest' | 'start'>('');
  const [adult, setAdult] = useState(false);
  const [session, setSession] = useState<Session>(null);
  // what the server knows about a signed-in player: a company to go back to, and how far they have come as a founder
  const [mine, setMine] = useState<{ active: boolean; name: string; id: string | null } | null>(null);
  const [runs, setRuns] = useState(0);
  const [level, setLevel] = useState(1);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [board, setBoard] = useState<'business' | 'city' | null>(null);
  // sent here by "Start your next company" or "Start a new game" in the game
  const [again, setAgain] = useState<{ retry: boolean } | null>(null);
  // "Start a new company" under the way back
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const restart = query.get('again') === '1';
    const requested = startOf(query.get('start'));
    if (requested) setOrigin(requested);
    // An interrupted sign-in can restore answers, never a pending launch.
    try {
      sessionStorage.removeItem(HOME_KEY);
      sessionStorage.removeItem('rw-main-once');
    } catch {}
    // answers kept across a sign-in, or handed back by /play when the company could not be started
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      sessionStorage.removeItem(DRAFT_KEY);
      if (d && typeof d === 'object' && Date.now() - (+d.at || 0) < 30 * 60e3) {
        const text = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
        if (text(d.founder, 20)) setFounder(text(d.founder, 20));
        if (text(d.company, 24)) setCompany(text(d.company, 24));
        if (BUSINESSES.some((b) => b[0] === d.sector)) setSector(d.sector);
        if (CITIES.includes(d.city)) setCity(d.city);
        if ([SECOND, ...STORIES].some((s) => s.id === d.start)) setOrigin(d.start);
        if (text(d.error, 200)) setError(text(d.error, 200));
        if (restart && d.again === true) setAgain({ retry: d.retry === true });
      }
    } catch { /* nothing kept */ }
    try {
      const a = JSON.parse(sessionStorage.getItem(AGAIN_KEY) || 'null');
      sessionStorage.removeItem(AGAIN_KEY);
      if (restart && a && Date.now() - (+a.at || 0) < 30 * 60e3) setAgain({ retry: a.retry === true });
    } catch { /* no hand-off */ }
    // a sign-in that did not finish comes back here (app/auth/callback)
    const e = query.get('e');
    if (e === 'expired') setError('That sign-in took too long or was already used. Try again.');
    else if (e === 'link') setError('The sign-in did not finish. Try again.');

    // Restoring this page from browser history must recheck the account and clear busy buttons.
    const restore = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => { controller.abort(); setFailed(true); }, 8000);
    async function check() {
      try {
        const { data, error } = await browserClient().auth.getSession();
        if (signal.aborted) return;
        if (error) throw error;
        if (!data.session) return setSession(false);
        const r = await fetch('/api/me', { signal, cache: 'no-store' });
        if (r.status === 401) { if (!signal.aborted) setSession(false); return; }
        if (!r.ok) throw new Error('Profile unavailable');
        const me = await r.json();
        if (signal.aborted) return;
        if (typeof me?.active !== 'boolean' || (me.active && !me.companyId)) throw new Error('Incomplete profile');
        setMine({ active: me.active, name: me.company?.name || '', id: me.companyId ?? null });
        setLevel(Number(me.founder?.level) || 1);
        setRuns(Number(me.founder?.runs) || 0);
        setSession({ guest: !!me.guest });
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally { clearTimeout(timer); }
    }
    void check();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [attempt]);

  const stories = runs > 0 ? [SECOND, ...STORIES] : [...STORIES];
  const story = stories.find((s) => s.id === origin) ?? stories[0];
  const named = founder.trim() && company.trim();
  const signedIn = !!session;
  const has = mine?.active === true;
  const theirs = mine?.name || 'your company';
  // A returning player with a company is shown the way back to it, not the set-up. The set-up is one tap away, and it
  // is what a player sees who was sent here by "Start a new game" inside the game.
  const back = signedIn && has && !again && !fresh;
  const checking = session === null;
  const replacing = signedIn && has && !back;
  const guestChoice = !!session && session.guest && !has;

  const setup = () => ({
    start: story.id, sector, city, founder: founder.trim(), company: company.trim(),
    again: replacing || (!!session && !!again?.retry),
    retry: !!session && !!again?.retry,
    expectedCompany: replacing ? mine?.id : null,
  });

  function mainCompany() {
    try { sessionStorage.setItem('rw-main-once', '1'); } catch {}
  }

  /** Leave the answers for the game, which starts this company as soon as /play opens. */
  function handOver() {
    try {
      sessionStorage.setItem(HOME_KEY, JSON.stringify({ ...setup(), at: Date.now() }));
      sessionStorage.removeItem(AGAIN_KEY);
      return true;
    } catch {
      setError('Allow site storage for this page, so your choices can reach the game.');
      return false;
    }
  }
  const needNames = () => {
    if (named) return false;
    setError('Type your name and a company name to start.');
    return true;
  };
  const needConsent = () => {
    if (adult) return false;
    setError('Tick the box to confirm you are 18 or older and agree to the terms.');
    return true;
  };

  /** Signed in already: start the company. */
  function start() {
    if (busy || needNames()) return;
    setError('');
    setBusy('start');
    if (!handOver()) return setBusy('');
    window.location.assign('/play');
  }

  /** Google first. With the set-up filled in, the company starts as soon as the sign-in comes back; with it empty,
      this is a plain sign-in, which is how a returning player on a new device gets back to their company. */
  async function google(link = false) {
    if (busy || (!session && needConsent())) return;
    setError('');
    setBusy('google');
    try {
      if (!link) {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...setup(), start: origin, at: Date.now() }));
        if (named && !handOver()) return setBusy('');
      }
      mainCompany();
      document.cookie = loginCookie('/play');
      const auth = browserClient().auth;
      const options = { provider: 'google' as const, options: { redirectTo: window.location.origin + '/auth/callback' } };
      const result = link ? await auth.linkIdentity(options) : await auth.signInWithOAuth(options);
      if (result.error) throw result.error;
    } catch {
      try { sessionStorage.removeItem(HOME_KEY); sessionStorage.removeItem('rw-main-once'); } catch {}
      setBusy('');
      setError(link ? 'Could not connect Google. Your guest company is still here.' : 'Could not open Google sign-in. Try again.');
    }
  }

  /** The other way in: a guest company (Supabase anonymous sign-in), which can be saved to Google later in the game. */
  async function guest() {
    if (busy || needNames() || needConsent()) return;
    setError('');
    setBusy('guest');
    if (!handOver()) return setBusy('');
    try {
      const sb = browserClient();
      const { data, error } = await sb.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        const { error: failed } = await sb.auth.signInAnonymously();
        if (failed) {
          sessionStorage.removeItem(HOME_KEY);
          setBusy('');
          setError(/disabled|not enabled|anonymous/i.test(failed.message) ? 'Guest play is not switched on yet. Continue with Google.' : 'Could not start a guest company. Try again.');
          return;
        }
      }
    } catch {
      try { sessionStorage.removeItem(HOME_KEY); } catch {}
      setBusy('');
      setError('Could not start a guest company. Check your connection and try again.');
      return;
    }
    window.location.assign('/play');
  }

  async function signOut() {
    setBusy('start');
    const response = await fetch('/auth/signout', { method: 'POST' }).catch(() => null);
    if (!response?.ok) {
      setBusy('');
      setError('Could not sign out. Try again.');
      return;
    }
    window.location.assign('/');
  }

  // the sign: a returning player's company, or the name being typed, or the empty garage
  const onSign = back ? mine?.name || '' : company.trim();
  const sign = onSign || 'FOR RENT';
  const nameSize = Math.min(onSign ? 46 : 55, 338 / Math.max(1, Array.from(sign).length));
  const trade = `${(BUSINESSES.find((b) => b[0] === sector)?.[1] || '').replace(/^./, (c) => c.toUpperCase())}, ${city}`;
  const lettered = !!onSign && !back;

  return (
    <main className={'first-night' + (busy ? ' opening' : '') + (onSign ? ' lit' : '')} id="start">
      <div className="lane-art" aria-hidden="true">
        <svg viewBox="0 0 1672 941" width="1672" height="941">
          <image href="/runway/first-night.webp" width="1672" height="941" />
          <defs><radialGradient id="glow"><stop offset="0" stopColor="#ffb14d" stopOpacity=".75" /><stop offset=".45" stopColor="#ff8a2b" stopOpacity=".22" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient></defs>
          <circle className="lane-lamp" cx="268" cy="352" r="150" fill="url(#glow)" />
          <circle className="lane-lamp two" cx="752" cy="492" r="210" fill="url(#glow)" />
          <rect className="lane-lit" x="404" y="176" width="366" height="90" rx="10" transform="rotate(1.6 587 221)" fill="#ffe9b0" />
          {/* The board answers the name; once there is a name, the line under it answers the business and the city, the way a real shop sign reads. */}
          <g transform="translate(588 238) rotate(2.5)" textAnchor="middle" fill="#402215">
            <text y={lettered ? -14 : 0} fontSize={nameSize}>{sign}</text>
            {lettered && <text className="lane-trade" y={12} fontSize={Math.max(11, Math.min(19, 560 / Math.max(1, trade.length), nameSize * 0.62))}>{trade}</text>}
          </g>
        </svg>
      </div>

      <section className="st" aria-labelledby="st-title">
        <header className="st-head">
          <h1 id="st-title" aria-label="Runway"><Logo /></h1>
          <p className="st-tag">Found a startup in India. How it ends is your call.</p>
          {/* on a phone the way in is below the set-up, so a returning player gets a shortcut to it */}
          {(session === false || guestChoice) && <a className="st-jump" href="#enter"><GoogleMark />Google sign-in</a>}
        </header>

        {failed && <div className="st-return">
          <p role="alert" className="st-error">We couldn’t check for a saved company. Your progress is safe.</p>
          <button className="st-btn st-primary" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Try again</button>
        </div>}
        {checking && !failed && <p className="st-wait" role="status">Looking for your company…</p>}

        {back && (
          <div className="st-return">
            <p className="st-welcome">Welcome back. {mine?.name ? `${mine.name} is` : 'Your company is'} where you left it.</p>
            <a className="st-btn st-primary" onClick={mainCompany} href="/play">Continue {mine?.name || 'your company'}</a>
            {error && <p className="st-error" role="alert">{error}</p>}
            {session && session.guest && <button type="button" className="st-btn st-quiet" disabled={!!busy} onClick={() => void google(true)}>
              <GoogleMark />{busy === 'google' ? 'Opening Google…' : 'Save company to Google'}
            </button>}
            <button type="button" className="st-btn st-quiet" disabled={!!busy} onClick={() => setFresh(true)}>Start a new company</button>
          </div>
        )}

        {!back && !checking && (
          <form className="st-form" onSubmit={(e) => { e.preventDefault(); if (signedIn && !guestChoice) start(); else void google(); }} noValidate>
            {again?.retry && <p className="st-note st-retry">Same market as last time: same climate, same luck. Pick your company and prove you have learned.</p>}
            {replacing && (
              <p className="st-note st-replace">
                Starting a new company ends {theirs}. <a onClick={mainCompany} href="/play">Back to {theirs}</a>
              </p>
            )}
            <div className="st-origin" role="radiogroup" aria-labelledby="origin-ask" aria-describedby="origin-detail">
              <h2 id="origin-ask">How did it start?</h2>
              <button type="button" className="st-deal" onClick={() => { const d = dealt(sector, city, story.id, stories.map((x) => x.id)); setOrigin(d.story); setSector(d.sector); setCity(d.city); setCompany(d.company); setError(''); }}>
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><g fill="currentColor"><circle cx="6.6" cy="6.6" r="1.6" /><circle cx="13.4" cy="13.4" r="1.6" /><circle cx="10" cy="10" r="1.6" /></g></svg>
                Surprise me
              </button>
              <div className="st-stories">
                {stories.map((item) => (
                  <label key={item.id} className={`st-card sc-${item.id}`} title={item.start}>
                    <input type="radio" name="origin" value={item.id} checked={story.id === item.id} onChange={() => setOrigin(item.id)} />
                    <span aria-hidden="true" className="sc-paper"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><path d={MARK[item.id]} /></svg></span>
                    <b>{item.name}</b>
                  </label>
                ))}
              </div>
            </div>

            {/* a new key per story, so the new paper is slapped on over the old one; the answers live out here and stay */}
            <FoundingPaper key={story.id} story={story.id} bank={savings(story.id, level)} founder={founder} company={company} sector={sector} city={city}
              setFounder={setFounder} setCompany={setCompany} open={setBoard} />
            <Odds sector={sector} city={city} />

            <div className="st-enter" id="enter">
              {error && <p className="st-error" role="alert">{error}</p>}
              {(session === false || guestChoice) && (
                <>
                  {!guestChoice && <label className="st-ok">
                    <input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); if (e.target.checked) setError(''); }} />
                    <span>I am 18 or older and agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.</span>
                  </label>}
                  <div className="st-ways">
                  <button type="submit" className="st-btn st-primary st-google" disabled={!!busy}>
                    <GoogleMark />{busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
                  </button>
                  <button type="button" className="st-btn st-quiet" onClick={guestChoice ? start : () => void guest()} disabled={!!busy}>
                    {busy === 'guest' || busy === 'start' ? 'Opening…' : 'Play as a guest'}
                  </button>
                  </div>
                  <p className="st-small">Google restores your company on any device. Guest progress stays in this browser.</p>
                </>
              )}
              {signedIn && !guestChoice && (
                <>
                  <button type="submit" className="st-btn st-primary" disabled={!!busy}>{busy === 'start' ? 'Opening…' : replacing ? 'End ' + theirs + ' and start over' : 'Open for business'}</button>
                  {session && session.guest
                    ? <p className="st-small">You are playing as a guest. Save your company to Google any time in the game.</p>
                    : <p className="st-small">Signed in with Google. <button type="button" className="st-link" onClick={() => void signOut()}>Sign out</button></p>}
                </>
              )}
            </div>
          </form>
        )}

        {back && (
          <p className="st-small st-who">
            {session && session.guest ? 'Guest save on this browser. Connect Google to keep playing on other devices.' : <>Signed in with Google. <button type="button" className="st-link" onClick={() => void signOut()}>Sign out</button></>}
          </p>
        )}

        {board && <Board kind={board} sector={sector} city={city} onClose={() => setBoard(null)}
          onPick={(id) => { if (board === 'business') setSector(id); else setCity(id); setBoard(null); }} />}

        <nav className="st-nav" aria-label="Runway">
          <Link href="/leaderboard">Hall of fame</Link>
          <Link href="/about">About</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </section>
    </main>
  );
}
