import { NextResponse } from 'next/server';
import { board } from '@/lib/game2/social';

export const revalidate = 300;

/** Top exits of the last 90 days. Public: names are display names only. */
export async function GET() {
  try { return NextResponse.json({ rows: await board() }); } catch { return NextResponse.json({ rows: [] }); }
}
