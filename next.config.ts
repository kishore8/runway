import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';
const supa = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://*.supabase.co';
const supaWs = supa.replace(/^https:/, 'wss:');
// Content Security Policy: which sites the page may load code, styles, images and data from.
// Google ad hosts are listed for H5 Games Ads; 'unsafe-inline' is needed by Next.js's inline bootstrap
// scripts, and 'unsafe-eval' only in development (hot reload).
const ads = 'https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.googleadservices.com https://*.adtrafficquality.google';
// Cloudflare Turnstile (the sign-in bot check) loads a script and an iframe from this host.
const turnstile = 'https://challenges.cloudflare.com';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval'" : ''} ${ads} ${turnstile}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  `img-src 'self' data: blob: ${ads}`,
  `connect-src 'self' ${supa} ${supaWs} ${ads} ${turnstile}`,
  `frame-src ${ads} ${turnstile}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  dev ? '' : 'upgrade-insecure-requests',
]
  .filter(Boolean)
  .join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
