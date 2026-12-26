import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { adminClient } from '@/lib/supabase/server';
import { DB_DEADLINE_MS, withDeadline } from '@/lib/http/deadline';
import { deskDoor, type Door } from '@/lib/game/desk-door';

/*
 * The desk's own sign-in. It is not the game's: another cookie, another list of emails (MARKET_EMAILS), and a second step
 * with a code from an authenticator app. Being signed in to the game, or being in ADMIN_EMAILS, opens nothing here.
 *
 * The rules for who gets in are in lib/game/desk-door.ts, which has no database in it and is tested by itself.
 */
export async function deskClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { fetch: withDeadline(DB_DEADLINE_MS) },
    // the page's own scripts cannot read this cookie; only these routes use it
    cookieOptions: { name: 'rw-desk', path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options?: any }[]) => list.forEach(({ name, value, options }) => store.set(name, value, options)),
    },
  });
}

/** Reads what a token says. Only ever called on a token Supabase has just confirmed. */
function claims(token: string): any {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}
export async function desk(): Promise<Door & { sb: Awaited<ReturnType<typeof deskClient>> }> {
  const sb = await deskClient(), base = { emails: process.env.MARKET_EMAILS, now: Date.now() };
  const { data: s } = await sb.auth.getSession(), token = s.session?.access_token;
  const { data, error } = token ? await sb.auth.getUser(token) : { data: { user: null }, error: null };
  const user = error ? null : data.user;
  if (!user || !token) return { sb, ...deskDoor({ ...base, user: null }) };
  const c = claims(token), { data: games, error: e2 } = await adminClient().from('games').select('id').eq('user_id', user.id).limit(1);
  return {
    sb,
    ...deskDoor({
      ...base,
      user: { id: user.id, email: user.email || '', confirmed: !!user.email_confirmed_at, factors: (user.factors || []).filter((f: any) => f.factor_type === 'totp' && f.status === 'verified').map((f: any) => f.id) },
      // a list that could not be read counts as "it plays": the door stays shut
      plays: !!e2 || !!games?.length,
      aal: c.aal,
      codeAt: Math.max(0, ...(Array.isArray(c.amr) ? c.amr : []).filter((x: any) => x.method === 'totp').map((x: any) => Number(x.timestamp) * 1000 || 0)),
    }),
  };
}
