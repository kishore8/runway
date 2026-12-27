import { notFound } from 'next/navigation';
import SiteHeader from '@/app/site-header';
import { requireUser, adminClient } from '@/lib/supabase/server';
import { readout } from '@/lib/client/retention';
import { gaps, OPENING, STEPS } from '@/lib/client/funnel';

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

type Funnel = {
  visits?: number;
  signed_up?: number;
  started?: number;
  decided?: number;
  came_back?: number;
  month12?: number;
  early_sales?: number;
  visit_devices?: Record<string, number>;
  player_devices?: Record<string, number>;
};

const FUNNEL: [keyof Funnel, string][] = [
  ['visits', 'Visited the site'],
  ['signed_up', 'Signed up'],
  ['started', 'Started a company'],
  ['decided', 'Made 5+ moves'],
  ['came_back', 'Came back on another day'],
  ['month12', 'Reached month 12'],
];

type FirstSession = { opened?: number; steps?: Record<string, { n: number; median_s: number | null }> };
type Retention = { new_players?: number; days?: Record<string, { eligible: number; returned: number }> };

/** What each first-session step means, in the order a new player meets them (lib/client/funnel.ts). */
const STEP_LABEL: Record<(typeof STEPS)[number], string> = {
  opening_v2: 'New browser · current opening',
  site_prompt: 'Workplace setup ready',
  site_chosen: 'Chose a workplace',
  doors_open: 'Opened for business',
  order_paid: 'Received first payment',
  hire_prompt: 'First candidates available',
  first_employee: 'Hired a named employee',
  rival_prompt: 'Rival decision ready',
  rival_answer: 'Responded to rival',
  crisis_prompt: 'Crisis decision ready',
  crisis_answer: 'Resolved crisis',
  offer_prompt: 'Investment offer ready',
  offer_answer: 'Resolved investment offer',
  offer_taken: 'Accepted original offer',
  offer_counter: 'Accepted negotiated terms',
  offer_pass: 'Declined investment',
  offer_walked: 'Countered and the angel walked away',
  offer_custom: 'Custom response',
  opening_15: 'Resolved within 15 minutes',
  open: 'Opened the game',
  intro_idea: 'Set-up: choosing a business',
  intro_name: 'Set-up: naming the company',
  started: 'Started the company',
  move1: 'Made a first decision',
  month1: 'Finished month 1',
  hire: 'First hire',
  min5: '5 minutes of play',
  month3: 'Reached month 3',
  campus: 'Moved into the campus',
  min10: '10 minutes of play',
  min15: '15 minutes of play',
  month12: 'Reached month 12',
  back: 'Came back on a later day',
};

const mins = (s: number | null | undefined) => (s == null ? '' : s < 60 ? `${s}s` : `${(s / 60).toFixed(1)} min`);

const devs = (d?: Record<string, number>) => {
  const e = Object.entries(d || {});
  return e.length ? e.sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') : 'none yet';
};

const LABEL: Record<string, string> = {
  server_error: 'Server errors',
  client_error: 'Browser errors',
  save_conflict: 'Failed saves (conflicts)',
  ai_call: 'AI calls',
  ai_fail: 'AI failures',
  slow: 'Slow requests',
  visit: 'Visits',
};

export default async function Health({ searchParams }: { searchParams: Promise<{ h?: string }> }) {
  const user = await requireUser();
  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!user?.email || !admins.includes(user.email.toLowerCase())) notFound();
  const hours = Math.min(720, Math.max(1, Number((await searchParams).h) || 24));
  const [{ data, error }, fun, fs, ret, sheets, keyNo, keyYes] = await Promise.all([
    adminClient().rpc('ops_summary', { p_hours: hours }),
    adminClient().rpc('funnel_summary', { p_hours: hours }),
    adminClient().rpc('first_session_summary', { p_hours: hours }),
    adminClient().rpc('retention_summary', { p_days: 90 }),
    // how many different sheets a new player opened in their first ten minutes of play (sent with the 'min10' step)
    adminClient().from('ops_events').select('meta').eq('kind', 'step').eq('route', 'min10').gte('at', new Date(Date.now() - hours * 3600e3).toISOString()).limit(2000),
    // a refused AI key (401 or 403), and the last call that worked: the notice goes away by itself once the key is right
    adminClient().from('ops_events').select('at').eq('kind', 'ai_fail').or('msg.like.401%,msg.like.403%').order('at', { ascending: false }).limit(1),
    adminClient().from('ops_events').select('at').eq('kind', 'ai_call').order('at', { ascending: false }).limit(1),
  ]);
  const no = keyNo.data?.[0]?.at as string | undefined, yes = keyYes.data?.[0]?.at as string | undefined;
  const keyRefused = !!no && (!yes || Date.parse(no) > Date.parse(yes));
  const sheetCounts = ((sheets.data || []) as { meta: { n?: number } | null }[]).map((r) => r.meta?.n).filter((v): v is number => typeof v === 'number').sort((a, b) => a - b);
  const sheetMedian = sheetCounts.length ? sheetCounts[Math.floor(sheetCounts.length / 2)] : null;
  const first = (fs.data || {}) as FirstSession;
  const cohort = first.steps?.opening_v2?.n || 0;
  const completed = first.steps?.opening_15?.n || 0;
  const missing = gaps(first.steps);
  const back = (ret.data || {}) as Retention;
  const f = (fun.data || {}) as Funnel;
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
        {keyRefused && (
          <p role="alert" className="red">
            <b>The AI key is being refused.</b> Typed moves are off and story cards come from the game&apos;s own. Put a working ANTHROPIC_API_KEY in Vercel and redeploy.
          </p>
        )}
        <p className="muted">
          Last {hours} hours · <a href="?h=1">1h</a> · <a href="?h=24">24h</a> · <a href="?h=168">7 days</a> · <a href="?h=720">30 days</a>
        </p>
        {error ? <p className="red">Could not load: {error.message}. Has migration 010 been run?</p> : null}
        <div className="kpi-grid" style={{ marginTop: 16 }}>
          <div className="kpi"><span>Players</span><b>{s.players ?? 0}</b><small>signed-in players who did anything</small></div>
          <div className="kpi"><span>Actions</span><b>{s.actions ?? 0}</b><small>requests that changed a game</small></div>
          <div className="kpi"><span>Problems</span><b className={bad ? 'red' : ''}>{bad}</b><small>server, browser and AI errors</small></div>
          <div className="kpi"><span>AI cost</span><b>${cost.toFixed(3)}</b><small>{t.calls || 0} calls, {(((t.input || 0) + (t.output || 0)) / 1000).toFixed(1)}k tokens</small></div>
        </div>
        <h2 style={{ marginTop: 28 }}>New players: where they drop off</h2>
        {fun.error ? (
          <p className="red">Could not load the funnel: {fun.error.message}. Has migration 014 been run?</p>
        ) : (
          <>
            <p className="muted">People who signed up in this period, and how far they got. Visits are browser sessions; they include people who never signed up.</p>
            <table className="pl wide books">
              <tbody>
                {FUNNEL.map(([k, label]) => {
                  const n = Number(f[k as keyof Funnel] || 0);
                  const base = k === 'visits' || k === 'signed_up' ? 0 : Number(f.signed_up || 0);
                  return (
                    <tr key={k}>
                      <td>{label}</td>
                      <td className="num">{n}</td>
                      <td className="num muted">{base ? Math.round((n / base) * 100) + '% of sign-ups' : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="muted" style={{ marginTop: 10 }}>
              Devices of visitors: {devs(f.visit_devices)}. Devices of new players: {devs(f.player_devices)}.
              {f.early_sales ? ` ${f.early_sales} compan${f.early_sales === 1 ? 'y was' : 'ies were'} sold before month 12.` : ''}
            </p>
          </>
        )}
        <h2 style={{ marginTop: 28 }}>First session, step by step</h2>
        {fs.error ? (
          <p className="red">Could not load the first session: {fs.error.message}. Has migration 031 been run?</p>
        ) : (
          <>
            <h3>First offer resolved within 15 minutes of visible play</h3>
            {missing.length>0 && <p className="red">Check event delivery before interpreting drop-offs. Counts increased at {missing.map(k=>STEP_LABEL[k]).join(', ')}.</p>}
            {completed>(first.steps?.offer_answer?.n||0) && <p className="red">More timed completions than recorded offers. Check ingestion.</p>}
            <p><strong>{cohort ? `${completed} / ${cohort} (${Math.round(100 * completed / cohort)}%)` : 'Waiting for new players'}</strong> · Target 70%<br/><small>Provisional · {readout(completed,cohort,70)}</small></p>
            <p className="muted">New browsers on the updated opening, including setup. All offer responses count. Recent starts may still be playing. A decision is ready when the saved game reaches it.</p>
            <table className="pl wide books">
              <thead><tr><th>Opening</th><th>Players</th><th>Of cohort</th><th>Drop from previous</th><th>Median play time</th></tr></thead>
              <tbody>
                {OPENING.map((k, i) => {
                  const row = first.steps?.[k];
                  const n = row?.n || 0;
                  const prev = i ? first.steps?.[OPENING[i - 1]]?.n || 0 : 0;
                  const lost = prev && n <= prev ? Math.round((prev - n) * 100 / prev) : null;
                  return <tr key={k}>
                    <td>{STEP_LABEL[k]}</td><td>{n}</td>
                    <td>{cohort ? Math.round(n * 100 / cohort) + '%' : '—'}</td>
                    <td className={lost != null && lost >= 30 ? 'red' : 'muted'}>{lost == null ? '—' : lost + '%'}</td>
                    <td>{mins(row?.median_s)}</td>
                  </tr>;
                })}
              </tbody>
            </table>
            <p className="muted">Different sheets opened in the first ten minutes of play: {sheetMedian == null ? 'no players have reached ten minutes in this window' : <><b>{sheetMedian}</b> (median of {sheetCounts.length} player{sheetCounts.length === 1 ? '' : 's'}). The target is to halve it.</>}</p>
            <h3>Other milestones and choices</h3>
            <p className="muted">Independent totals for first-day play, including older versions where tracked. Hiring is optional. Return visits are counted separately after the first day.</p>
            <table className="pl wide books">
              <thead><tr><th>Milestone</th><th>Players</th><th>Median play time</th></tr></thead>
              <tbody>{STEPS.filter(k => !OPENING.some(step => step === k)).map(k => (
                <tr key={k}><td>{STEP_LABEL[k]}</td><td>{first.steps?.[k]?.n || 0}</td><td>{k === 'back' ? '' : mins(first.steps?.[k]?.median_s)}</td></tr>
              ))}</tbody>
            </table>
          </>
        )}
        <h2 style={{ marginTop: 28 }}>Players coming back</h2>
        {ret.error ? (
          <p className="red">Could not load retention: {ret.error.message}. Has migration 031 been run?</p>
        ) : (
          <>
            <p className="muted">
              Of the {back.new_players || 0} players who made their first decision in the last 90 days, how many made a decision again exactly 1, 7 and 30 days later
              (India time). Only players whose return day has already ended are counted. With 50 or more eligible players, the dashboard compares the entire 95% Wilson interval with the target.
            </p>
            <div className="kpi-grid">
              {(['1', '7', '30'] as const).map((d) => {
                const target = { '1': 30, '7': 15, '30': 7 }[d]; // the team's first targets (onboarding plan, Dec 2026)
                const r = back.days?.[d];
                const pct = r && r.eligible ? Math.round((r.returned / r.eligible) * 1000) / 10 : null;
                return (
                  <div className="kpi" key={d}>
                    <span>Day {d}</span>
                    <b>{pct == null ? '—' : pct + '%'}</b>
                    <small>{r ? `${r.returned} of ${r.eligible} players` : 'no players yet'} · target {target}%+<br/>{readout(r?.returned ?? 0,r?.eligible ?? 0,target)}</small>
                  </div>
                );
              })}
            </div>
          </>
        )}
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
