/* ads.txt tells ad buyers which ad sellers may sell space on runwaygame.app.
   It is built from NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-…), so nothing needs editing once AdSense is set up. */
import { ADS_ENABLED } from '@/lib/ads-config';
export const dynamic = 'force-static';

export function GET() {
  const client = ADS_ENABLED ? (process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '').trim() : '';
  const pub = client.replace(/^ca-/, '');
  const body = /^pub-\d{10,20}$/.test(pub) ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# Ads are not set up yet.\n';
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
