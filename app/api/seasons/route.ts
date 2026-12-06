import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { seasonRun } from '@/lib/game/season-run';

export const dynamic = 'force-dynamic';

/** This season's run: the table, your rank and last season's champion. */
export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('srun:' + user.id, 30, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  try {
    return NextResponse.json(await seasonRun(user.id));
  } catch {
    return NextResponse.json({ available: false }, { status: 200 });
  }
}
