import { INDIA_ONLY_STARTS } from '@/lib/engine/countries/meta';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './theme-v4.css';
import './ui-system.css';
import './monsoon.css';
import './phone-hud.css';
import './decide.css';
import './turf.css';
import './fortnight.css';
import VisitBeacon from './visit-beacon';
import { ADS_ENABLED } from '@/lib/ads-config';

// The public address (runwaygame.app). Link previews, the sitemap and sign-in redirects are built from it.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://runwaygame.app';
// Google AdSense account id (ca-pub-…). Adds the site-ownership tag AdSense asks for during review.
const ADSENSE = ADS_ENABLED ? (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').trim() : '';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  alternates: { canonical: '/' },
  title: 'Runway',
  description: INDIA_ONLY_STARTS
    ? 'Build an Indian startup, hire your team, negotiate with investors and take your company from a home office to an IPO on the NSE or BSE.'
    : 'Every founder starts somewhere. Pick your background and build a startup in India, the US, the UK, Singapore, the UAE or Nigeria, from a home office to a stock market listing, and learn the real registrations, taxes and fundraising along the way.',
  openGraph: { title: 'Runway', description: 'Every founder starts somewhere. About one in ten make it.', url: '/', siteName: 'Runway', type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Runway', description: 'Every founder starts somewhere.' },
  ...(ADSENSE ? { other: { 'google-adsense-account': ADSENSE } } : {}),
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0b0e11' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Atkinson+Hyperlegible+Next:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <VisitBeacon />
      </body>
    </html>
  );
}
