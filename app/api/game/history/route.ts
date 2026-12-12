import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { loadActive } from '@/lib/game/store';
import { slotOf } from '@/lib/game/slot';
import { limited } from '@/lib/http/rate';
import { historyOf } from '@/lib/game/history';

export const dynamic = 'force-dynamic';

/** The full histories (cash movements, decisions, review marks, playbook) that every action's answer
 *  only carries the recent tail of. Read once when a screen that shows them opens (lib/game/history.ts). */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('hist:' + user.id, 20, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const row = await loadActive(user.id, slotOf(req));
  if (!row) return NextResponse.json({ error: 'no active company' }, { status: 404 });
  return NextResponse.json({ history: historyOf(row.state) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
