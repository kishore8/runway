import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Refreshes the Supabase session cookie and protects /play. Skipped for these public paths (no user needed):
const PUBLIC = new Set(['/', '/about', '/contact', '/pricing', '/privacy', '/refunds', '/terms', '/leaderboard', '/ads.txt', '/robots.txt', '/sitemap.xml', '/api/news', '/api/league/city', '/api/leaderboard', '/api/payments/webhook']);
export async function middleware(req: NextRequest) {
  // Send visitors of the old production address (runway-one-mu.vercel.app) to the real domain.
  // Only in production, and only for *.vercel.app hosts, so preview deployments keep working.
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const host = req.headers.get('host') || '';
  if (site && process.env.VERCEL_ENV === 'production' && host.endsWith('.vercel.app') && req.method === 'GET') {
    const to = new URL(req.nextUrl.pathname + req.nextUrl.search, site);
    if (to.host !== host) return NextResponse.redirect(to, 308);
  }
  // Block cross-site writes: any POST/PUT/PATCH/DELETE to our API must come from this site.
  // (The Razorpay webhook is sent by Razorpay's servers, not a browser, so it has no Origin; it is
  // authenticated by its HMAC signature instead.)
  const serverToServer = req.method === 'POST' && req.nextUrl.pathname === '/api/payments/webhook';
  if (!serverToServer && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && /^\/(api|auth)\//.test(req.nextUrl.pathname)) {
    const o = req.headers.get('origin');
    const site = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
    if (!o || (o !== req.nextUrl.origin && o !== site)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
  }
  // Public pages and public APIs never use the signed-in user: skip the Supabase Auth round trip there.
  // Forged copies of the user headers are still stripped, so a route here that does ask for a user
  // (requireUser) falls back to verifying the cookie itself.
  if (PUBLIC.has(req.nextUrl.pathname) || req.nextUrl.pathname.startsWith('/api/cron/')) {
    const h = new Headers(req.headers);
    h.delete('x-runway-uid');
    h.delete('x-runway-email');
    h.delete('x-runway-anon');
    h.delete('x-runway-auth-ms');
    return NextResponse.next({ request: { headers: h } });
  }
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list: { name: string; value: string; options?: any }[]) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const authStart = Date.now();
  const { data } = await sb.auth.getUser();
  const authMs = Date.now() - authStart;
  if (!data.user && (req.nextUrl.pathname.startsWith('/play') || req.nextUrl.pathname.startsWith('/account'))) {
    // the game's way in is the start screen (sign in or play as a guest, on one screen); the account page keeps the sign-in page
    const url = req.nextUrl.clone();
    url.pathname = req.nextUrl.pathname.startsWith('/play') ? '/' : '/login';
    if (url.pathname === '/') url.search = '';
    return NextResponse.redirect(url);
  }
  // Hand the verified user to the route handler so it does not call Supabase Auth a second time (saves a slow round trip).
  // Any client-supplied copy of these headers is discarded first, so they cannot be forged.
  const h = new Headers(req.headers);
  h.delete('x-runway-uid');
  h.delete('x-runway-email');
  h.delete('x-runway-anon');
  // how long the sign-in check took, so the route can report it (lib/http/timing.ts)
  h.set('x-runway-auth-ms', String(authMs));
  if (data.user) {
    h.set('x-runway-uid', data.user.id);
    h.set('x-runway-email', data.user.email || '');
    // a guest (Supabase anonymous sign-in): routes and the start screen treat them differently from a Google account
    if (data.user.is_anonymous) h.set('x-runway-anon', '1');
  }
  const out = NextResponse.next({ request: { headers: h } });
  res.cookies.getAll().forEach((c) => out.cookies.set(c));
  return out;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|webp)$).*)'],
};
