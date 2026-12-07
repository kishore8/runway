import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { operatorLine } from '@/lib/site';

export const metadata: Metadata = { title: 'About · Runway' };

export default function About() {
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>About Runway</h1>
        <p>
          In Runway you build a startup. You start the day you lose your job, with a laptop and one idea, and decide everything that follows: what to sell, what to
          charge, who to hire, when to raise money and when to say no. Every number adds up the way it would in a real company, and every choice costs something.
        </p>
        <p>
          It is built to teach as you play. Costs, salaries, taxes and funding rounds follow India today. Every story ends with what real founders learn from it, and
          the game reads how you play: your habits change what happens to you next, and it tells you why. About one founder in ten makes it to a sale or a listing.
        </p>
        <h2>Play with friends</h2>
        <p>
          Start a private league, share the code, and see who grows their company fastest each week. Play a season company where everyone shares one economy, or run one
          company with friends and vote on the hard calls.
        </p>
        <h2>Free to play</h2>
        <p>
          Runway is free.
        </p>
        <h2>Who makes it</h2>
        <p>{operatorLine()} It is an independent project, made in India.</p>
        <p>
          <Link className="btn" href="/play">
            Start playing
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
