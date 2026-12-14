import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';
const supa = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://*.supabase.co';
const supaWs = supa.replace(/^https:/, 'wss:');
// Content Security Policy: which sites the page may load code, styles, images and data from.
// Google ad hosts are listed for H5 Games Ads; 'unsafe-inline' is needed by Next.js's inline bootstrap
// scripts, and 'unsafe-eval' only in development (hot reload).
const ads = 'https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.googleadservices.com https://*.adtrafficquality.google';
// Razorpay Checkout (gem packs): its script, the payment window and its event logging.
const rzp = 'https://checkout.razorpay.com https://api.razorpay.com https://lumberjack.razorpay.com';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${dev ? "'unsafe-eval'" : ''} ${ads} https://checkout.razorpay.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  `img-src 'self' data: blob: ${ads} https://*.razorpay.com`,
  `connect-src 'self' ${supa} ${supaWs} ${ads} ${rzp}`,
  `frame-src ${ads} ${rzp}`,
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

// The release this build came from. The browser bundle carries it, and every response carries it in a header, so a tab
// left open across a release can tell that the server has moved on and reload itself.
const build = process.env.VERCEL_GIT_COMMIT_SHA || 'dev';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BUILD: build },
  poweredByHeader: false,
  // The browser starts with India's country content only; the other countries load when someone plays
  // there (lib/engine/countries/boot.ts on the server, boot-client.ts in the browser build).
  webpack(config, { isServer, webpack }) {
    if (!isServer) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/countries[\\/]boot\.ts$/, (r: { request: string }) => {
          r.request = r.request.replace(/boot\.ts$/, 'boot-client.ts');
        }),
      );
    }
    return config;
  },
  async headers() {
    return [{ source: '/(.*)', headers: [...securityHeaders, { key: 'x-runway-build', value: build }] }];
  },
};

export default nextConfig;
