import { NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/server';

export const revalidate = 30;

/** The latest headlines from every player's company (the browser then subscribes with Realtime). */
export async function GET(req: Request) {
  const city = new URL(req.url).searchParams.get('city');
  let q = adminClient().from('news').select('id,city,sector,kind,text,created_at').order('created_at', { ascending: false }).limit(20);
  if (city) q = q.eq('city', city.slice(0, 40));
  const { data } = await q;
  return NextResponse.json({ news: data || [] });
}
