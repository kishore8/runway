import { INDIA_ONLY_STARTS } from '@/lib/engine/countries/meta';
import SiteHeader from '@/app/site-header';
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
      <SiteHeader />
      <main className="lp noir-home">
      <section className="lp-hero">
        {/* the city, not one face: players choose their own co-founder, so the hero should not look like the player */}
        <div className="lp-city" aria-hidden="true" />
        <div className="lp-copy">
          <p className="noir-kicker">A startup strategy game</p>
          <h1>One idea.<br /><em>One runway.</em></h1>
          <p className="lp-sub">{INDIA_ONLY_STARTS && 'Build an Indian startup. '}Your first hire wants equity. Your biggest rival wants your team. Build something that lasts before the cash runs out: list it, sell it for a fortune, lead your market, or run it for good.</p>
          <div className="row">
            <Link className="btn lp-go" href="/play">
              Play Runway
            </Link>
            <Link className="btn alt" href="#call-h">
              Try a decision
            </Link>
          </div>
          <p className="lp-free">Free to play in your browser</p>
        </div>


      </section>

      <section className="lp-starts" aria-labelledby="starts-h">
        <h2 id="starts-h">Where does your story start?</h2>
        <p className="lp-note2">Your start decides your savings, your first chapter and who doubts you. Pick one to begin there.</p>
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
