import { NextResponse } from 'next/server';
import { deskClient } from '@/lib/game/desk-auth';

/** Finishes the desk's own Google sign-in. It always goes back to the desk, never to an address taken from the request. */
export async function GET(req: Request) {
  const url = new URL(req.url), code = url.searchParams.get('code');
  if (code) await (await deskClient()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL('/desk', url.origin));
}
