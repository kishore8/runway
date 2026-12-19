'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import './home-experience.css';

const ORIGINS = [
  { id: 'laidoff', title: 'Laid off', detail: 'Severance. A point to prove.' },
  { id: 'quit', title: 'Quit a good job', detail: 'You walked away from a promotion.' },
  { id: 'student', title: 'Student founder', detail: 'A side project has real users.' },
  { id: 'heir', title: 'Family business', detail: 'Family backing. Your own idea.' },
  { id: 'returnee', title: 'Coming home', detail: 'Savings abroad. A market to relearn.' },
];

const BUSINESSES = [
  ['qcom', 'Quick commerce'], ['upi', 'Fintech'], ['saas', 'AI SaaS'], ['health', 'Healthtech'],
  ['edtech', 'Edtech'], ['food', 'Food delivery'], ['ev', 'Electric scooters'], ['skincare', 'Skincare'],
  ['chips', 'Snacks and chips'], ['coffee', 'Specialty coffee'], ['shoes', 'Footwear'],
  ['razor', 'Razors and grooming'], ['logistics', 'Logistics'], ['agri', 'Agritech'],
  ['prop', 'Proptech'], ['solar', 'Rooftop solar'],
] as const;

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];

export default function HomeExperience() {
  const [origin, setOrigin] = useState('');
  const [sector, setSector] = useState('qcom');
  const [city, setCity] = useState('Bengaluru');
  const [founder, setFounder] = useState('');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [launching, setLaunching] = useState(false);
  const businessName = BUSINESSES.find(([id]) => id === sector)?.[1] ?? 'Your business';

  function begin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!origin) { setError('Choose the story that brings you here.'); return; }
    if (!founder.trim() || !company.trim()) { setError('Add your name and give your company a name.'); return; }
    setError('');
    setLaunching(true);
    const setup = { start: origin, sector, city, founder: founder.trim(), company: company.trim() };
    // A new visitor signs in on the way to the game, and the address does not survive that trip:
    // leave the set-up in the browser too, so the game does not ask for it a second time.
    try { localStorage.setItem('runway-home-setup', JSON.stringify({ ...setup, at: Date.now() })); } catch { /* private mode: the address still carries it */ }
    const query = new URLSearchParams({ ...setup, launch: '1' });
    window.location.assign('/play?' + query.toString());
  }

  return (
    <main className="rh-home">
      <header className="rh-top">
        <Link className="rh-wordmark" href="/" aria-label="Runway home">
          <span className="rh-mark" aria-hidden="true" />RUNWAY
        </Link>
        <div className="rh-top-right">
          <span>INDIA · STARTUP STRATEGY</span>
          <Link href="/leaderboard">Hall of fame <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <div className="rh-layout">
        <section className="rh-story" aria-labelledby="rh-title">
          <p className="rh-kicker"><span /> THE FOUNDER'S GAME</p>
          <h1 id="rh-title">The next chapter<br /><em>is yours to build.</em></h1>
          <p className="rh-intro">One decision gets you started. Every decision after that shapes the company you become.</p>
          <div className="rh-proof" aria-label="Game features">
            <span><b>16</b> businesses</span><i />
            <span><b>6</b> launch cities</span><i />
            <span><b>1</b> company to build</span>
          </div>
          <div className="rh-scene-caption"><span className="rh-caption-rule" /><span>YOUR OFFICE IS WAITING</span></div>
        </section>

        <section className="rh-panel" aria-labelledby="rh-form-title">
          <div className="rh-panel-head">
            <div><p className="rh-eyebrow">YOUR FIRST DAY</p><h2 id="rh-form-title">Start a company</h2></div>
            <span className="rh-step">01 <i>/</i> 01</span>
          </div>

          <form onSubmit={begin}>
            <fieldset className="rh-fieldset">
              <legend>How does your story start?</legend>
              <div className="rh-origin-grid">
                {ORIGINS.map((item, index) => (
                  <button
                    className={'rh-origin' + (origin === item.id ? ' is-selected' : '')}
                    type="button" key={item.id} aria-pressed={origin === item.id}
                    onClick={() => { setOrigin(item.id); setError(''); }}
                  >
                    <span className="rh-origin-index">0{index + 1}</span>
                    <span className="rh-origin-copy"><b>{item.title}</b><small>{item.detail}</small></span>
                    <span className="rh-radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="rh-fields-two">
              <label className="rh-field">
                <span>What are you building?</span>
                <select value={sector} onChange={(e) => setSector(e.target.value)}>
                  {BUSINESSES.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
                </select>
              </label>
              <label className="rh-field">
                <span>Where will you start?</span>
                <select value={city} onChange={(e) => setCity(e.target.value)}>
                  {CITIES.map((name) => <option value={name} key={name}>{name}</option>)}
                </select>
                <small>More cities unlock as your founder level grows.</small>
              </label>
            </div>

            <div className="rh-fields-two rh-name-fields">
              <label className="rh-field">
                <span>Your name</span>
                <input type="text" value={founder} onChange={(e) => setFounder(e.target.value)}
                  placeholder="Founder name" maxLength={20} autoComplete="given-name" required />
              </label>
              <label className="rh-field">
                <span>Company name</span>
                <input type="text" value={company} onChange={(e) => setCompany(e.target.value)}
                  placeholder="Give it a name" maxLength={24} autoComplete="organization" required />
              </label>
            </div>

            <div className="rh-sign" aria-live="polite">
              <div className="rh-sign-top"><span>THE FIRST OFFICE</span><span>EST. 2026</span></div>
              <strong>{company.trim() || 'YOUR COMPANY'}</strong>
              <small>{city} <i>·</i> {businessName}</small>
            </div>

            {error && <p className="rh-error" role="alert">{error}</p>}
            <button className="rh-launch" type="submit" disabled={launching}>
              {launching ? 'Opening your office…' : 'Start your company'}<span aria-hidden="true">↗</span>
            </button>
            <p className="rh-footnote">Free to play <i>·</i> No download <i>·</i> Your decisions matter</p>
          </form>
        </section>
      </div>

      <footer className="rh-bottom">
        <span>RUNWAY <i>—</i> BUILD SOMETHING THAT LASTS.</span>
        <nav aria-label="Legal"><Link href="/about">About</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
      </footer>
    </main>
  );
}
