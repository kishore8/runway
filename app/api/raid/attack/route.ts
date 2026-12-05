import { NextResponse } from 'next/server';
import { track } from '@/lib/ops/track';
import { z } from 'zod';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { loadActive, saveGame, logAction, forClient } from '@/lib/game/store';
import { raidTargets, recordPoints } from '@/lib/game/endless';
import { attackPlayer } from '@/lib/engine/core';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';
const Body = z.union([z.object({ k: z.number().int().min(0).max(2) }), z.object({ revenge: z.string().uuid() })]);

/** Raid another player's campus. The defender's losses are applied the next time they open the game. */
export async function POST(req: Request) {
  return NextResponse.json({ error: 'raids are gone' }, { status: 404 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('raid:' + user.id, 6, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'bad target' }, { status: 400 });
  const row = await loadActive(user.id);
  if (!row || row.state.phase !== 'hq') return NextResponse.json({ error: 'you need a campus first' }, { status: 400 });
  const db = adminClient();

  let defenderId: string | null = null;
  if ('k' in body.data) {
    const { targets } = await raidTargets(user.id, row.state.trophies || 0);
    defenderId = targets[body.data.k]?.user_id || null;
  } else {
    // revenge works once, within 24 hours, and only against the founder who raided you
    const { data: r } = await db.from('raids').select('attacker,defender,created_at,revenge_used').eq('id', body.data.revenge).maybeSingle();
    if (r && r.defender === user.id && !r.revenge_used && Date.now() - new Date(r.created_at).getTime() < 864e5) defenderId = r.attacker;
  }
  if (!defenderId || defenderId === user.id) return NextResponse.json({ error: 'that founder is not available' }, { status: 404 });
  // fair play: one raid on the same founder every 12 hours, and a shield after 3 raids in 6 hours
  {
    const since12 = new Date(Date.now() - 12 * 3600e3).toISOString(), since6 = new Date(Date.now() - 6 * 3600e3).toISOString();
    if (!('revenge' in body.data)) {
      const { count: pair } = await db.from('raids').select('id', { count: 'exact', head: true }).eq('attacker', user.id).eq('defender', defenderId).gte('created_at', since12);
      if ((pair || 0) >= 1) return NextResponse.json({ error: 'you raided this founder recently. Try another one.' }, { status: 429 });
    }
    const { count: onThem } = await db.from('raids').select('id', { count: 'exact', head: true }).eq('defender', defenderId).gte('created_at', since6);
    if ((onThem || 0) >= 3) return NextResponse.json({ error: 'that campus has a shield up after several raids. Try later.' }, { status: 429 });
  }
  if ('revenge' in body.data) {
    // claim the revenge before attacking, so two quick taps can't use it twice
    const { data: claimed } = await db.from('raids').update({ revenge_used: true }).eq('id', body.data.revenge).eq('revenge_used', false).select('id');
    if (!claimed || !claimed.length) return NextResponse.json({ error: 'revenge already used' }, { status: 409 });
  }
  const { data: t } = await db.from('games').select('id,company,defense,state').eq('user_id', defenderId).eq('status', 'active').maybeSingle();
  if (!t || !t.defense) return NextResponse.json({ error: 'that founder has no campus right now' }, { status: 404 });

  const now = Date.now();
  const r = attackPlayer(row.state, { name: '', co: t.company, defense: t.defense, cash: Number(t.state?.cash) || 0 }, now);
  if ('error' in r && r.error) {
    if ('revenge' in body.data) await db.from('raids').update({ revenge_used: false }).eq('id', body.data.revenge);
    return NextResponse.json({ error: r.error }, { status: 400 });
  }
  if (!(await saveGame(row, r.state))) return (track('save_conflict', 'raid/attack', '', user.id), NextResponse.json({ error: 'conflict, reload' }, { status: 409 }));
  const res = r.state.lastPvp || { won: false, loot: 0 };
  await db.from('raids').insert({
    attacker: user.id, defender: defenderId, attacker_name: String(row.state.name || 'Founder').slice(0, 24),
    attacker_co: String(row.state.co || 'Startup').slice(0, 24), defender_co: String(t.company).slice(0, 24), won: !!res.won, loot: Math.round(res.loot || 0),
  });
  await logAction(row, 'pvp', { won: res.won, loot: res.loot });
  await recordPoints(user.id, r.state, r.events);
  return NextResponse.json({ state: forClient(r.state), events: r.events.filter((e) => e.t !== 'pts') });
}
