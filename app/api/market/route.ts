import { NextResponse } from 'next/server';
import { marketNow } from '@/lib/game/the-market';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** The event everybody is in, and how everybody did: company names, cities and growth, nothing that leads to a player. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('market:' + user.id, 20, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  return NextResponse.json({ market: await marketNow(user.id).catch(() => null) });
}
