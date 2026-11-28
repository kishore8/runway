import { notFound } from 'next/navigation';
import SiteHeader from '@/app/site-header';
import { requireUser, adminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Health · Runway', robots: { index: false } };

/*
 * Health of the live game over the last 24 hours: errors, failed saves, AI calls and their
 * token cost, and how many people played. Only for emails listed in ADMIN_EMAILS.
 */
const HAIKU = { input: 0.1, output: 0.5, cached: 0.01 }; // $ per million tokens, Claude Haiku 5.5

type Summary = {
  counts: Record<string, number>;
  ai_tokens: { calls?: number; input?: number; output?: number; cached?: number };
  top_errors: { kind: string; route: string; msg: string; n: number; last: string }[];
  players: number;
  actions: number;
};

const LABEL: Record<string, string> = {
  server_error: 'Server errors',
  client_error: 'Browser errors',
  save_conflict: 'Failed saves (conflicts)',
  ai_call: 'AI calls',
  ai_fail: 'AI failures',
  slow: 'Slow requests',
};

export default async function Health({ searchParams }: { searchParams: Promise<{ h?: string }> }) {
  const user = await requireUser();
  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!user?.email || !admins.includes(user.email.toLowerCase())) notFound();
  const hours = Math.min(168, Math.max(1, Number((await searchParams).h) || 24));
  const { data, error } = await adminClient().rpc('ops_summary', { p_hours: hours });
  const s = (data || {}) as Summary;
  const t = s.ai_tokens || {};
  const cost = ((t.input || 0) * HAIKU.input + (t.output || 0) * HAIKU.output + (t.cached || 0) * HAIKU.cached) / 1e6;
  const counts = s.counts || {};
  const bad = (counts.server_error || 0) + (counts.client_error || 0) + (counts.ai_fail || 0);

  return (
    <>
      <SiteHeader />
      <main className="legal" style={{ maxWidth: 1000 }}>
        <h1>Game health</h1>
        <p className="muted">
          Last {hours} hours · <a href="?h=1">1h</a> · <a href="?h=24">24h</a> · <a href="?h=168">7 days</a>
        </p>
        {error ? <p className="red">Could not load: {error.message}. Has migration 010 been run?</p> : null}
        <div className="kpi-grid" style={{ marginTop: 16 }}>
          <div className="kpi"><span>Players</span><b>{s.players ?? 0}</b><small>signed-in players who did anything</small></div>
          <div className="kpi"><span>Actions</span><b>{s.actions ?? 0}</b><small>requests that changed a game</small></div>
          <div className="kpi"><span>Problems</span><b className={bad ? 'red' : ''}>{bad}</b><small>server, browser and AI errors</small></div>
          <div className="kpi"><span>AI cost</span><b>${cost.toFixed(3)}</b><small>{t.calls || 0} calls, {(((t.input || 0) + (t.output || 0)) / 1000).toFixed(1)}k tokens</small></div>
        </div>
        <h2 style={{ marginTop: 28 }}>Counts</h2>
        <table className="pl wide books">
          <tbody>
            {Object.keys(LABEL).map((k) => (
              <tr key={k}><td>{LABEL[k]}</td><td className="num">{counts[k] || 0}</td></tr>
            ))}
          </tbody>
        </table>
        <h2 style={{ marginTop: 28 }}>Most frequent problems</h2>
        {(s.top_errors || []).length === 0 ? (
          <p className="muted">Nothing went wrong in this period.</p>
        ) : (
          <table className="pl wide books">
            <thead><tr><th>What</th><th>Where</th><th>Message</th><th className="num">Times</th><th>Last</th></tr></thead>
            <tbody>
              {s.top_errors.map((e, i) => (
                <tr key={i}>
                  <td>{LABEL[e.kind] || e.kind}</td>
                  <td>{e.route}</td>
                  <td style={{ whiteSpace: 'normal', maxWidth: 420 }}>{e.msg}</td>
                  <td className="num">{e.n}</td>
                  <td>{new Date(e.last).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </>
  );
}
