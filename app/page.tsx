import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import Link from 'next/link';
import { LiveBoard, RunwayPath, FirstCall } from '@/app/landing-live';

const STOPS = [
  { icon: '📦', t: 'The start', d: 'Your savings, a laptop, one idea' },
  { icon: '🏠', t: 'The home office', d: 'First customer, first filing' },
  { icon: '🏗️', t: 'The campus', d: 'Build it, hire, keep customers happy' },
  { icon: '🔔', t: 'The bell', d: 'Raise rounds, go public' },
  { icon: '🌍', t: 'The empire', d: 'Go abroad, invest, pass it on' },
];

const COUNTRIES = [
  { sym: '₹', flag: '🇮🇳', name: 'India', eg: 'Quick commerce in Bengaluru' },
  { sym: '$', flag: '🇺🇸', name: 'United States', eg: 'An AI copilot in Austin' },
  { sym: '£', flag: '🇬🇧', name: 'United Kingdom', eg: 'A neobank in London' },
  { sym: 'S$', flag: '🇸🇬', name: 'Singapore', eg: 'Cross-border payments' },
  { sym: 'AED', flag: '🇦🇪', name: 'UAE', eg: 'Proptech in Dubai' },
  { sym: '₦', flag: '🇳🇬', name: 'Nigeria', eg: 'Solar power in Lagos' },
];

const DO = [
  'Pitch investors',
  'File the paperwork each country asks for',
  'Hire your team',
  'Build a 3D campus',
  'Fight off rivals',
  'Beat your quarterly numbers',
  'Fend off activists',
  'Back other founders',
  'Fail, learn, and start again',
  'Type your own move to the AI',
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="lp">
      <section className="lp-hero">
        <div className="lp-copy">
          <h1>Every founder starts somewhere.</h1>
          <p className="lp-sub">Pick who you were and where you build. Then run a company month by month: the registrations that country actually asks for, a budget that has to add up, and investors who remember what you promised. About one in ten make it to a listing.</p>
          <div className="row">
            <Link className="btn lp-go" href="/play">
              Start playing
            </Link>
            <Link className="btn alt" href="/leaderboard">
              Hall of fame
            </Link>
          </div>
          <p className="lp-free">Free, in your browser. No download.</p>
        </div>

        <LiveBoard />
      </section>

      <section className="lp-run" aria-labelledby="run-h">
        <h2 id="run-h">Your runway</h2>
        <RunwayPath stops={STOPS} />
      </section>

      <FirstCall />

      <section className="lp-where" aria-labelledby="where-h">
        <h2 id="where-h">Pick where you build</h2>
        <p className="lp-note2">Each country plays by its own rules: its own filings, taxes, investors and stock exchange.</p>
        <ul className="lp-coins">
          {COUNTRIES.map((c) => (
            <li key={c.name}>
              <span className="lp-sym">{c.sym}</span>
              <b>
                {c.flag} {c.name}
              </b>
              <span>{c.eg}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-do" aria-labelledby="do-h">
        <h2 id="do-h">What you&apos;ll do</h2>
        <ul className="lp-chips">
          {DO.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </section>

      <section className="lp-end">
        <h2>How long is your runway?</h2>
        <Link className="btn lp-go" href="/play">
          Start playing
        </Link>
      </section>

      <p className="muted small">A game, simplified for play. It is not legal, tax or investment advice: check official sources or a professional before you file anything for real.</p>
    </main>
      <SiteFooter />
      </>
  );
}
