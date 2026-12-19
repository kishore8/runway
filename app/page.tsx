import { INDIA_ONLY_STARTS } from '@/lib/engine/countries/meta';
import SiteFooter from '@/app/site-footer';
import Link from 'next/link';
import { LiveBoard, RunwayPath, FirstCall } from '@/app/landing-live';
import { ORIGINS } from '@/lib/engine/origins';

/* every way in, with the same words the game uses; each one opens the set-up with that start picked */
const STARTS = ['student', 'quit', 'laidoff', 'heir', 'returnee'].map((k) => ({ k, n: ORIGINS[k].n as string, d: ORIGINS[k].d as string }));

const STOPS = [
  { icon: '📦', t: 'The start', d: 'Your savings, a laptop, one idea' },
  { icon: '🏠', t: 'The home office', d: 'First customer, first filing' },
  { icon: '🏗️', t: 'The campus', d: 'Build it, hire, keep customers happy' },
  { icon: '🏁', t: 'Your ending', d: 'List it, sell it, lead your market or run it for good' },
  { icon: '🌍', t: 'The empire', d: INDIA_ONLY_STARTS ? 'Back other founders and pass the company on' : 'Go abroad, invest, pass it on' },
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
  INDIA_ONLY_STARTS ? 'Register your company and file GST returns' : 'File the paperwork each country asks for',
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
      <main className="lp noir-home">
      <section className="rw-title" aria-labelledby="game-title">
        <div className="rw-drizzle" aria-hidden="true" />
        <div className="title-lockup">
          <h1 id="game-title" aria-label="Runway">
            <svg viewBox="0 0 425 96" aria-hidden="true" fill="currentColor">
              <g transform="translate(18 3) skewX(-10)" fillRule="evenodd">
                <path d="M0 90V0H43Q58 0 58 16V41Q58 52 47 55L61 90H38L26 58H22V90ZM22 18V41H33Q37 41 37 37V22Q37 18 33 18Z"/>
                <path d="M66 0H88V68Q88 73 93 73H98Q103 73 103 68V0H125V71Q125 90 107 90H84Q66 90 66 71Z"/>
                <path d="M134 90V0H155L176 48V0H196V90H175L154 42V90Z"/>
                <path d="M202 0H224L230 56L240 0H258L268 56L274 0H296L281 90H258L249 46L240 90H217Z"/>
                <path d="M288 90L308 0H337L357 90H334L332 75H312L310 90ZM315 57H329L322 19Z"/>
                <path d="M343 0H367L378 34L389 0H412L389 56V90H367V56Z"/>
              </g>
            </svg>
          </h1>
          <p>A startup strategy game set in India</p>
          <nav aria-label="Game menu">
            <Link className="title-play" href="/play">Play <span aria-hidden="true">↗</span></Link>
            <Link href="#call-h">Try a decision</Link>
            <Link href="/leaderboard">Hall of fame</Link>
          </nav>
        </div>
        <footer><a href="#starts-h">Choose a backstory ↓</a><span>Bengaluru &nbsp; / &nbsp; Karnataka</span></footer>
      </section>

      <section className="lp-starts" aria-labelledby="starts-h">
        <h2 id="starts-h">How did you get here?</h2>
        <p className="lp-note2">Pick a backstory to set your savings and meet the people who know you best.</p>
        <ul className="lp-startlist">
          {STARTS.map((s) => (
            <li key={s.k}>
              <Link href={`/play?start=${s.k}`}>
                <b>{s.n}</b>
                <span>{s.d}</span>
                <i>Start here</i>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-run" aria-labelledby="run-h">
        <h2 id="run-h">Your runway</h2>
        <RunwayPath stops={STOPS} />
      </section>

      <FirstCall />

      {!INDIA_ONLY_STARTS && <section className="lp-where" aria-labelledby="where-h">
        <h2 id="where-h">Choose your market</h2>
        <p className="lp-note2">Each country has its own taxes, investors, filings and stock exchange.</p>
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
      </section>}

      <div className="noir-briefing">
      <LiveBoard />
      <section className="lp-do" aria-labelledby="do-h">
        <h2 id="do-h">What you&apos;ll do</h2>
        <ul className="lp-chips">
          {DO.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </section>

      </div>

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
