import { NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/server';
import { limited, ipOf } from '@/lib/http/rate';

export const revalidate = 30;

/** The latest headlines from every player's company (the browser then subscribes with Realtime). */
export async function GET(req: Request) {
  if (await limited('news:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const city = new URL(req.url).searchParams.get('city');
  let q = adminClient().from('news').select('id,city,sector,kind,text,created_at').gte('created_at', new Date(Date.now() - 48 * 3600 * 1000).toISOString()).order('created_at', { ascending: false }).limit(20);
  if (city) q = q.eq('city', city.slice(0, 40));
  const { data, error } = await q;
  if (error) return NextResponse.json({ news: [] });
  /* `revalidate` does nothing for a handler that reads the request, so every call used to cost two
     database round-trips (rate_hit + this query). The feed is the same for everyone in a city and
     no cookies are read or set here, so let the CDN share it for 30 s. Errors and 429s stay uncached. */
  return NextResponse.json({ news: data || [] }, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
}
