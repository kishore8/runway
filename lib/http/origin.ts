import 'server-only';

/**
 * True when a state-changing request comes from this site.
 * Browsers send Origin on POST/DELETE; requests without it (old clients, curl) fall back to Referer.
 */
export function sameOrigin(req: Request): boolean {
  const self = new URL(req.url).origin;
  const site = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
  const o = req.headers.get('origin') || (req.headers.get('referer') ? new URL(req.headers.get('referer')!).origin : null);
  if (!o) return false;
  return o === self || (!!site && o === site);
}
