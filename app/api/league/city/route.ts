import { NextResponse } from 'next/server';
import { cityLeague } from '@/lib/game/liveops';
import { CITIES } from '@/lib/engine/core';

export const revalidate = 60;

/** Live league of the biggest active companies in one city. */
export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get('city') || '';
  if (!CITIES.includes(city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  return NextResponse.json({ city, league: await cityLeague(city) });
}
