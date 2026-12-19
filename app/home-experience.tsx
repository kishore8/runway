'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import './home-experience.css';

/* The home page is one screen: a garage at night with the lights on, and a notebook page that starts the company.
   The page has one sentence to fill in. The signboard above the shutter is painted with the company's name as it
   is typed, and its lamps come on. The headline follows the story the founder picks. */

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

const FONTS = 'https://fonts.googleapis.com/css2?family=Anek+Latin:wdth,wght@75..125,400..800&family=Kalam:wght@400;700&display=swap';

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
    window.setTimeout(() => window.location.assign('/play?' + query.toString()), still ? 0 : 520);
  }

  const business = BUSINESSES.find(([id]) => id === sector)?.[1] ?? '';
  return (
    <main className={'rh-home' + (launching ? ' is-launching' : '')}>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <header className="rh-top">
        <Link className="rh-wordmark" href="/" aria-label="Runway home">Runway</Link>
        <Link className="rh-hof" href="/leaderboard">Hall of fame</Link>
      </header>

      <div className="rh-layout">
        <section className="rh-lede" aria-labelledby="rh-title">
          <h1 id="rh-title"><span key={story.id} className="rh-monday">{story.monday}</span> <span className="rh-friday">Founder by Friday.</span></h1>
        </section>
        <p className="rh-pitch">Build an Indian startup from a rented garage to the listing bell. Sixteen kinds of business, six cities, and every decision is yours.</p>

        <Garage company={company.trim()} line={business ? business.charAt(0).toUpperCase() + business.slice(1) + ', ' + city : city} />

        <form className="rh-page" onSubmit={begin} aria-label="Start a company">
          {launching && <b className="rh-stamp">Incorporated</b>}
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

      <footer className="rh-bottom">
        <nav aria-label="About Runway"><Link href="/about">About</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
      </footer>
    </main>
  );
}

/* The garage, drawn: shutter up, a desk and a laptop inside, a string of bulbs, the metro going past behind.
   Everything that moves is in the stylesheet, and stops for visitors who ask for less motion. */
const BULBS = [[322, 243, 'a'], [362, 251, 'b'], [404, 256, 'c'], [447, 259, 'a'], [490, 260, 'd'], [533, 259, 'b'], [576, 256, 'c'], [618, 251, 'a'], [658, 243, 'd']] as const;
const WINDOWS = [[52, 168], [70, 168], [52, 190], [88, 212], [70, 234], [146, 150], [164, 172], [146, 194], [182, 216], [770, 176], [790, 198], [770, 220], [808, 176], [846, 160], [864, 204], [846, 226]] as const;

function Garage({ company, line }: { company: string; line: string }) {
  const size = company.length <= 9 ? 46 : company.length <= 14 ? 36 : company.length <= 19 ? 28 : 22;
  return (
    <div className={'rh-garage' + (company ? ' is-named' : '')} aria-hidden="true">
      <svg viewBox="0 0 900 520" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="rh-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd98f" /><stop offset=".7" stopColor="#f0a04a" /><stop offset="1" stopColor="#b9692a" /></linearGradient>
          <radialGradient id="rh-glow"><stop offset="0" stopColor="#fff3c9" stopOpacity=".95" /><stop offset=".35" stopColor="#ffd27a" stopOpacity=".45" /><stop offset="1" stopColor="#ffb648" stopOpacity="0" /></radialGradient>
          <linearGradient id="rh-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc56b" stopOpacity=".5" /><stop offset="1" stopColor="#ffc56b" stopOpacity="0" /></linearGradient>
          <linearGradient id="rh-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1c4" stopOpacity=".75" /><stop offset="1" stopColor="#fff1c4" stopOpacity="0" /></linearGradient>
        </defs>

        {/* the city behind: towers with a few lit windows, and the metro on its viaduct */}
        <g className="rh-city">
          <path d="M30 430V150h80v280zM126 430V132h76v298zM750 430V158h74v272zM832 430V140h60v290z" fill="#131b45" />
          {WINDOWS.map(([x, y], i) => <rect key={i} x={x} y={y} width="9" height="11" fill="#ffd27a" opacity={i % 3 ? 0.5 : 0.85} />)}
          <path d="M0 300h900v12H0zM90 312h14v118H90zM800 312h14v118h-14z" fill="#18214f" />
          <g className="rh-metro">
            <rect x="0" y="276" width="250" height="24" rx="7" fill="#7a5cf0" />
            <path d="M12 282h34v10H12zM54 282h34v10H54zM96 282h34v10H96zM138 282h34v10h-34zM180 282h34v10h-34z" fill="#ffe7a8" />
            <path d="M0 296h250v4H0z" fill="#4b37a8" />
          </g>
        </g>

        {/* the row of shops: neighbours shut for the night, yours open */}
        <path d="M40 430V214h196v216zM744 430V230h126v200z" fill="#161e4a" />
        <path d="M58 248h160v182H58zM760 262h94v168h-94z" fill="#1d2759" />
        <path d="M58 262h160M58 280h160M58 298h160M58 316h160M58 334h160M58 352h160M58 370h160M58 388h160M58 406h160M760 278h94M760 296h94M760 314h94M760 332h94M760 350h94M760 368h94M760 386h94M760 404h94" stroke="#141b45" strokeWidth="3" />
        <path d="M236 430V104h508v326z" fill="#1c2553" />
        <path d="M236 104h508v14H236z" fill="#2a3570" />

        {/* the signboard: bare until the company has a name, then painted and lit */}
        <g className="rh-sign">
          <path className="rh-cone" d="M352 132l-46 82h132l-30-82zM548 132l-30 82h132l-46-82z" fill="url(#rh-cone)" />
          <rect x="282" y="134" width="416" height="78" rx="4" className="rh-board" />
          <rect x="290" y="142" width="400" height="62" rx="2" fill="none" className="rh-board-line" strokeWidth="2" />
          <text x="490" y={company ? 178 : 181} textAnchor="middle" dominantBaseline="middle" fontSize={company ? size : 26} className="rh-sign-name">{company || 'Your company'}</text>
          {company && <text x="490" y="199" textAnchor="middle" fontSize="11" className="rh-sign-line">{line}</text>}
          <path d="M352 118v10M548 118v10" stroke="#0e1433" strokeWidth="4" />
          <path d="M338 126h28l6 8h-40zM534 126h28l6 8h-40z" fill="#0e1433" />
        </g>

        {/* inside */}
        <path d="M296 222h388v14H296z" fill="#2f3b78" /><path d="M296 227h388M296 232h388" stroke="#222c63" strokeWidth="2" />
        <rect x="300" y="236" width="380" height="194" fill="url(#rh-in)" />
        <path d="M300 398h380v32H300z" fill="#8a4f24" opacity=".85" />
        <rect x="326" y="262" width="118" height="78" rx="3" fill="#fff6e2" /><path d="M338 280h52M338 294h74M338 308h40M398 326l16-18 12 8 12-22" fill="none" stroke="#31408f" strokeWidth="3" strokeLinecap="round" />
        <path d="M566 286h96v6h-96zM574 264h22v22h-22zM602 270h30v16h-30zM638 258h18v28h-18z" fill="#7a4420" />
        <circle className="rh-halo" cx="490" cy="282" r="92" fill="url(#rh-glow)" />
        <path d="M490 236v36" stroke="#3a2412" strokeWidth="2" /><circle cx="490" cy="278" r="8" fill="#fff6d6" />
        <path d="M432 372h214v10H432zM442 382h8v48h-8zM628 382h8v48h-8z" fill="#5b3216" />
        <g className="rh-laptop"><path d="M512 332l8 34h66l8-34z" fill="#1b2147" /><path className="rh-screen" d="M519 337l6 25h56l6-25z" fill="#aee6ff" /><path d="M504 366h98v6h-98z" fill="#2a3166" /></g>
        <path d="M614 356h14v16h-14z" fill="#cfd6e6" /><path className="rh-steam" d="M619 352c-4-6 4-8 0-14M625 352c-4-6 4-8 0-14" fill="none" stroke="#fff3d6" strokeWidth="2" strokeLinecap="round" />
        <path d="M478 430v-34c0-10 8-16 18-16h18c10 0 18 6 18 16v34h-8v-22h-38v22z" fill="#3a2110" />
        <path d="M330 430l4-30h28l4 30z" fill="#b5532c" /><path d="M348 400c-16-22-18-40-8-52 4 16 12 26 8 52zM348 400c14-18 26-24 34-18-12 2-22 8-34 18zM348 400c-2-26 6-44 20-50-2 18-8 30-20 50z" fill="#2f8f5b" />
        <path d="M640 430v-28h34v28zM648 402v-20h22v20z" fill="#a7743d" /><path d="M640 414h34M657 402v28" stroke="#84582a" strokeWidth="2" />

        {/* the string of bulbs across the opening */}
        <path d="M300 238q190 44 380 0" fill="none" stroke="#2a1a0c" strokeWidth="2" />
        {BULBS.map(([x, y, k], i) => <circle key={i} cx={x} cy={y} r="5.5" className={'rh-bulb rh-bulb-' + k} style={{ animationDelay: (i * 0.37).toFixed(2) + 's' }} />)}

        {/* the street: wet road and the light falling out of the garage */}
        <path d="M0 430h900v90H0z" fill="#0a1029" />
        <path className="rh-spill" d="M300 430h380l92 90H208z" fill="url(#rh-spill)" />
        <path d="M60 462h70M170 486h110M640 470h90M760 494h100M30 502h60" stroke="#27336e" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      </svg>
      <i className="rh-rain" />
    </div>
  );
}
