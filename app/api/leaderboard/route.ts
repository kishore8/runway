import { NextResponse } from 'next/server';
import { userClient } from '@/lib/supabase/server';
import { limited, ipOf } from '@/lib/http/rate';

export const revalidate = 30;

/** Public hall of fame. Read through RLS (anyone may read scores). */
export async function GET(req: Request) {
  if (await limited('lb:' + ipOf(req), 60, 60000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const sb = await userClient();
  const { data, error } = await sb
    .from('scores')
    .select('display_name,company,sector,city,ending,worth,peak_arr,updated_at')
    .order('worth', { ascending: false })
    .order('peak_arr', { ascending: false })
    .limit(25);
  if (error) return NextResponse.json({ rows: [] });
  return NextResponse.json({ rows: data });
}
