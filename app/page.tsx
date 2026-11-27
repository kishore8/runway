import SiteHeader from '@/app/site-header';
import Link from 'next/link';

const STOPS = [
  { icon: '📦', t: 'The pink slip', d: 'A box, a laptop, one idea' },
  { icon: '🏠', t: 'The home office', d: 'First customer, first filing' },
  { icon: '🏗️', t: 'The campus', d: 'Build it, hire, fight raids' },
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
  'File the real paperwork',
  'Hire your team',
  'Build a 3D campus',
  'Fight cashback raids',
  'Beat your quarterly numbers',
  'Fend off activists',
  'Back other founders',
  'Hand it to your kids',
  'Type your own move to the AI',
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="lp">
      <section className="lp-hero">
        <div className="lp-copy">
          <h1>
            Laid off at 9:17.
            <br />
            Founder by Friday.
          </h1>
          <p className="lp-sub">A story game about building a company from nothing, with real rules, real money and a lot of bad Mondays.</p>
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

        <div className="lp-phone" aria-label="A phone lock screen: a meeting invite arrives at 9:02, badge access is revoked at 9:17, and a prompt says start your company">
          <div className="lp-screen">
            <div className="lp-clock" aria-hidden="true">
              <span className="t1">9:02</span>
              <span className="t2">9:17</span>
            </div>
            <div className="lp-date" aria-hidden="true">Monday</div>
            <div className="lp-note n1" aria-hidden="true">
              <b>Quick sync</b>
              <span>HR invited you · 15 min</span>
            </div>
            <div className="lp-note n2" aria-hidden="true">
              <b>Badge access revoked</b>
              <span>Building security</span>
            </div>
            <div className="lp-note n3" aria-hidden="true">
              <b>Start your company?</b>
              <span>You have your severance and a laptop</span>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-run" aria-labelledby="run-h">
        <h2 id="run-h">Your runway</h2>
        <ol className="lp-strip">
          {STOPS.map((s, i) => (
            <li key={s.t}>
              <span className="lp-coin" aria-hidden="true">
                {i + 1}
              </span>
              <b>{s.t}</b>
              <span>{s.d}</span>
            </li>
          ))}
          <li className="lp-plane" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="#ffb020"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 00-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" /></svg>
          </li>
        </ol>
      </section>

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

      <footer className="foot">
        A game, simplified for play. It is not legal, tax or investment advice: check official sources or a professional before you file anything for real. ·{' '}
        <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
      </footer>
    </main>
      </>
  );
}
