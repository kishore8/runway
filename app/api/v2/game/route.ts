import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomInt } from 'node:crypto';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { loadActive, create } from '@/lib/game2/store';
import { slotOf } from '@/lib/game2/slot';
import { members, newTeamCode } from '@/lib/game2/team';
import { seasonStartOf } from '@/lib/game2/league-rank';
import { newGame, view } from '@/lib/engine2/game/api';
import { SECTORS } from '@/lib/engine2/game/data/sectors';
import { ORIGINS } from '@/lib/engine2/game/data/origins';

export const dynamic = 'force-dynamic';

/** The player's active company in a slot (main, season or team), or null. */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('g2:' + user.id, 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const slot = slotOf(req), row = await loadActive(user.id, slot);
  const team = row && slot === 'team' ? { code: row.team_code, crew: await members(row.id), me: user.id } : undefined;
  return NextResponse.json({ view: row ? view(row.state, Date.now()) : null, slot, team });
}

const Start = z.object({
  name: z.string().trim().min(1).max(20),
  co: z.string().trim().min(1).max(24),
  city: z.string().trim().min(2).max(30),
  sector: z.enum(Object.keys(SECTORS) as [string, ...string[]]),
  origin: z.enum(Object.keys(ORIGINS) as [string, ...string[]]),
  cofounder: z.boolean().default(false),
});

/** Start a new company in a slot (ends that slot's active one). */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('g2new:' + user.id, 6, 600000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Start.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'check the details and try again' }, { status: 400 });
  const slot = slotOf(req), now = new Date(), season = slot === 'season' ? seasonStartOf(now) : undefined;
  const s = newGame({ ...b.data, sector: b.data.sector as any, origin: b.data.origin as any, seed: randomInt(1, 2 ** 31 - 1), year: now.getUTCFullYear(), month: now.getUTCMonth(), shared: season ? 'season:' + season : undefined });
  try {
    let row = null;
    for (let i = 0; i < 4 && !row; i++) {
      try { row = await create(user.id, s, slot, { ...(season ? { season } : {}), ...(slot === 'team' ? { team_code: newTeamCode() } : {}) }); }
      catch (e: any) { if (!/code is taken/.test(String(e?.message)) || i === 3) throw e; }
    }
    const team = slot === 'team' ? { code: row!.team_code, crew: await members(row!.id), me: user.id } : undefined;
    return NextResponse.json({ view: view(row!.state, Date.now()), slot, team });
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || 'Could not start').slice(0, 120) }, { status: 503 });
  }
}
