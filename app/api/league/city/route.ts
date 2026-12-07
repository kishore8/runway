import { NextResponse } from 'next/server';
import { cityLeague } from '@/lib/game/liveops';
import { ALL_CITIES } from '@/lib/engine/core';
import { limited, ipOf } from '@/lib/http/rate';

export const revalidate = 60;

/** Live league of the biggest active companies in one city. */
export async function GET(req: Request) {
  if (await limited('league:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const city = new URL(req.url).searchParams.get('city') || '';
  if (!ALL_CITIES.includes(city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  return NextResponse.json({ city, league: await cityLeague(city) });
}
