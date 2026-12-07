import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { seasonTable } from '@/lib/game2/leagues';

export const dynamic = 'force-dynamic';

/** This season's table: every season company, ranked by how much its value grew. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  try { return NextResponse.json(await seasonTable(user.id)); } catch { return NextResponse.json({ players: 0, top: [], me: null }); }
}
