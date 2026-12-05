import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { operatorLine } from '@/lib/site';
import { SALES_ON } from '@/lib/site';

export const metadata: Metadata = { title: 'About · Runway' };

export default function About() {
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>About Runway</h1>
        <p>
          Runway is a story game about building a startup. You start the day you lose your job, with a laptop and one idea, and decide everything that follows: what to sell, what to
          charge, who to hire, when to raise money and when to say no. Every number adds up the way it would in a real company, and every choice costs something.
        </p>
        <p>
          It is built to teach as you play. You file the same kinds of registrations your country really asks for, read your own books, negotiate with investors and buyers, and see why most startups run
          out of cash. Runway covers India, the United States, the United Kingdom, Singapore, the UAE and Nigeria, each with its own rules, taxes and funding stages.
        </p>
        <h2>Play with friends</h2>
        <p>
          Start a private league, share the code, and see who grows their company fastest each week. City leagues, seasons and a hall of fame show how you rank against every
          founder playing.
        </p>
        <h2>Free to play</h2>
        <p>
          Runway is free.{SALES_ON ? <> Optional <Link href="/pricing">gem packs</Link> pay for the servers and the AI that powers your team&apos;s advice.</> : null}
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
