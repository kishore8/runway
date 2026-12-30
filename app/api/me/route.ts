import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { bindView, countryReady, heads, money, runwayInfo, staffN } from '@/lib/engine/core';
import { nightSummary } from '@/lib/night-summary';
import { loadActive } from '@/lib/game/store';
import { wallet, missions, SKINS, CONFIG } from '@/lib/game/liveops';
import { founder, myRank, seasonId, seasonEndsIn, claimLastSeason } from '@/lib/game/endless';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** The player's wallet, today's wildcards and ad rewards, missions and the skin shop. */
export async function GET(request?: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('me:' + user.id, 30, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const row = await loadActive(user.id);
  const reward = await claimLastSeason(user.id);
  const [w, m, f, rank] = await Promise.all([wallet(user.id), missions(user.id, row?.id || null, row?.state || null), founder(user.id), myRank(user.id)]);
  // Binding can migrate old saves. Only bind a private copy, synchronously, for the home menu.
  let summary = null;
  if (request && new URL(request.url).searchParams.get('screen') === 'home' && row?.state && row.state.phase !== 'intro' && countryReady(row.state.country)) {
    try {
      const s = structuredClone(row.state);
      bindView(s);
      const team = s.phase === 'hq' ? heads() + staffN() : Number(s.team || 0);
      summary = nightSummary(s, money(s.cash), team, runwayInfo());
    } catch {
      // A missing optional preview must never block resuming a legacy company.
    }
  }
  return NextResponse.json({
    ...(summary && { summary }),
    wallet: w, missions: m, skins: SKINS, prices: { wildcard: CONFIG.wildcardGemPrice },
    guest: !!user.is_anonymous,
    // a company to go back to on /play (the home page offers "Continue your company" only when there is one)
    companyId: row?.id ?? null,
    active: !!row && (row.state as any)?.phase !== 'intro',
    // its name, for the "Continue" button and the sign over the garage on the start screen
    company: row && (row.state as any)?.phase !== 'intro' ? { name: String((row.state as any)?.co || '').slice(0, 24) } : null,
    founder: f, season: { id: seasonId(), endsIn: seasonEndsIn(), rank, reward },
  });
}
