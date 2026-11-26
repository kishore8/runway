import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Refreshes the Supabase session cookie on every request and protects /play.
export async function middleware(req: NextRequest) {
  // Block cross-site writes: any POST/PUT/PATCH/DELETE to our API must come from this site.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && /^\/(api|auth)\//.test(req.nextUrl.pathname)) {
    const o = req.headers.get('origin');
    const site = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
    if (!o || (o !== req.nextUrl.origin && o !== site)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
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
  const { data } = await sb.auth.getUser();
  if (!data.user && (req.nextUrl.pathname.startsWith('/play') || req.nextUrl.pathname.startsWith('/account'))) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|webp)$).*)'],
};
