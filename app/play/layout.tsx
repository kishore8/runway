import type { Metadata } from 'next';
import './game.css';

export const metadata: Metadata = { title: 'Runway', description: 'Build a company in India from your savings to a sale or a listing.' };

export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
