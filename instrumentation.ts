/*
 * Next.js calls onRequestError for any error a route or page throws on the server. We record it
 * in ops_events so it shows on the admin health page instead of only in scattered log lines.
 */
export async function register() {}

export async function onRequestError(err: unknown, request: { path: string; method: string }, context: { routeType: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { track } = await import('@/lib/ops/track');
  const e = err as { message?: string; digest?: string; stack?: string };
  track('server_error', `${request.method} ${request.path}`, e?.message || String(err), null, {
    type: context.routeType,
    digest: e?.digest,
    stack: (e?.stack || '').split('\n').slice(0, 6).join('\n'),
  });
}
