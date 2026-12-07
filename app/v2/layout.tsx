import type { Metadata } from 'next';
import { Baloo_2, Instrument_Sans } from 'next/font/google';
import './v2.css';

const display = Baloo_2({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = { title: 'Runway', description: 'Build a company in India from your savings to a sale or a listing.' };

export default function V2Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${body.variable}`}>{children}</div>;
}
