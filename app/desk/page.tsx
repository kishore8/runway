import { notFound } from 'next/navigation';
import { listOf } from '@/lib/game/desk-door';
import Desk from './desk';
import './desk.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'The Market', robots: { index: false, follow: false } };

/* The Market's desk. Who gets in is decided by /api/desk on every call (lib/game/desk-door.ts), never by this page. */
export default function Page() {
  if (!listOf(process.env.MARKET_EMAILS).length) notFound();
  return <Desk />;
}
