import { NextResponse } from 'next/server';
import { anonClient } from '@/lib/supabase/server';
import { limited, ipOf } from '@/lib/http/rate';


/** Public hall of fame. Read through RLS (anyone may read scores) with no cookies, so the CDN can share it for 30 s. */
export async function GET(req: Request) {
  if (await limited('lb:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const sb = anonClient();
  const { data, error } = await sb
    .from('scores')
    .select('display_name,company,sector,city,ending,worth,peak_arr,updated_at')
    .order('worth', { ascending: false })
    .order('peak_arr', { ascending: false })
    .limit(25);
  if (error) return NextResponse.json({ rows: [] });
  return NextResponse.json({ rows: data }, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
}
