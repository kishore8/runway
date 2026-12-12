import { NextResponse } from 'next/server';
import { cityLeague } from '@/lib/game/liveops';
import { ALL_CITIES } from '@/lib/engine/core';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** Live league of the biggest active companies in one city. */
export async function GET(req: Request) {
  if (await limited('league:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const city = new URL(req.url).searchParams.get('city') || '';
  if (!ALL_CITIES.includes(city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  const league = await cityLeague(city);
  if (!league) return NextResponse.json({ city, league: [] });
  /* `revalidate` did nothing here (the handler reads the request), so every open of the league cost a
     rate_hit RPC plus the city_league RPC. The board is public and the same for everyone in a city, and
     no cookies are read or set, so let the CDN share it for 60 s. Errors and 429s stay uncached. */
  return NextResponse.json({ city, league }, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } });
}
