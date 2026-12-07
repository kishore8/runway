import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import Link from 'next/link';
import { board } from '@/lib/game2/social';

export const revalidate = 300;
export const metadata = { title: 'Best exits · Runway' };

const cr = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(n >= 1e8 ? 0 : 1)} crore` : `₹${Math.round(n / 1e5)} lakh`);

/** The best exits of the last 90 days: founders who sold or listed, and what they took home. */
export default async function Leaderboard() {
  const rows = await board().catch(() => []);
  return (
    <>
      <SiteHeader />
      <main className="site">
        <div className="legal">
          <h1>Best exits</h1>
          <p className="muted">Founders who sold their company or listed it in the last 90 days, by what they took home.</p>
          {rows.length === 0 ? <p>Nobody has sold or listed yet. It could be you.</p> : (
            <div className="scroll">
              <table className="pl">
                <thead><tr><th>#</th><th>Founder</th><th>Company</th><th>Exit</th><th className="num">Took home</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}><td>{i + 1}</td><td>{r.name}</td><td>{r.company}</td><td>{r.ending === 'ipo' ? 'Listed' : 'Sold'} after {r.months} months</td><td className="num">{cr(r.payout)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="row"><Link className="btn" href="/play">Start your company</Link></div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
