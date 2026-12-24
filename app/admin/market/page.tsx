import { notFound } from 'next/navigation';
import SiteHeader from '@/app/site-header';
import { requireAdmin } from '@/lib/game/admin';
import { SECTORS } from '@/lib/engine/core';
import MarketDesk from './desk';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Market news · Runway', robots: { index: false } };

/* Send a price rise, a price fall or a change in demand to every company in a trade. Only for emails in ADMIN_EMAILS. */
export default async function Market() {
  if (!(await requireAdmin())) notFound();
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ maxWidth: 760, margin: '0 auto', padding: 16 }}>
        <h1>Market news</h1>
        <p className="muted">Every campus company in the trades you pick meets this once, as a decision. What they can do about it depends on their cash, size and runway.</p>
        <MarketDesk sectors={SECTORS.filter((s: any) => !s.hidden).map((s: any) => ({ id: s.id, name: s.name }))} />
      </main>
    </>
  );
}
