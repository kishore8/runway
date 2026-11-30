import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { SITE } from '@/lib/site';

export const metadata: Metadata = { title: 'Refunds, cancellation and delivery · Runway' };

export default function Refunds() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>Refunds, cancellation and delivery</h1>
        <p className="muted">Last updated: {SITE.updated}</p>

        <h2>Delivery (shipping)</h2>
        <p>
          Everything we sell is digital: gem packs for the Runway game. Nothing is shipped. Gems are added to your account within a few seconds of a successful payment, and you
          see them in the Shop. If they haven&apos;t arrived within 30 minutes, write to {mail} with your Razorpay payment ID and we&apos;ll add them within 1 business day.
        </p>

        <h2>Cancellation</h2>
        <p>You can cancel any time before you pay by closing the payment window; you won&apos;t be charged. Gem packs are one-time purchases, not subscriptions, so there is nothing to renew or cancel later.</p>

        <h2>Refunds</h2>
        <p>Because gems are delivered instantly, purchases are generally final. We do refund in full when:</p>
        <ul>
          <li>you were charged but didn&apos;t receive your gems, and we can&apos;t deliver them;</li>
          <li>you were charged twice for the same order;</li>
          <li>you ask within 7 days of buying and haven&apos;t spent any of the gems from that pack;</li>
          <li>we close the game or your account without a clear breach of our <Link href="/terms">terms</Link> (unused purchased gems are refunded).</li>
        </ul>
        <p>
          To ask for a refund, write to {mail} with the email you play with and the Razorpay payment ID (it&apos;s in your payment receipt). We reply within 2 business days. Approved
          refunds go back to the original payment method through Razorpay within 5 to 7 business days. When a pack is refunded, its gems are removed from your account.
        </p>

        <h2>Failed or pending payments</h2>
        <p>If money left your account but the payment failed, Razorpay or your bank returns it automatically, usually within 5 to 7 business days. If it doesn&apos;t, write to us and we&apos;ll chase it.</p>
      </main>
      <SiteFooter />
    </>
  );
}
