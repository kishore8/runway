'use client';

import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { loginCookie } from '@/lib/after-login';
import { originFor } from '@/lib/engine/origins';
import Link from 'next/link';
import './home-experience.css';

/*
 * The start screen: the whole way into the game on one screen.
 *
 *   a new visitor        the set-up, then "Continue with Google" (first) or "Play as a guest"
 *   signed in, no company  the set-up, then "Start company"
 *   signed in, a company   "Continue <company>", with "Start a new company" under it
 *
 * The painted sign over the garage repeats the company's name as it is typed, and shows a returning player's company.
 * /play never asks these questions again: it starts the company from what is left here (HOME_KEY), and if that fails
 * it sends the player back with their answers and the reason (DRAFT_KEY).
 */

const STORIES = [
  { id: 'laidoff', name: 'Laid off', start: 'Severance in the bank and a point to prove.' },
  { id: 'quit', name: 'Quit a good job', start: 'More savings, and a promotion you walked away from.' },
  { id: 'student', name: 'Student founder', start: 'Little money, and a side project with real users.' },
  { id: 'heir', name: 'Family business', start: 'Family backing, and an idea of your own.' },
  { id: 'returnee', name: 'Coming home', start: 'Savings from abroad, and a market to relearn.' },
] as const;
/* offered only to a founder who has finished a run; the game gives a second-timer this story when the start is left to it */
const SECOND = { id: 'serial', name: 'Second-time founder', start: 'You know the mistakes now, and some investors remember you.' } as const;

const BUSINESSES = [
  ['qcom', 'quick commerce'], ['upi', 'fintech'], ['saas', 'AI software'], ['health', 'healthtech'],
  ['edtech', 'edtech'], ['food', 'food delivery'], ['ev', 'electric scooter'], ['skincare', 'skincare'],
  ['chips', 'snacks'], ['coffee', 'specialty coffee'], ['shoes', 'footwear'],
  ['razor', 'grooming'], ['logistics', 'logistics'], ['agri', 'agritech'],
  ['prop', 'proptech'], ['solar', 'rooftop solar'],
] as const;

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

const HOME_KEY = 'runway-home-setup'; // read once by the game on /play, which starts this company
const DRAFT_KEY = 'rw-start-draft'; // answers kept across a sign-in, or sent back by /play with the reason it could not start
const AGAIN_KEY = 'rw-again'; // "Start a new game" inside the game

/* the same sum the game uses for a founder's savings: the story's share of ₹10 lakh, plus what founder levels add */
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
  const [origin, setOrigin] = useState<string>('laidoff');
  const [sector, setSector] = useState('qcom');
  const [city, setCity] = useState('Bengaluru');
  const [founder, setFounder] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'google' | 'guest' | 'start'>('');
  const [adult, setAdult] = useState(false);
  const [session, setSession] = useState<Session>(null);
  // what the server knows about a signed-in player: a company to go back to, and how far they have come as a founder
  const [mine, setMine] = useState<{ active: boolean; name: string } | null>(null);
  const [runs, setRuns] = useState(0);
  const [level, setLevel] = useState(1);
  // a signed-in player is first asked whether a company is waiting; `asked` turns true when the server has answered
  // (or failed to), so the set-up is not shown and then swapped for "welcome back" a second later
  const [asked, setAsked] = useState(false);
  // sent here by "Start your next company" or "Start a new game" in the game
  const [again, setAgain] = useState<{ retry: boolean } | null>(null);
  // "Start a new company" under the way back
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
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
        if (d.again === true) setAgain({ retry: d.retry === true });
      }
    } catch { /* nothing kept */ }
    try {
      const a = JSON.parse(sessionStorage.getItem(AGAIN_KEY) || 'null');
      if (a && Date.now() - (+a.at || 0) < 30 * 60e3) setAgain({ retry: a.retry === true });
    } catch { /* no hand-off */ }
    // a sign-in that did not finish comes back here (app/auth/callback)
    const e = new URLSearchParams(window.location.search).get('e');
    if (e === 'expired') setError('That sign-in took too long or was already used. Try again.');
    else if (e === 'link') setError('The sign-in did not finish. Try again.');

    browserClient().auth.getSession().then(({ data }) => {
      const s = data.session;
      setSession(s ? { guest: !!(s.user as { is_anonymous?: boolean })?.is_anonymous } : false);
      if (!s) return;
      // never keep a player waiting on this: after four seconds the screen shows whatever the server has or has not said
      setTimeout(() => setAsked(true), 4000);
      fetch('/api/me').then((r) => (r.ok ? r.json() : null)).then((me) => {
        if (!me) return;
        setMine({ active: me.active === true, name: typeof me.company?.name === 'string' ? me.company.name : '' });
        setLevel(Number(me.founder?.level) || 1);
        const n = Number(me.founder?.runs) || 0;
        if (n > 0) { setRuns(n); setOrigin((o) => (o === 'laidoff' ? 'serial' : o)); }
      }).catch(() => {}).finally(() => setAsked(true));
    }).catch(() => setSession(false));
  }, []);

  const stories = runs > 0 ? [SECOND, ...STORIES] : [...STORIES];
  const story = stories.find((s) => s.id === origin) ?? stories[0];
  const named = founder.trim() && company.trim();
  const setup = () => ({ start: story.id, sector, city, founder: founder.trim(), company: company.trim(), ...(again ? { again: true, retry: again.retry } : {}) });

  /** Leave the answers for the game, which starts this company as soon as /play opens. */
  function handOver() {
    try {
      localStorage.setItem(HOME_KEY, JSON.stringify({ ...setup(), at: Date.now() }));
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
  async function google() {
    if (busy || needConsent()) return;
    setError('');
    setBusy('google');
    try {
      if (named) {
        if (!handOver()) return setBusy('');
      } else sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...setup(), at: Date.now() }));
    } catch { /* a half-filled form is only a convenience */ }
    // where to land after Google, in a short cookie, so the allowed redirect address stays the same
    document.cookie = loginCookie('/play');
    const { error: failed } = await browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
    if (failed) {
      setBusy('');
      setError(/not enabled|provider/i.test(failed.message) ? 'Google sign-in is not switched on yet. Play as a guest for now.' : 'Could not open Google sign-in. Try again.');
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
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        const { error: failed } = await sb.auth.signInAnonymously();
        if (failed) {
          localStorage.removeItem(HOME_KEY);
          setBusy('');
          setError(/disabled|not enabled|anonymous/i.test(failed.message) ? 'Guest play is not switched on yet. Continue with Google.' : 'Could not start a guest company. Try again.');
          return;
        }
      }
    } catch {
      setBusy('');
      setError('Could not start a guest company. Check your connection and try again.');
      return;
    }
    window.location.assign('/play');
  }

  /** A guest with no company here who has one saved to Google: sign in to it (they agreed to the terms when the guest game began). */
  async function googleSignIn() {
    if (busy) return;
    setError('');
    setBusy('google');
    document.cookie = loginCookie('/play');
    const { error: failed } = await browserClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
    if (failed) { setBusy(''); setError('Could not open Google sign-in. Try again.'); }
  }

  async function signOut() {
    setBusy('start');
    await fetch('/auth/signout', { method: 'POST' }).catch(() => {});
    window.location.assign('/');
  }

  const signedIn = !!session;
  const has = mine?.active === true;
  const theirs = mine?.name || 'your company';
  // A returning player with a company is shown the way back to it, not the set-up. The set-up is one tap away, and it
  // is what a player sees who was sent here by "Start a new game" inside the game.
  const back = signedIn && has && !again && !fresh;
  const checking = signedIn && !asked && !again;
  const replacing = signedIn && has && !back;

  // the sign: a returning player's company, or the name being typed, or the empty garage
  const board = back ? mine?.name || '' : company.trim();
  const sign = board || 'FOR RENT';
  const nameSize = Math.min(board ? 46 : 55, 338 / Math.max(1, Array.from(sign).length));
  const trade = `${(BUSINESSES.find((b) => b[0] === sector)?.[1] || '').replace(/^./, (c) => c.toUpperCase())}, ${city}`;
  const lettered = !!board && !back;

  return (
    <main className="first-night" id="start">
      <div className="lane-art" aria-hidden="true">
        <svg viewBox="0 0 1672 941" width="1672" height="941">
          <image href="/runway/first-night.webp" width="1672" height="941" />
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
          {session === false && <a className="st-jump" href="#enter">Have a company? Sign in</a>}
        </header>

        {checking && <p className="st-wait" role="status">Looking for your company…</p>}

        {back && (
          <div className="st-return">
            <p className="st-welcome">Welcome back. {mine?.name ? `${mine.name} is` : 'Your company is'} where you left it.</p>
            <Link className="st-btn st-primary" href="/play">Continue {mine?.name || 'your company'}</Link>
            <button type="button" className="st-btn st-quiet" onClick={() => setFresh(true)}>Start a new company</button>
          </div>
        )}

        {!back && !checking && (
          <form className="st-form" onSubmit={(e) => { e.preventDefault(); if (signedIn) start(); else void google(); }} noValidate>
            {again?.retry && <p className="st-note st-retry">Same market as last time: same climate, same luck. Pick your company and prove you have learned.</p>}
            {replacing && (
              <p className="st-note st-replace">
                This replaces {theirs}, and only when you press Start company. <Link href="/play">Back to {theirs}</Link>
              </p>
            )}
            <div className="st-pair st-names">
              <label className="st-field">Your name
                <input className="st-in" autoComplete="given-name" placeholder="Founder name" maxLength={20} value={founder} onChange={(e) => setFounder(e.target.value)} />
              </label>
              {/* The sign over the shutter repeats the company name as it is typed. */}
              <label className="st-field">Company name
                <input className="st-in" autoComplete="organization" placeholder="It goes on the sign" maxLength={24} value={company} onChange={(e) => setCompany(e.target.value)} />
              </label>
            </div>
            <div className="st-pair">
              <label className="st-field">Industry
                <select className="st-in" value={sector} onChange={(e) => setSector(e.target.value)}>
                  {BUSINESSES.map(([id, label]) => <option key={id} value={id}>{label[0].toUpperCase() + label.slice(1)}</option>)}
                </select>
              </label>
              <label className="st-field">City
                <select className="st-in" value={city} onChange={(e) => setCity(e.target.value)}>
                  {CITIES.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="st-origin" aria-describedby="origin-detail">
              <legend>How it started</legend>
              <div className="st-chips">
                {stories.map((item) => (
                  <label key={item.id} className="st-chip">
                    <input type="radio" name="origin" value={item.id} checked={story.id === item.id} onChange={() => setOrigin(item.id)} />
                    <span><b>{item.name}</b><i>{savings(item.id, level)} saved</i></span>
                  </label>
                ))}
              </div>
              <p className="st-story" id="origin-detail" aria-live="polite">{story.start}</p>
            </fieldset>

            <div className="st-enter" id="enter">
              {error && <p className="st-error" role="alert">{error}</p>}
              {session === false && (
                <>
                  <label className="st-ok">
                    <input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); if (e.target.checked) setError(''); }} />
                    <span>I am 18 or older and agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.</span>
                  </label>
                  <button type="submit" className="st-btn st-primary st-google" disabled={!!busy}>
                    <GoogleMark />{busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
                  </button>
                  <button type="button" className="st-btn st-quiet" onClick={() => void guest()} disabled={!!busy}>
                    {busy === 'guest' ? 'Opening…' : 'Play as a guest'}
                  </button>
                  <p className="st-small">Google keeps your company on any device and brings back one you already have. A guest company stays in this browser until you save it to Google.</p>
                </>
              )}
              {signedIn && (
                <>
                  <button type="submit" className="st-btn st-primary" disabled={!!busy}>{busy === 'start' ? 'Opening…' : 'Start company'}</button>
                  {session && session.guest
                    ? <p className="st-small">You are playing as a guest. Save your company to Google any time in the game.{!has && <> <button type="button" className="st-link" onClick={() => void googleSignIn()}>Sign in with Google instead</button></>}</p>
                    : <p className="st-small">Signed in with Google. <button type="button" className="st-link" onClick={() => void signOut()}>Sign out</button></p>}
                </>
              )}
            </div>
          </form>
        )}

        {back && (
          <p className="st-small st-who">
            {session && session.guest ? 'You are playing as a guest. Save your company to Google any time in the game.' : <>Signed in with Google. <button type="button" className="st-link" onClick={() => void signOut()}>Sign out</button></>}
          </p>
        )}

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
