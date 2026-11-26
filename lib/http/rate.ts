import 'server-only';

/*
 * Small in-memory rate limiter (per server instance). It stops accidental floods and simple scripts.
 * For a large launch, put a shared limiter in front (Vercel Firewall rules or Upstash Ratelimit).
 */
const hits = new Map<string, number[]>();

export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 20000) hits.clear();
  return list.length > max;
}
