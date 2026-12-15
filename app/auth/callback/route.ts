import { NextResponse } from 'next/server';
import { userClient } from '@/lib/supabase/server';

/**
 * Finishes email-link and Google sign-in.
 * Always sends the player to a fixed page on this site (never to a URL taken from the request),
 * so the link can't be used to bounce people to another website.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const providerError = url.searchParams.get('error_description') || url.searchParams.get('error');
  if (!code || providerError) return NextResponse.redirect(new URL('/login?e=link', url.origin));
  const sb = await userClient();
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL('/login?e=expired', url.origin));
  // only known pages, never an outside address
  return NextResponse.redirect(new URL(/(?:^|;\s*)after_login=india(?:;|$)/.test(req.headers.get('cookie') || '') ? '/india' : '/play', url.origin));
}
