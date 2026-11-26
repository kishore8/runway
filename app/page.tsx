import Link from 'next/link';

const FEATURES = [
  ['A real story', '11 chapters from the pink slip to the IPO bell, with Priya, Amma, a mentor angel, a rival founder and a VC who remember your choices.'],
  ['Learn how India works', 'DSC, SPICe+, GST, FSSAI, trademarks, EPF and ESI: the actual portals, documents, costs and penalties.'],
  ['10 businesses, 16 cities', 'Quick commerce to masala chips, Bengaluru to Bhubaneswar. Every city has its own costs, customers, language and state support.'],
  ['Claude as game master', 'Events react to your decisions, and you can type your own moves. Claude decides how they play out.'],
  ['Money that adds up', 'Monthly P&L, MoM and YoY growth, GST, income tax at year end, dilution with every round.'],
  ['A living 3D campus', 'Build, hire, fend off cashback raids, expand city by city, and ring the bell.'],
];

export default function Home() {
  return (
    <main className="site">
      <section className="hero2">
        <span className="tag pend">Free to play in your browser</span>
        <h1>Pink Slip to IPO</h1>
        <p>
          9:02 am: a 15-minute invite called &ldquo;Quick sync&rdquo;. By 9:17 your badge stops working. You have ₹10 lakh, a laptop and one idea. Build an Indian startup
          all the way to the stock exchange.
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
