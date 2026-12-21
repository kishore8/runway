'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import Link from 'next/link';
import './home-experience.css';

const STORIES = [
  { id: 'laidoff', name: 'Laid off', start: 'You start with severance and a point to prove.' },
  { id: 'quit', name: 'Quit a good job', start: 'You start with savings and a promotion you walked away from.' },
  { id: 'student', name: 'Student founder', start: 'You start with little money and a side project that has real users.' },
  { id: 'heir', name: 'Family business', start: 'You start with family backing and an idea of your own.' },
  { id: 'returnee', name: 'Coming home', start: 'You start with savings from abroad and a market to relearn.' },
] as const;
/* offered only to a founder who has finished a run; the game gives a second-timer this story when the start is left to it */
const SECOND = { id: 'serial', name: 'Second-time founder', start: 'Your first startup did not make it. You know the mistakes now, and some investors remember you.' } as const;

const BUSINESSES = [
  ['qcom', 'quick commerce'], ['upi', 'fintech'], ['saas', 'AI software'], ['health', 'healthtech'],
  ['edtech', 'edtech'], ['food', 'food delivery'], ['ev', 'electric scooter'], ['skincare', 'skincare'],
  ['chips', 'snacks'], ['coffee', 'specialty coffee'], ['shoes', 'footwear'],
  ['razor', 'grooming'], ['logistics', 'logistics'], ['agri', 'agritech'],
  ['prop', 'proptech'], ['solar', 'rooftop solar'],
] as const;

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

export default function HomeExperience() {
  const [origin, setOrigin] = useState<string>('laidoff');
  const [sector, setSector] = useState('qcom');
  const [city, setCity] = useState('Bengaluru');
  const [founder, setFounder] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [launching, setLaunching] = useState(false);
  // a founder who has finished a run starts their next company here too, as a second-time founder by default
  const [runs, setRuns] = useState(0);
  const [again, setAgain] = useState<{ retry: boolean } | null>(null);
  const stories = runs > 0 ? [SECOND, ...STORIES] : [...STORIES];
  const story = stories.find((s) => s.id === origin) ?? stories[0];
  // A new visitor starts straight away as a guest (Supabase anonymous sign-in) instead of stopping at the sign-in page;
  // the game offers to save the company to Google later. Signed-in players skip the consent box.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [adult, setAdult] = useState(false);
  // whether the signed-in player has a company waiting on /play; null until the server has answered
  const [active, setActive] = useState<boolean | null>(null);
  // a signed-in player is first asked whether a company is waiting; `asked` turns true when the server has answered
  // (or failed to), so the set-up form is not shown and then swapped for "welcome back" a second later
  const [asked, setAsked] = useState(false);
  // "Start a new company instead" on the welcome-back panel
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    browserClient().auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
      if (!data.session) return;
      // never keep a player waiting on this: after four seconds the form shows whatever the server has or has not said
      setTimeout(() => setAsked(true), 4000);
      fetch('/api/me').then((r) => (r.ok ? r.json() : null)).then((me) => {
        setActive(me ? me.active === true : null);
        const n = Number(me?.founder?.runs) || 0;
        if (n > 0) { setRuns(n); setOrigin('serial'); }
      }).catch(() => {}).finally(() => setAsked(true));
    }).catch(() => setSignedIn(false));
    // sent here by "Start your next company" or "Start a new game" in the game
    try {
      const a = JSON.parse(sessionStorage.getItem('rw-again') || 'null');
      if (a && Date.now() - (+a.at || 0) < 30 * 60e3) setAgain({ retry: a.retry === true });
    } catch { /* no hand-off */ }
  }, []);

  async function begin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (launching) return;
    if (!founder.trim() || !company.trim()) { setError('Type your name and a company name to start.'); return; }
    if (signedIn === false && !adult) { setError('Tick the box to confirm you are 18 or older and agree to the terms.'); return; }
    setError('');
    setLaunching(true);
    const setup = { start: origin, sector, city, founder: founder.trim(), company: company.trim(), ...(again ? { again: true, retry: again.retry } : {}) };
    // The game consumes this once on arrival. Keep player names out of URLs.
    try {
      localStorage.setItem('runway-home-setup', JSON.stringify({ ...setup, at: Date.now() }));
      sessionStorage.removeItem('rw-again');
    } catch {
      setError('Allow site storage to carry your choices into the game.');
      setLaunching(false);
      return;
    }
    const play = '/play?start=' + encodeURIComponent(origin);
    if (signedIn !== true) {
      try {
        const sb = browserClient();
        const { data } = await sb.auth.getSession();
        if (!data.session) {
          const { error: guestError } = await sb.auth.signInAnonymously();
          // Guest play switched off or unavailable: fall back to the sign-in page, which keeps the start.
          if (guestError) { window.location.assign('/login?start=' + encodeURIComponent(origin)); return; }
        }
      } catch {
        window.location.assign('/login?start=' + encodeURIComponent(origin));
        return;
      }
    }
    window.location.assign(play);
  }

  // A returning player with a company is shown the way back to it, not the set-up form. The form is still one tap
  // away, and it is what a player sees who was sent here by "Start a new game" inside the game.
  const back = signedIn === true && active === true && !again && !fresh;
  const checking = signedIn === true && !asked && !again;
  const sign = company.trim() || 'FOR RENT';
  const named = !!company.trim();
  const nameSize = Math.min(named ? 46 : 55, 338 / Math.max(1, Array.from(sign).length));
  const trade = `${(BUSINESSES.find(b => b[0] === sector)?.[1] || '').replace(/^./, c => c.toUpperCase())}, ${city}`;
  return (
    <main className="first-night" id="start">
  <div className="lane-art" aria-hidden="true">
   <svg viewBox="0 0 1672 941" width="1672" height="941">
    <image href="/runway/first-night.webp" width="1672" height="941"/>
    {/* The board answers the name; once there is a name, the line under it answers the business and the city, the way a real shop sign reads. */}
    <g transform="translate(588 238) rotate(2.5)" textAnchor="middle" fill="#402215">
     <text y={named ? -14 : 0} fontSize={nameSize}>{sign}</text>
     {named && <text className="lane-trade" y={12} fontSize={Math.max(11, Math.min(19, 560 / Math.max(1, trade.length), nameSize * 0.62))}>{trade}</text>}
    </g>
   </svg>
  </div>
  <section className="lane-desk">
   <h1 aria-label="Runway"><svg viewBox="0 0 425 96" aria-hidden="true" fill="currentColor">
              <g transform="translate(18 3) skewX(-10)" fillRule="evenodd">
                <path d="M0 90V0H43Q58 0 58 16V41Q58 52 47 55L61 90H38L26 58H22V90ZM22 18V41H33Q37 41 37 37V22Q37 18 33 18Z"/>
                <path d="M66 0H88V68Q88 73 93 73H98Q103 73 103 68V0H125V71Q125 90 107 90H84Q66 90 66 71Z"/>
                <path d="M134 90V0H155L176 48V0H196V90H175L154 42V90Z"/>
                <path d="M202 0H224L230 56L240 0H258L268 56L274 0H296L281 90H258L249 46L240 90H217Z"/>
                <path d="M288 90L308 0H337L357 90H334L332 75H312L310 90ZM315 57H329L322 19Z"/>
                <path d="M343 0H367L378 34L389 0H412L389 56V90H367V56Z"/>
              </g>
            </svg></h1>
   <p className="lane-tag">Every founder starts somewhere</p>
   {again?.retry && <p className="lane-next lane-retry">Same market as last time: same climate, same luck. Pick your company and prove you have learned.</p>}
   {checking && <p className="lane-next lane-wait" role="status">Looking for your company…</p>}
   {back && (
     <div className="lane-return">
       <p className="lane-welcome">Welcome back. Your company is where you left it.</p>
       <Link className="lane-go" href="/play">Continue your company <span aria-hidden="true">→</span></Link>
       <p className="lane-next lane-back"><button type="button" className="lane-link" onClick={() => setFresh(true)}>Start a new company instead</button></p>
     </div>
   )}
   {/* what the game is, in one line, before anything is asked of the visitor */}
    <form onSubmit={begin} hidden={back || checking}>
      <label className="lane-field">Your name
        <input className="lane-in" autoComplete="given-name" placeholder="Founder name" maxLength={20} value={founder} onChange={e => setFounder(e.target.value)} required />
      </label>
      {/* The sign over the shutter repeats the company name as it is typed. */}
      <label className="lane-field">Company name
        <input className="lane-in" autoComplete="organization" placeholder="Name your company" maxLength={24} value={company} onChange={e => setCompany(e.target.value)} aria-describedby="sign-note" required />
        <span className="lane-hint" id="sign-note">It goes up on the sign over the garage.</span>
      </label>
      <div className="lane-pair">
        <label className="lane-field">Industry
          <select className="lane-in" value={sector} onChange={e => setSector(e.target.value)}>
            {BUSINESSES.map(([id, label]) => <option key={id} value={id}>{label[0].toUpperCase() + label.slice(1)}</option>)}
          </select>
        </label>
        <label className="lane-field">City
          <select className="lane-in" value={city} onChange={e => setCity(e.target.value)}>
            {CITIES.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="lane-origin" aria-describedby="origin-detail">
        <legend>How it started</legend>
        <div className="lane-chips">
          {stories.map(item => (
            <label key={item.id} className="lane-chip">
              <input type="radio" name="origin" value={item.id} checked={origin === item.id} onChange={() => setOrigin(item.id)} />
              <span>{item.name}</span>
            </label>
          ))}
        </div>
        <p className="lane-story" id="origin-detail" aria-live="polite"><span key={origin}>{story.start}</span></p>
      </fieldset>
      {signedIn === false && (
        <label className="lane-ok">
          <input type="checkbox" checked={adult} onChange={e => setAdult(e.target.checked)} />
          <span>I am 18 or older and agree to the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.</span>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="lane-go" type="submit" disabled={launching}>
        {launching ? 'Opening…' : 'Start company'} <span aria-hidden="true">→</span>
      </button>
      {signedIn === false && <p className="lane-next">You start as a guest. Save your company to Google any time in the game.</p>}
      {/* a returning player on a new device signs in to reach the company they saved; without this they could only start again as a guest */}
      {signedIn === false && <p className="lane-next lane-back">Already saved a company? <Link href="/login">Sign in with Google</Link></p>}
      {/* /play sends a player with no company straight back here, so the link is offered only when there is one to open */}
      {signedIn === true && <p className="lane-next lane-back">Signed in.{active === true && <> <Link href="/play">Continue your company</Link></>}</p>}
    </form>
    <nav aria-label="Runway">
      <Link href="/leaderboard">Hall of fame</Link>
      <Link href="/about">About</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/privacy">Privacy</Link>
    </nav>
  </section>
</main>
  );
}
