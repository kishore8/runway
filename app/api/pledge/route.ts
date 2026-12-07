import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';

export const dynamic = 'force-dynamic';

const Body = z.object({ k: z.enum(['runway', 'promise', 'equity', 'bets']).nullable() });

/** Choose the rule you promise to keep in your next company (or clear it). */
export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('pledge:' + user.id, 10, 60_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: 'invalid pledge' }, { status: 400 });
  const { error } = await adminClient().from('profiles').update({ pledge: b.data.k }).eq('id', user.id);
  if (error) return NextResponse.json({ error: 'Pledges are not available yet.' }, { status: 503 });
  return NextResponse.json({ ok: true, pledge: b.data.k });
}
