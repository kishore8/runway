import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { choiceSplit } from '@/lib/game/choices';

export const dynamic = 'force-dynamic';

/** What other founders did with one story decision: shares per option and how often each went well. */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('cho:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const ev = (new URL(req.url).searchParams.get('ev') || '').slice(0, 120);
  if (!ev) return NextResponse.json({ error: 'which story?' }, { status: 400 });
  const s = await choiceSplit(ev).catch(() => null);
  return NextResponse.json(s || { total: 0, rows: [] }, { headers: { 'cache-control': 'private, max-age=60' } });
}
