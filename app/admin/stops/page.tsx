import { notFound } from 'next/navigation';
import SiteHeader from '@/app/site-header';
import { requireAdmin } from '@/lib/game/admin';
import { adminClient } from '@/lib/supabase/server';
import { loadStopRows, stopTable, QUIET_DAYS, STOP_CAP, type Drop, type Step, type StopTable } from '@/lib/game/player-stops';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Where players stop · Runway', robots: { index: false } };

/*
 * Where players stop: of the companies started in the last 7 and 30 days, how many finished each month, passed each
 * stage and met each ending, and where the most were lost. Only for emails in ADMIN_EMAILS, like /admin/market.
 * Totals only, from fields the game already saves (lib/game/player-stops.ts). /admin/health has the first day, step
 * by step, and how many players come back; this page is about how far companies get.
 */
const DAY = 864e5;
const n = (v: number) => v.toLocaleString('en-IN');
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function Ladder({ first, steps, drop, all }: { first: string; steps: Step[]; drop: Drop | null; all: number }) {
  return (
    <div style={{ overflowX: 'auto' }}>
    <table className="pl wide books">
      <thead>
        <tr><th>{first}</th><th className="num">Companies</th><th className="num">Of all started</th><th className="num">Stopped here</th><th className="num">Still playing here</th></tr>
      </thead>
      <tbody>
        {steps.map((s, i) => {
          const last = i === steps.length - 1;
          return (
            <tr key={s.label}>
              <td>{s.label}</td>
              <td className="num">{n(s.reached)}</td>
              <td className="num muted">{all ? Math.round((s.reached * 100) / all) + '%' : ''}</td>
              <td className={'num' + (drop && drop.from === s.label ? ' red' : '')}>{last ? '' : n(s.stopped)}</td>
              <td className="num muted">{s.playing ? n(s.playing) : ''}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}

const dropLine = (d: Drop | null, none: string) =>
  d ? <>Biggest drop: <b>{n(d.stopped)} of the {n(d.reached)}</b> companies that got to “{d.from}” ({d.pct}%) stopped before “{d.to}”.</> : none;

function Period({ t, partial }: { t: StopTable; partial: boolean }) {
  return (
    <section>
      <h2 style={{ marginTop: 32 }}>Companies started in the last {t.days} days</h2>
      {partial ? <p className="red">This table is incomplete: only {n(t.companies)} of this period&apos;s companies were read (see the note at the top).</p> : null}
      {t.companies === 0 ? (
        <p className="muted">No company was started in this period, so there is nothing to count yet.</p>
      ) : (
        <>
          <div className="kpi-grid" style={{ marginTop: 12 }}>
            <div className="kpi"><span>Started</span><b>{n(t.companies)}</b><small>companies, not players: starting again makes a new one</small></div>
            <div className="kpi"><span>Still being played</span><b>{n(t.playing)}</b><small>running, and opened in the last {QUIET_DAYS} days</small></div>
            <div className="kpi"><span>Gone quiet</span><b>{n(t.quiet)}</b><small>running, but not opened for {QUIET_DAYS} days or more</small></div>
            <div className="kpi"><span>Ended</span><b>{n(t.ended)}</b><small>by an ending, or replaced by a new company</small></div>
          </div>

          <h3 style={{ marginTop: 24 }}>How many months they lasted</h3>
          <p>{dropLine(t.monthDrop, 'No company has stopped yet: every one that has not gone further was played in the last few days.')}</p>
          <Ladder first="Got this far" steps={t.months} drop={t.monthDrop} all={t.companies} />

          <h3 style={{ marginTop: 24 }}>How far they grew</h3>
          <p>{dropLine(t.stageDrop, 'No company has stopped at a stage yet.')}</p>
          <Ladder first="Stage" steps={t.stages} drop={t.stageDrop} all={t.companies} />
          <p className="muted" style={{ marginTop: 8 }}>
            Listed on a stock exchange (either board): <b>{n(t.listed)}</b>. This is counted apart because a profitable company can list on the smaller board before Series C.
          </p>

          <h3 style={{ marginTop: 24 }}>How they ended</h3>
          {t.endings.length === 0 ? (
            <p className="muted">None of these companies has ended yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
            <table className="pl wide books">
              <thead><tr><th>Ending</th><th className="num">Companies</th><th className="num">Of those that ended</th><th className="num">Of all started</th></tr></thead>
              <tbody>
                {t.endings.map((e) => (
                  <tr key={e.key}>
                    <td>{e.label}</td>
                    <td className="num">{n(e.n)}</td>
                    <td className="num muted">{Math.round((e.n * 100) / t.ended)}%</td>
                    <td className="num muted">{Math.round((e.n * 100) / t.companies)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
          {t.unreadable ? <p className="muted">{n(t.unreadable)} saved compan{t.unreadable === 1 ? 'y has' : 'ies have'} no readable month and {t.unreadable === 1 ? 'is' : 'are'} counted as month 0.</p> : null}
        </>
      )}
    </section>
  );
}

export default async function Stops() {
  if (!(await requireAdmin())) notFound();
  const now = Date.now();
  const got = await loadStopRows(adminClient(), now);
  // a table is complete when every company of its period was read
  const complete = (days: number) => !got.short && (!got.capped || (!!got.oldest && new Date(got.oldest).getTime() <= now - days * DAY));
  return (
    <>
      <SiteHeader />
      <main className="site legal" style={{ maxWidth: 1000 }}>
        <h1>Where players stop</h1>
        <p className="muted">
          How far the companies started in the last 7 and 30 days got, and where the most of them were lost. Counted now, from what each saved company already holds: its month, its stage and how it ended.
          Totals only: this page reads no player, email, device or address, and records nothing new. A company counts as stopped once it has ended or has not been opened for {QUIET_DAYS} days.
          The first day, step by step, and players coming back are on <a href="/admin/health">Game health</a>.
        </p>
        {/* in a block of their own: a paragraph directly inside .site takes the page's grey */}
        <div>
          {got.error ? <p className="red">Could not read the companies: {got.error}. Nothing is counted, so no tables are shown. Reload to try again.</p> : null}
          {got.capped ? (
            <p className="red">
              {got.total != null ? `${n(got.total)} companies were started in the last 30 days.` : 'More companies were started in the last 30 days than this page reads.'} To keep this page cheap it reads the newest {n(STOP_CAP)} at most
              {got.oldest ? `, which reach back to ${when(got.oldest)} (India time)` : ''}. Anything older is not counted.
            </p>
          ) : null}
          {got.short ? (
            <p className="red">
              The database counted {n(got.total || 0)} companies but handed back only {n(got.rows.length)}. The project&apos;s row limit (Supabase: Settings, API, Max rows) is probably below 1,000. Until it is 1,000 or more, read the tables below as a sample, not as totals.
            </p>
          ) : null}
        </div>
        {/* part of an answer would look like a small, bad week: after a failed read, show no numbers at all */}
        {got.error ? null : (
          <>
            <Period t={stopTable(got.rows, 7, now)} partial={!complete(7)} />
            <Period t={stopTable(got.rows, 30, now)} partial={!complete(30)} />
          </>
        )}

        <h2 style={{ marginTop: 32 }}>How to read this, and what it cannot tell you</h2>
        <ul className="muted">
          <li>“Stopped here” means the company got this far and no further, and is no longer played. “Still playing here” companies may yet go on, so the last few days always look worse than they will end up.</li>
          <li>A stage counts as passed whether the money was raised or the company paid its own way. The save keeps how many stages were self-funded, not which ones.</li>
          <li>Months are game months finished, counted the same way in the garage and on the campus.</li>
          <li>Only companies started in the last 30 days are here. One started earlier and still played does not show. Guest accounts that have not played for 30 days are deleted with their companies, so older periods would undercount.</li>
          <li>An ending is not the same as a win. A sale wins only when it pays the founder enough, and stepping down only when the company was built to last. That verdict needs the whole saved company, so wins are not counted here.</li>
          <li>A player who starts again shows as two companies. The first is under “Started a new company over it”.</li>
        </ul>
      </main>
    </>
  );
}
