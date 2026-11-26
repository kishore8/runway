import 'server-only';
import { adminClient } from '@/lib/supabase/server';

/*
 * Rate limits.
 * 1. A local count per server instance rejects floods instantly, without a database call.
 * 2. A shared count in Postgres (rate_hit, migration 004) makes the limit hold across all
 *    Vercel instances, so a script can't dodge it by landing on different servers.
 * If the database call fails, the local count still applies (fail open on the shared part only,
 * so an outage of the limiter never locks every player out).
 */
const hits = new Map<string, number[]>();

function localHit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 20000) hits.clear();
  return list.length > max;
}

export async function limited(key: string, max: number, windowMs: number): Promise<boolean> {
  if (localHit(key, max, windowMs)) return true;
  try {
    const { data, error } = await adminClient().rpc('rate_hit', { p_key: key, p_window_s: Math.max(1, Math.round(windowMs / 1000)), p_max: max });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

/** Best-effort client IP for limits on routes that work without signing in. */
export function ipOf(req: Request): string {
  const f = req.headers.get('x-forwarded-for');
  return (f ? f.split(',')[0] : req.headers.get('x-real-ip') || 'unknown').trim().slice(0, 64);
}

export const tooMany = () =>
  new Response(JSON.stringify({ error: 'slow down' }), { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '30' } });
