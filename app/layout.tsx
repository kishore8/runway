import type { Metadata, Viewport } from 'next';
import './globals.css';
import VisitBeacon from './visit-beacon';

// The public address (runwaygame.app). Link previews, the sitemap and sign-in redirects are built from it.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://runwaygame.app';
// Google AdSense account id (ca-pub-…). Adds the site-ownership tag AdSense asks for during review.
const ADSENSE = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  alternates: { canonical: '/' },
  title: 'Runway: a startup story game',
  description:
    'Laid off on Monday, founder by Friday. Build a startup in India, the US, the UK, Singapore, the UAE or Nigeria, from a home office to a stock market listing, and learn the real registrations, taxes and fundraising along the way.',
  openGraph: { title: 'Runway', description: 'Laid off on Monday. Founder by Friday. How long is your runway? A 3D startup story game.', url: '/', siteName: 'Runway', type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Runway', description: 'Laid off on Monday. Founder by Friday. A 3D startup story game.' },
  ...(ADSENSE ? { other: { 'google-adsense-account': ADSENSE } } : {}),
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0a0c0f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <VisitBeacon />
      </body>
    </html>
  );
}
