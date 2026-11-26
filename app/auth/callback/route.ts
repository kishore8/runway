import { NextResponse } from 'next/server';
import { userClient } from '@/lib/supabase/server';

/** Finishes email magic-link and Google sign-in. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  if (code) {
    const sb = await userClient();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL('/play', url.origin));
}
