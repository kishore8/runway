import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { PACKS, rupees } from '@/lib/payments/packs';
import { SALES_ON } from '@/lib/site';

export const metadata: Metadata = { title: 'Pricing · Runway' };

export default function Pricing() {
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>Pricing</h1>
        <p>
          <b>Runway is free to play.</b> You can play the whole story, raise money, expand to new cities and compete in leagues without paying. {SALES_ON ? 'Optional gem packs give you extras.' : 'Gems for extras are earned by playing.'}
        </p>

        {SALES_ON ? (
          <>
        <h2>Gem packs</h2>
        <table className="hof">
          <thead>
            <tr>
              <th>Pack</th>
              <th className="num">Gems</th>
              <th className="num">Price</th>
            </tr>
          </thead>
          <tbody>
            {PACKS.map((p) => (
              <tr key={p.sku}>
                <td>{p.label}</td>
                <td className="num">{p.gems}</td>
                <td className="num">{rupees(p.paise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">One-time purchases, not subscriptions. Prices are in Indian rupees and include applicable taxes. Paid securely through Razorpay (UPI, cards, net banking, wallets).</p>

          </>
        ) : (
          <>
            <h2>Gem packs</h2>
            <p>Gem packs are not on sale yet. Everything in the game can be played for free, and gems can be earned from daily missions.</p>
          </>
        )}

        <h2>What gems are for</h2>
        <ul>
          <li>Campus skins that change how your headquarters looks.</li>
          <li>Extra wildcards: typed moves the game&apos;s AI judges.</li>
        </ul>
        <p>
          Gems can also be earned free from daily missions. They have no cash value and can&apos;t be withdrawn or exchanged for money. See{' '}
          <Link href="/refunds">refunds and delivery</Link> and our <Link href="/terms">terms</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
