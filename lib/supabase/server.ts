import 'server-only';
import { cookies, headers } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { DB_DEADLINE_MS, withDeadline } from '@/lib/http/deadline';

/** Supabase client acting as the signed-in player (respects Row Level Security). */
export async function userClient() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { fetch: withDeadline(DB_DEADLINE_MS) },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options?: any }[]) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a server component: middleware refreshes the session instead */
        }
      },
    },
  });
}

/** Anonymous client for public reads: no cookies, no session, still under Row Level Security (only rows anyone may read). */
export function anonClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { fetch: withDeadline(DB_DEADLINE_MS) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Service-role client for the game server. Bypasses RLS: never import this in client code.
 *  Every call it makes gives up after `timeoutMs` (lib/http/deadline.ts); only a job that is slow by design passes a longer one. */
export function adminClient(timeoutMs: number = DB_DEADLINE_MS) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    global: { fetch: withDeadline(timeoutMs) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** The signed-in user, verified with Supabase Auth (not just read from the cookie). */
export async function requireUser(): Promise<{ id: string; email?: string; is_anonymous?: boolean } | null> {
  // The middleware has already verified the session and forwards the user id (and strips any forged copy).
  const h = await headers();
  const uid = h.get('x-runway-uid');
  if (uid) return { id: uid, email: h.get('x-runway-email') || undefined, is_anonymous: h.get('x-runway-anon') === '1' };
  const sb = await userClient();
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}
