import 'server-only';
import { adminClient } from '@/lib/supabase/server';

/*
 * Error tracking and usage, stored in our own database (ops_events, migration 010) so there is no
 * third-party account to set up. Every call is fire-and-forget: tracking must never break a request.
 * The admin health page (/admin/health) summarises the last 24 hours.
 */
export type OpsKind = 'server_error' | 'client_error' | 'save_conflict' | 'ai_call' | 'ai_fail' | 'slow' | 'visit' | 'step';

export function track(kind: OpsKind, route: string, msg = '', userId?: string | null, meta: Record<string, unknown> = {}): void {
  // also in the Vercel logs, as one JSON line, for live tailing
  const line = { ops: kind, route, msg: String(msg).slice(0, 300), user: userId || undefined, ...meta };
  if (kind === 'server_error' || kind === 'ai_fail') console.error(JSON.stringify(line));
  else console.log(JSON.stringify(line));
  try {
    void Promise.resolve(
      adminClient()
        .from('ops_events')
        .insert({ kind, route: route.slice(0, 120), msg: String(msg).slice(0, 500), user_id: userId || null, meta })
        .then(() => undefined, () => undefined),
    );
  } catch {
    /* tracking must never throw */
  }
}
