'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import './home-experience.css';

const STORIES = [
  { id: 'laidoff', name: 'Laid off', start: 'You start with severance and a point to prove.' },
  { id: 'quit', name: 'Quit a good job', start: 'You start with savings and a promotion you walked away from.' },
  { id: 'student', name: 'Student founder', start: 'You start with little money and a side project that has real users.' },
  { id: 'heir', name: 'Family business', start: 'You start with family backing and an idea of your own.' },
  { id: 'returnee', name: 'Coming home', start: 'You start with savings from abroad and a market to relearn.' },
] as const;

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
  const story = STORIES.find((s) => s.id === origin) ?? STORIES[0];

  function begin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (launching) return;
    if (!founder.trim() || !company.trim()) { setError('Type your name and a company name to start.'); return; }
    setError('');
    setLaunching(true);
    const setup = { start: origin, sector, city, founder: founder.trim(), company: company.trim() };
    // The game consumes this once after sign-in. Keep player names out of URLs.
    try {
      localStorage.setItem('runway-home-setup', JSON.stringify({ ...setup, at: Date.now() }));
    } catch {
      setError('Allow site storage to carry your choices through sign-in.');
      setLaunching(false);
      return;
    }
    window.location.assign('/play?start=' + encodeURIComponent(origin));
  }

  const sign = company.trim() || 'FOR RENT';
  return (
    <main className="first-night">
  <div className="lane-art" aria-hidden="true">
   <svg viewBox="0 0 1672 941" width="1672" height="941">
    <image href="/runway/first-night.webp" width="1672" height="941"/>
    <text transform="translate(588 238) rotate(2.5)" textAnchor="middle" fill="#402215" fontSize={Math.min(55,338/Math.max(1,Array.from(sign).length))}>{sign}</text>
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
    <form onSubmit={begin}>
      <label>Your name
        <input autoComplete="given-name" placeholder="Founder name" maxLength={20} value={founder} onChange={e => setFounder(e.target.value)} required />
      </label>
      <label>Company name
        <input autoComplete="organization" placeholder="Name your company" maxLength={24} value={company} onChange={e => setCompany(e.target.value)} required />
      </label>
      <div className="lane-pair">
        <label>Industry
          <select value={sector} onChange={e => setSector(e.target.value)}>
            {BUSINESSES.map(([id, label]) => <option key={id} value={id}>{label[0].toUpperCase() + label.slice(1)}</option>)}
          </select>
        </label>
        <label>City
          <select value={city} onChange={e => setCity(e.target.value)}>
            {CITIES.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <label>How it started
        <select value={origin} onChange={e => setOrigin(e.target.value)} aria-describedby="origin-detail">
          {STORIES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <p className="lane-story" id="origin-detail" aria-live="polite">{story.start}</p>
      {error && <p role="alert">{error}</p>}
      <button className="lane-go" type="submit" disabled={launching}>
        {launching ? 'Opening…' : 'Start company'} <span aria-hidden="true">→</span>
      </button>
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
