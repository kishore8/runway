'use client';

import { useState, type CSSProperties, type FormEvent } from 'react';
import Link from 'next/link';
import './home-experience.css';

/* The home page is one picture: a street at night in the rain, and a garage with its shutter down.
   The set-up is painted on the shutter as one sentence to fill in. The signboard above it is painted with the
   company's name as it is typed, and its lamps come on. Starting the company rolls the shutter up on a lit
   garage, and then the game opens. The headline follows the story the founder picks. */

const STORIES = [
  { id: 'laidoff', name: 'Laid off', monday: 'Laid off on Monday.', start: 'You start with severance and a point to prove.' },
  { id: 'quit', name: 'Quit a good job', monday: 'Quit on Monday.', start: 'You start with savings and a promotion you walked away from.' },
  { id: 'student', name: 'Student founder', monday: 'Skipped placements on Monday.', start: 'You start with little money and a side project that has real users.' },
  { id: 'heir', name: 'Family business', monday: 'Left the family shop on Monday.', start: 'You start with family backing and an idea of your own.' },
  { id: 'returnee', name: 'Coming home', monday: 'Flew home on Monday.', start: 'You start with savings from abroad and a market to relearn.' },
] as const;

const BUSINESSES = [
  ['qcom', 'quick commerce'], ['upi', 'fintech'], ['saas', 'AI software'], ['health', 'healthtech'],
  ['edtech', 'edtech'], ['food', 'food delivery'], ['ev', 'electric scooter'], ['skincare', 'skincare'],
  ['chips', 'snacks'], ['coffee', 'specialty coffee'], ['shoes', 'footwear'],
  ['razor', 'grooming'], ['logistics', 'logistics'], ['agri', 'agritech'],
  ['prop', 'proptech'], ['solar', 'rooftop solar'],
] as const;

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

/** The address painted under the name, the way each city writes one. */
const ADDRESS: Record<string, string> = {
  Bengaluru: '14, 3rd Cross, Bengaluru', Mumbai: 'Gala 14, Mumbai', 'Delhi NCR': 'Shop 14, Block C, Delhi NCR',
  Hyderabad: 'Plot 14, Road 3, Hyderabad', Pune: 'Shop 14, Lane 3, Pune', Chennai: '14, 3rd Street, Chennai',
};

export default function HomeExperience() {
  const [origin, setOrigin] = useState<string>('laidoff');
  const [sector, setSector] = useState('qcom');
  const [city, setCity] = useState('Bengaluru');
  const [founder, setFounder] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [launching, setLaunching] = useState(false);
  const story = STORIES.find((s) => s.id === origin) ?? STORIES[0];

  function begin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (launching) return;
    if (!founder.trim() || !company.trim()) { setError('Type your name and a company name to start.'); return; }
    setError('');
    setLaunching(true);
    const setup = { start: origin, sector, city, founder: founder.trim(), company: company.trim() };
    // A new visitor signs in on the way to the game, and the address does not survive that trip:
    // leave the set-up in the browser too, so the game does not ask for it a second time.
    try { localStorage.setItem('runway-home-setup', JSON.stringify({ ...setup, at: Date.now() })); } catch { /* private mode: the address still carries it */ }
    const query = new URLSearchParams({ ...setup, launch: '1' });
    // let the stamp land before the page changes, unless the visitor has asked for less motion
    const still = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => window.location.assign('/play?' + query.toString()), still ? 0 : 1050);
  }

  const business = BUSINESSES.find(([id]) => id === sector)?.[1] ?? '';
  const named = company.trim();
  return (
    <main className={'rh-home' + (launching ? ' is-launching' : '') + (named ? ' is-named' : '') + (named && founder.trim() ? ' is-ready' : '')}>
      <i className="rh-flash" aria-hidden="true" />
      <header className="rh-top">
        <Link className="rh-wordmark" href="/" aria-label="Runway home">Runway</Link>
        <Link className="rh-hof" href="/leaderboard">Hall of fame</Link>
      </header>

      <div className="rh-street">
        <Skyline />
        <section className="rh-lede" aria-labelledby="rh-title">
          <h1 id="rh-title"><span key={story.id} className="rh-monday">{story.monday}</span> <span className="rh-friday">Founder by Friday.</span></h1>
          <p className="rh-pitch">Build an Indian startup from a rented garage to the listing bell. Sixteen kinds of business, six cities, and every decision is yours.</p>
        </section>
        <p className="rh-hoarding" aria-hidden="true"><span>About one in ten make it.</span></p>
        <Kerb />

        <div className="rh-shop">
          <div className="rh-sign" aria-hidden="true">
            <i className="rh-arm" /><i className="rh-arm" />
            <div className="rh-board">
              <b style={{ '--fit': named.length <= 12 ? 1 : named.length <= 17 ? 0.8 : 0.62 } as CSSProperties}>{named || 'Your company'}</b>
              <small>{ADDRESS[city] ?? city}</small>
            </div>
          </div>
          <i className="rh-bulbs" aria-hidden="true" />
          <div className="rh-door">
            <Inside />
            <form className="rh-shutter" onSubmit={begin} aria-label="Start a company">
              <fieldset className="rh-stories">
                <legend>How it started</legend>
                <div>
                  {STORIES.map((item) => (
                    <button className={'rh-story' + (origin === item.id ? ' is-on' : '')} type="button" key={item.id}
                      aria-pressed={origin === item.id} onClick={() => { setOrigin(item.id); setError(''); }}>
                      {item.name}
                    </button>
                  ))}
                </div>
                <p className="rh-start">{story.start}</p>
              </fieldset>

              <p className="rh-sentence">
                I,{' '}
                <span className="rh-nb"><input type="text" value={founder} onChange={(e) => { setFounder(e.target.value); setError(''); }}
                  placeholder="your name" maxLength={20} autoComplete="given-name" aria-label="Your name" required />,</span>{' '}
                am starting{' '}
                <span className="rh-nb"><input className="rh-co" type="text" value={company} onChange={(e) => { setCompany(e.target.value); setError(''); }}
                  placeholder="company name" maxLength={24} autoComplete="organization" aria-label="Company name" required />,</span>{' '}
                {/^[aeiou]/i.test(business) ? 'an' : 'a'}{' '}
                <select value={sector} onChange={(e) => setSector(e.target.value)} aria-label="What you are building">
                  {BUSINESSES.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
                </select>{' '}
                company in{' '}
                <span className="rh-nb"><select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Where you start">
                  {CITIES.map((name) => <option value={name} key={name}>{name}</option>)}
                </select>.</span>
              </p>

              {error && <p className="rh-error" role="alert">{error}</p>}
              <button className="rh-launch" type="submit" disabled={launching}>
                {launching ? 'Opening your office…' : 'Start the company'}
              </button>
              <p className="rh-footnote">Free, in your browser. You sign in next, and your answers come with you.</p>
            </form>
          </div>
        </div>
      </div>

      <footer className="rh-road">
        <p className="rh-pitch rh-pitch-road">Build an Indian startup from a rented garage to the listing bell. Sixteen kinds of business, six cities, and every decision is yours.</p>
        <i className="rh-drop" aria-hidden="true" /><i className="rh-drop" aria-hidden="true" /><i className="rh-drop" aria-hidden="true" />
        <nav aria-label="About Runway"><Link href="/about">About</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
      </footer>
      <i className="rh-rain" aria-hidden="true" />
    </main>
  );
}

/* ---- the drawing. Everything that moves is in the stylesheet, and stops for visitors who ask for less motion. ---- */

/** The city behind the street: towers with a few lit windows, water tanks, and the metro on its viaduct. */
const TOWERS = [[0, 96, 203], [104, 70, 289], [182, 110, 162], [300, 64, 340], [372, 120, 230], [500, 84, 130], [592, 72, 313], [672, 130, 189], [810, 66, 365], [884, 104, 248], [996, 90, 149], [1094, 74, 324], [1176, 126, 211], [1310, 70, 278], [1388, 100, 173], [1496, 104, 305]] as const;
function Skyline() {
  const lit: [number, number, number][] = [];
  TOWERS.forEach(([x, w, h], t) => { for (let r = 0; r < Math.floor((h - 20) / 34); r++) for (let c = 0; c < Math.floor((w - 14) / 24); c++) if ((t * 7 + r * 13 + c * 5) % 5 === 0) lit.push([x + 12 + c * 24, 420 - h + 16 + r * 34, (t + r + c) % 3]); });
  return (
    <svg className="rh-skyline" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill="#111a48">
        {TOWERS.map(([x, w, h], i) => <rect key={i} x={x} y={420 - h} width={w} height={h} />)}
        <path d="M120 131h20v-18h14v18zM318 80h28v-16h-28zM612 107h10v-40h4v40zM830 55h26v-14h-26zM1110 96h10v-36h4v36zM1512 115h24v-16h-24z" />
      </g>
      {lit.map(([x, y, k], i) => <rect key={i} x={x} y={y} width="11" height="15" className={'rh-win rh-win-' + k} />)}
      <path d="M0 330h1600v14H0z" fill="#1a2459" />
      <path d="M150 344h16v76h-16zM470 344h16v76h-16zM790 344h16v76h-16zM1110 344h16v76h-16zM1430 344h16v76h-16z" fill="#161f50" />
      <g className="rh-metro">
        <rect x="0" y="302" width="330" height="28" rx="8" fill="#7a5cf0" />
        <path d="M14 309h40v11H14zM62 309h40v11H62zM116 309h40v11h-40zM164 309h40v11h-40zM218 309h40v11h-40zM266 309h40v11h-40z" fill="#ffe7a8" />
        <path d="M0 324h330v6H0z" fill="#4b37a8" /><circle cx="322" cy="316" r="4" fill="#fff" />
      </g>
    </svg>
  );
}

/** What stands on the kerb beside the garage: a street lamp, a tea stall under its own bulb, and an auto waiting out the rain. */
function Kerb() {
  return (
    <svg className="rh-kerb" viewBox="0 0 640 330" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="rh-k-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6a6" stopOpacity=".5" /><stop offset="1" stopColor="#ffe6a6" stopOpacity="0" /></linearGradient>
        <radialGradient id="rh-k-glow"><stop offset="0" stopColor="#fff3c9" stopOpacity=".9" /><stop offset="1" stopColor="#ffb648" stopOpacity="0" /></radialGradient>
      </defs>
      {/* street lamp */}
      <path className="rh-k-light" d="M92 44L30 300h150z" fill="url(#rh-k-cone)" />
      <path d="M52 300V40c0-16 10-24 26-24h22v10H80c-10 0-16 4-16 14v260z" fill="#0b1132" /><path d="M84 22h34l-6 16H90z" fill="#0b1132" /><ellipse cx="101" cy="40" rx="12" ry="5" fill="#fff0bd" />
      {/* tea stall */}
      <g transform="translate(176 0)">
        <circle className="rh-halo" cx="92" cy="150" r="70" fill="url(#rh-k-glow)" />
        <path d="M6 132h172l14 34H-8z" fill="#c9463f" /><path d="M32 132h30l4 34H24zM92 132h30l10 34H96zM150 132h28l14 34h-30z" fill="#fff0d6" />
        <path d="M-8 166h200v8H-8z" fill="#8f2f2b" />
        <path d="M10 174h6v126h-6zM170 174h6v126h-6z" fill="#0b1132" />
        <path d="M0 226h186v74H0z" fill="#20306f" /><path d="M0 226h186v10H0z" fill="#2c3f8c" /><path d="M14 248h158v6H14z" fill="#18265c" />
        <text x="93" y="282" textAnchor="middle" className="rh-k-chai">Chai  ₹10</text>
        <path d="M92 174v14" stroke="#0b1132" strokeWidth="2" /><circle cx="92" cy="193" r="6" fill="#fff4cf" />
        <path d="M40 226v-16c0-8 6-12 14-12s14 4 14 12v16zM68 208h10" fill="#c7cfe3" stroke="#c7cfe3" strokeWidth="3" /><path className="rh-steam" d="M50 192c-5-7 5-10 0-17M60 192c-5-7 5-10 0-17" fill="none" stroke="#fff3d6" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M110 226v-14h8v14zM124 226v-14h8v14zM138 226v-14h8v14z" fill="#e9eefb" opacity=".85" />
        <path d="M206 300v-30h30v30zM210 270v-6h22v6z" fill="#3a2a66" />
      </g>
      {/* auto-rickshaw */}
      <g transform="translate(404 150)">
        <path d="M22 122V70c0-34 26-58 62-58h54c22 0 38 10 46 30l14 38c4 10 6 20 6 30v12z" fill="#ffd23f" />
        <path d="M22 122V86h182c0 12 0 24 0 36z" fill="#1f8a5b" /><path d="M22 84h180v6H22z" fill="#136043" />
        <path d="M100 30h36c16 0 26 6 32 20l12 34h-80z" fill="#0d1436" /><path d="M110 38h26c10 0 16 4 20 14l8 24h-54z" fill="#22306f" />
        <path d="M34 84V50c0-14 10-22 24-22h28v56z" fill="#0d1436" opacity=".9" />
        <circle className="rh-halo" cx="198" cy="96" r="26" fill="url(#rh-k-glow)" /><circle cx="198" cy="96" r="7" fill="#fff6cf" /><circle className="rh-tail" cx="26" cy="100" r="5" fill="#ff5a5a" />
        <circle cx="62" cy="128" r="22" fill="#060a1c" /><circle cx="62" cy="128" r="9" fill="#2a3470" /><circle cx="176" cy="130" r="20" fill="#060a1c" /><circle cx="176" cy="130" r="8" fill="#2a3470" />
        <path d="M4 124h216v6H4z" fill="#0d1436" opacity=".6" />
      </g>
    </svg>
  );
}

/** Behind the shutter: the garage with the lights on. Seen through the gap at the bottom, and in full when the shutter rolls up. */
const INBULBS = [[52, 37, '#ffcf6b'], [98, 47, '#ff8fa8'], [146, 53, '#7fe3d0'], [254, 53, '#fff3d6'], [302, 47, '#ffcf6b'], [348, 37, '#ff8fa8']] as const;
function Inside() {
  return (
    <svg className="rh-inside" viewBox="0 0 400 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="rh-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a6" /><stop offset=".7" stopColor="#f4a852" /><stop offset="1" stopColor="#c4722f" /></linearGradient>
        <radialGradient id="rh-in-glow"><stop offset="0" stopColor="#fff8dc" stopOpacity=".95" /><stop offset=".4" stopColor="#ffe19a" stopOpacity=".5" /><stop offset="1" stopColor="#ffb648" stopOpacity="0" /></radialGradient>
        <linearGradient id="rh-in-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9a5a28" /><stop offset="1" stopColor="#6f3d19" /></linearGradient>
      </defs>
      <rect width="400" height="460" fill="url(#rh-in)" />
      <path d="M0 392h400v68H0z" fill="url(#rh-in-floor)" /><path d="M0 392h400v5H0z" fill="#b06a30" />
      <ellipse cx="204" cy="424" rx="150" ry="20" fill="#b5532c" opacity=".55" /><ellipse cx="204" cy="424" rx="118" ry="13" fill="none" stroke="#ffd98f" strokeWidth="2" opacity=".5" />
      {/* a string of bulbs, and the one bare bulb every garage has */}
      <path d="M0 22q200 62 400 0" fill="none" stroke="#5a3415" strokeWidth="2" />
      {INBULBS.map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="6" fill={c} className="rh-inbulb" style={{ animationDelay: (i * 0.41).toFixed(2) + 's' }} />)}
      <circle className="rh-halo" cx="200" cy="132" r="128" fill="url(#rh-in-glow)" /><path d="M200 0v120" stroke="#3a2412" strokeWidth="2" /><path d="M192 114h16v8h-16z" fill="#3a2412" /><circle cx="200" cy="130" r="10" fill="#fff9e2" />
      {/* the wall: day one on the calendar, the plan on the whiteboard, stock on the shelves */}
      <rect x="44" y="92" width="62" height="74" rx="3" fill="#fff7e4" /><path d="M44 92h62v18H44z" fill="#d9534f" /><path d="M58 88v10M92 88v10" stroke="#5a3415" strokeWidth="3" strokeLinecap="round" /><text x="75" y="153" textAnchor="middle" className="rh-in-day">1</text>
      <rect x="40" y="196" width="150" height="104" rx="4" fill="#fff7e4" /><path d="M56 218h64M56 236h92M56 254h50M104 286l22-24 16 10 20-34" fill="none" stroke="#31408f" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="162" cy="238" r="5" fill="#d9534f" /><path d="M48 300h134v5H48z" fill="#c9b78f" />
      <path d="M246 196h116v7H246zM256 168h28v28h-28zM290 176h36v20h-36zM332 160h22v36h-22z" fill="#7a4420" /><path d="M246 262h116v7H246zM258 238h44v24h-44zM310 228h16v34h-16zM332 244h26v18h-26z" fill="#8a5126" />
      {/* the desk */}
      <path d="M96 336h212v11H96zM108 347h10v56h-10zM286 347h10v56h-10z" fill="#5b3216" /><path d="M96 336h212v3H96z" fill="#7a4420" />
      <path d="M168 286l10 44h72l10-44z" fill="#1b2147" /><path className="rh-screen" d="M177 293l7 31h60l7-31z" fill="#aee6ff" /><path d="M190 302h30M190 310h44" stroke="#31408f" strokeWidth="2.4" strokeLinecap="round" opacity=".55" /><path d="M158 330h112v6H158z" fill="#2a3166" />
      <path d="M276 316h16v20h-16z" fill="#d5dcec" /><path d="M276 322h16" stroke="#aab4d6" strokeWidth="2" /><path className="rh-steam" d="M281 311c-5-7 5-10 0-17M288 311c-5-7 5-10 0-17" fill="none" stroke="#fff3d6" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M118 336v-9h30v9z" fill="#31408f" /><path d="M118 327h30" stroke="#fff7e4" strokeWidth="2" />
      <path d="M176 404v-40c0-12 10-19 22-19h22c12 0 22 7 22 19v40h-10v-25h-46v25z" fill="#3a2110" />
      <path d="M42 404l5-36h34l5 36z" fill="#b5532c" /><path d="M64 368c-19-26-21-48-10-62 5 19 14 31 10 62zM64 368c17-21 31-29 41-21-14 2-27 9-41 21zM64 368c-2-31 8-52 24-60-2 21-10 37-24 60z" fill="#2f8f5b" />
      <path d="M318 404v-34h44v34zM328 370v-24h26v24z" fill="#a7743d" /><path d="M318 386h44M340 370v34" stroke="#84582a" strokeWidth="2" />
    </svg>
  );
}
