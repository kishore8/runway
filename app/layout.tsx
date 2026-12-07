import type { Metadata, Viewport } from 'next';
import { Baloo_2, Instrument_Sans } from 'next/font/google';
import './site.css';
import VisitBeacon from './visit-beacon';
import { ADS_ENABLED } from '@/lib/ads-config';

// The public address (runwaygame.app). Link previews, the sitemap and sign-in redirects are built from it.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://runwaygame.app';
// Google AdSense account id (ca-pub-…). Adds the site-ownership tag AdSense asks for during review.
const ADSENSE = ADS_ENABLED ? (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').trim() : '';

const display = Baloo_2({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  alternates: { canonical: '/' },
  title: 'Runway',
  description:
    'Every founder starts somewhere. Build a startup in India from your savings to a sale or a stock market listing, with real costs, real investors and a story that remembers what you chose.',
  openGraph: { title: 'Runway', description: 'Every founder starts somewhere. About one in ten make it.', url: '/', siteName: 'Runway', type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Runway', description: 'Every founder starts somewhere.' },
  ...(ADSENSE ? { other: { 'google-adsense-account': ADSENSE } } : {}),
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#140f3a' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <VisitBeacon />
      </body>
    </html>
  );
}
