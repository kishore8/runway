import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { Scene } from '@/components/v2/Scene';
import './home.css';

const WHY = [
  { t: 'A story that remembers', d: 'Your co-founder, your first hire, your rival and your mother all remember what you did months ago. Promises come back. So do shortcuts.' },
  { t: 'A game that reads you', d: 'Every choice teaches the game how you run a company. Run close to the edge on cash and money trouble finds you. It tells you why.' },
  { t: 'Numbers that add up', d: 'Indian salaries, rent, GST, customer costs and churn. Angels to Series C, term sheets, dilution, sales and listings.' },
];
const STEPS = [
  ['Start from your savings', 'Laid off, fresh out of college or back from abroad. Build the first version at home.'],
  ['Launch and find customers', 'Set a price, spend on marketing, hire, and keep the people who pay you happy.'],
  ['Raise, or don\'t', 'Pitch angels and funds when the numbers say yes. Every rupee you take costs a slice of the company.'],
  ['Sell or list', 'About one founder in ten gets a real exit. Most learn something and start again.'],
];

export default function Home() {
  return (
    <>
      <Scene />
      <div className="home">
        <SiteHeader />
        <main>
          <section className="hero">
            <h1>Build a startup.<br />Live to tell it.</h1>
            <p>A strategy game about founding a company in India: from your savings to a sale or a listing, one month at a time. About one founder in ten makes it.</p>
            <div className="row">
              <Link className="btn big" href="/play">Start your company</Link>
              <Link className="btn alt" href="/leaderboard">Best exits</Link>
            </div>
            <p className="free">Free, in your browser, on any phone.</p>
          </section>

          <section className="why">
            {WHY.map((w) => (
              <article key={w.t}><h2>{w.t}</h2><p>{w.d}</p></article>
            ))}
          </section>

          <section className="steps">
            <h2>How a company goes</h2>
            <ol>
              {STEPS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
            </ol>
          </section>

          <section className="together">
            <h2>Play with friends</h2>
            <p>Start a league and race your friends week by week. Run a season company where everyone shares one economy, or build one company together and vote on the hard calls.</p>
            <Link className="btn" href="/play">Play now</Link>
          </section>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
