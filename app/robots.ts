import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://runwaygame.app';

/** Search engines may index the public pages, not the game, account or API. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/play', '/account', '/auth/', '/dev/'] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
