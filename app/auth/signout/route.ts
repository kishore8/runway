import { NextResponse } from 'next/server';
import { userClient } from '@/lib/supabase/server';
import { sameOrigin } from '@/lib/http/origin';

/** Signs out. Only accepts requests from this site, so another site can't sign players out. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
  const sb = await userClient();
  await sb.auth.signOut();
  return NextResponse.redirect(new URL('/', req.url), { status: 303 });
}
