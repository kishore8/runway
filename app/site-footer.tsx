import Link from 'next/link';
import { SITE } from '@/lib/site';

/* Footer for the pages outside the game: every policy page one click away (Google and Razorpay look for these). */
export default function SiteFooter() {
  return (
    <footer className="foot site-foot">
      <nav aria-label="About Runway">
        <Link href="/about">About</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/refunds">Refunds and delivery</Link>
      </nav>
      <p>
        © 2026 {SITE.operator || SITE.name} · <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
      </p>
    </footer>
  );
}
