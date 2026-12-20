import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { track } from '@/lib/ops/track';
import { pruneWeeks } from '@/lib/game/leagues';
import { pruneGuests } from '@/lib/game/guests';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Daily job (Vercel Cron, see vercel.json): deletes old action logs, ad tickets, counters, news,
 * ops events and rate-limit windows (cleanup_old, migration 010), so no table grows forever.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get('authorization') || ''), want = Buffer.from(`Bearer ${secret || ''}`);
  if (!secret || secret.length < 24 || got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  // deleting up to 50,000 rows per table is slow by design: this one call gets most of the route's 60 seconds
  const { data, error } = await adminClient(55_000).rpc('cleanup_old', { p_batch: 50000 });
  if (error) {
    track('server_error', 'cron/cleanup', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await pruneWeeks().catch((e) => track('server_error', 'cron/cleanup', 'pruneWeeks: ' + (e?.message || e)));
  const guests = await pruneGuests().catch((e) => { track('server_error', 'cron/cleanup', 'pruneGuests: ' + (e?.message || e)); return 0; });
  console.log(JSON.stringify({ cron: 'cleanup', deleted: data, guests }));
  return NextResponse.json({ ok: true, deleted: data, guests });
}
