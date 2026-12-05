import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { raidTargets } from '@/lib/game/endless';
import { limited, ipOf } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

/** Real players to raid (near your trophy count), plus anyone who raided you in the last day. */
export async function GET() {
  return NextResponse.json({ error: 'raids are gone' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('rtargets:' + user.id, 20, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const row = await loadActive(user.id);
  if (!row || row.state.phase !== 'hq') return NextResponse.json({ targets: [], revenge: [] });
  const r = await raidTargets(user.id, row.state.trophies || 0);
  // never send user ids to the browser: targets are addressed by position, revenge by raid id
  return NextResponse.json({
    targets: r.targets.map((t, i) => ({ k: i, name: t.display_name, co: t.company, city: t.city, trophies: t.trophies, defense: t.defense })),
    revenge: r.revenge.map((x: any) => ({ id: x.id, name: x.attacker_name, co: x.attacker_co })),
  });
}
