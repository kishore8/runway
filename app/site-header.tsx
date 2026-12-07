import Link from 'next/link';

/* Top bar for the pages outside the game: logo home, hall of fame, play. */
export default function SiteHeader() {
  return (
    <header className="site-top">
      <Link href="/" className="site-logo" aria-label="Runway home">
        Runway
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link href="/leaderboard">Hall of fame</Link>
        <Link className="btn sm" href="/play">
          Play
        </Link>
      </nav>
    </header>
  );
}
