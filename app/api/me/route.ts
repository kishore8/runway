import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { wallet, missions, SKINS, CONFIG } from '@/lib/game/liveops';
import { founder, myRank, seasonId, seasonEndsIn, claimLastSeason } from '@/lib/game/endless';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** The player's wallet, today's wildcards and ad rewards, missions and the skin shop. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('me:' + user.id, 30, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const row = await loadActive(user.id);
  const reward = await claimLastSeason(user.id);
  const [w, m, f, rank] = await Promise.all([wallet(user.id), missions(user.id, row?.id || null, row?.state || null), founder(user.id), myRank(user.id)]);
  return NextResponse.json({
    wallet: w, missions: m, skins: SKINS, prices: { wildcard: CONFIG.wildcardGemPrice },
    guest: !!(user as any).is_anonymous,
    // a company to go back to on /play (the home page offers "Continue your company" only when there is one)
    companyId: row?.id ?? null,
    active: !!row && (row.state as any)?.phase !== 'intro',
    // its name, for the "Continue" button and the sign over the garage on the start screen
    company: row && (row.state as any)?.phase !== 'intro' ? { name: String((row.state as any)?.co || '').slice(0, 24) } : null,
    founder: f, season: { id: seasonId(), endsIn: seasonEndsIn(), rank, reward },
  });
}
