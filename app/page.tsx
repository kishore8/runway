import Link from 'next/link';

const FEATURES = [
  ['A real story', 'Chapters from the pink slip to the IPO bell and beyond, with Priya, Amma, a mentor angel, a rival founder and a VC who remember your choices.'],
  ['Learn how business really works', 'Play in India, the United States, the United Kingdom, Singapore, the UAE or Nigeria, each with its own registrations, taxes, investors and stock exchange.'],
  ['10 businesses, 16 cities', 'Quick commerce to snack brands, Bengaluru to Brooklyn to Lagos. Every city has its own costs, customers, language and state support.'],
  ['An AI game master', 'Events react to your city and your decisions. Play Wildcards: type your own move and see how it plays out.'],
  ['Money that adds up', 'Monthly P&L, MoM and YoY growth, sales tax or GST, income tax at year end, dilution with every round.'],
  ['A living 3D world', 'Build your campus, buy land, open branch offices on each city map, fend off cashback raids, and ring the bell.'],
  ['Live with other founders', 'A live news ticker, city leagues, daily missions and crowded markets: the more founders in your city and sector, the tougher it gets.'],
];

export default function Home() {
  return (
    <main className="site">
      <section className="hero2">
        <span className="tag pend">Free to play in your browser</span>
        <h1>Runway</h1>
        <p className="lead"><b>How long is yours?</b></p>
        <p>
          9:02 am: a 15-minute invite called &ldquo;Quick sync&rdquo;. By 9:17 your badge stops working. You have your severance, a laptop and one idea. Stretch every
          dollar, pound or rupee, raise your rounds, outlast your rivals and build a business empire.
        </p>
        <div className="row">
          <Link className="btn" href="/play">
            Start playing
          </Link>
          <Link className="btn alt" href="/leaderboard">
            Hall of fame
          </Link>
        </div>
      </section>
      <section className="feat">
        {FEATURES.map(([t, d]) => (
          <div className="panel" key={t}>
            <h3>{t}</h3>
            <p className="muted">{d}</p>
          </div>
        ))}
      </section>
      <footer className="foot">
        A game, simplified for play. It is not legal, tax or investment advice: check official portals or a CA before you file anything for real. ·{' '}
        <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
      </footer>
    </main>
  );
}
