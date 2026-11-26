import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { wallet, missions, SKINS, CONFIG } from '@/lib/game/liveops';

export const dynamic = 'force-dynamic';

/** The player's wallet, today's wildcards and ad rewards, missions and the skin shop. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  const row = await loadActive(user.id);
  const [w, m] = await Promise.all([wallet(user.id), missions(user.id, row?.id || null, row?.state || null)]);
  return NextResponse.json({ wallet: w, missions: m, skins: SKINS, prices: { wildcard: CONFIG.wildcardGemPrice } });
}
