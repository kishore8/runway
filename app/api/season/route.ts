import { NextResponse } from 'next/server';
import { ALL_CITIES } from '@/lib/engine/core';
import { seasonBoard, seasonId, seasonEndsIn } from '@/lib/game/endless';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** This week's season board for one city. */
export async function GET(req: Request) {
  if (await limited('season:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const city = new URL(req.url).searchParams.get('city') || '';
  if (!ALL_CITIES.includes(city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  return NextResponse.json({ season: seasonId(), endsIn: seasonEndsIn(), city, board: await seasonBoard(city) });
}
