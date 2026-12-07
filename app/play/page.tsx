'use client';
import { Game } from '@/components/v2/Game';
import { serverClient } from '@/components/v2/client';

/** The game. */
export default function Play() {
  return <Game clientFor={serverClient} />;
}
