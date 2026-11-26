import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { generateLiveEvent, aiEnabled } from '@/lib/ai/gm';
import { seasonId } from '@/lib/game/endless';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Weekly job (Vercel Cron, see vercel.json): writes this week's live event from real news.
 * Vercel sends "Authorization: Bearer $CRON_SECRET". You can also run it by hand with that header.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get('authorization') || ''), want = Buffer.from(`Bearer ${secret || ''}`);
  if (!secret || secret.length < 24 || got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: 'set ANTHROPIC_API_KEY first' }, { status: 400 });
  const week = seasonId();
  const db = adminClient();
  const { data: have } = await db.from('live_events').select('id').eq('week', week).maybeSingle();
  if (have) return NextResponse.json({ ok: true, week, note: 'already written' });
  const today = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
  let ev;
  try {
    ev = await generateLiveEvent(today);
  } catch (e) {
    return NextResponse.json({ error: 'could not write an event this time' }, { status: 502 });
  }
  const { headline, source_url, ...card } = ev;
  const { error } = await db.from('live_events').insert({ week, headline, source_url: source_url || null, card });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, week, headline });
}
