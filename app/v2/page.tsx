'use client';
import { Game } from '@/components/v2/Game';
import { serverClient } from '@/components/v2/client';

/** The rebuilt game. */
export default function Play2() {
  return <Game client={serverClient} />;
}
