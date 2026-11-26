import { NextResponse } from 'next/server';
import { CITIES } from '@/lib/engine/core';
import { seasonBoard, seasonId, seasonEndsIn } from '@/lib/game/endless';

export const dynamic = 'force-dynamic';

/** This week's season board for one city. */
export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get('city') || '';
  if (!CITIES.includes(city)) return NextResponse.json({ error: 'unknown city' }, { status: 400 });
  return NextResponse.json({ season: seasonId(), endsIn: seasonEndsIn(), city, board: await seasonBoard(city) });
}
