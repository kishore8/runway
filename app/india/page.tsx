import type { Metadata } from 'next';
import IndiaGame from './india-game';

// The new India game. Unlisted until the owner approves it; the old game stays at /play.
export const metadata: Metadata = { title: 'Runway India (preview)', robots: { index: false, follow: false } };

export default function Page() {
  return <IndiaGame />;
}
