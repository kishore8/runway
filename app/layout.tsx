import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Pink Slip to IPO: an Indian startup story game',
  description:
    'Laid off on Monday, founder by Friday. Build an Indian startup from a home office to an NSE/BSE listing, and learn the real registrations, taxes and fundraising along the way.',
  openGraph: { title: 'Pink Slip to IPO', description: 'From layoff to IPO: a 3D Indian startup story game.' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#8a5a2b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@500;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
