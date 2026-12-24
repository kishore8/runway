import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import Link from 'next/link';
import { anonClient } from '@/lib/supabase/server';
import { PACKS, money as pmoney } from '@/lib/engine/countries';

// Rendered per request, as before 5772a7a: without cookies Next tried to prerender this page at build time,
// and the CI build has no Supabase URL ("supabaseUrl is required"). The cached data comes from /api/leaderboard.
export const dynamic = 'force-dynamic';

const ENDN: Record<string, string> = { ipo: 'Listed', acq: 'Acquired', leader: 'Category leader', retire: 'Handed over', ousted: 'Ousted by the board', broke: 'Ran out of cash', burnout: 'Burned out' };
const FLAGS: Record<string, string> = { in: '🇮🇳', us: '🇺🇸', uk: '🇬🇧', sg: '🇸🇬', ae: '🇦🇪', ng: '🇳🇬' };
const byCountry = (n: number, c: string) => ((PACKS as any)[c] ? pmoney((PACKS as any)[c], n) : inr(n));
const season = () => { const d = new Date(); return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`; };
const cityPack = (c: string) => Object.values(PACKS).find((p: any) => p.cities.includes(c)) as any;
const amt = (n: number, city: string) => {
  const p = cityPack(city);
  return p ? pmoney(p, n) : inr(n);
};
const inr = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e12) return `₹${+(n / 1e12).toFixed(2)} lakh Cr`;
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(a >= 1e9 ? 0 : 1)}Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export default async function Leaderboard() {
  const sb = anonClient(); // public rows only: no cookies needed
  const { data } = await sb
    .from('scores')
    .select('display_name,company,sector,city,ending,worth,peak_arr')
    .order('worth', { ascending: false })
    .order('peak_arr', { ascending: false })
    .limit(50);
  const rows = data || [];
  const sid = season();
  const { data: cos } = await sb.from('company_ranks').select('display_name,company,country,city,sector,value,listed,generation').eq('season', sid).order('value', { ascending: false }).limit(25);
  const live = cos || [];
  return (
    <>
      <SiteHeader />
      <main className="site noir-ranks">
      <p className="noir-kicker">Runway · Founder rankings</p>
      <h1>Hall of fame</h1>
      <p className="muted">Ranked by the value of the founder&apos;s stake at the end, then by peak ARR.</p>
      {rows.length === 0 ? (
        <p>No finished companies yet. Yours could be the first.</p>
      ) : (
        <div className="scroll" role="region" tabIndex={0} aria-label="Completed companies">
          <table className="hof">
            <thead>
              <tr>
                <th>#</th>
                <th>Founder</th>
                <th>Company</th>
                <th>Result</th>
                <th className="num">Stake value</th>
                <th className="num">Peak ARR</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{r.display_name}</td>
                  <td>
                    {r.company}
                    <br />
                    <span className="muted">{r.city}</span>
                  </td>
                  <td>{ENDN[r.ending] || r.ending}</td>
                  <td className="num">{amt(r.worth, r.city)}</td>
                  <td className="num">{amt(r.peak_arr, r.city)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2 style={{ marginTop: 28 }}>Most valuable companies this season</h2>
      <p className="muted">Companies still being played, ranked by total value: the company, its foreign companies and its group. Season {sid.replace('-', ' ')} resets every three months.</p>
      {live.length === 0 ? (
        <p>No companies ranked this season yet.</p>
      ) : (
        <div className="scroll" role="region" tabIndex={0} aria-label="Current season">
          <table className="hof">
            <thead>
              <tr>
                <th>#</th>
                <th>Company</th>
                <th>Run by</th>
                <th className="num">Value</th>
              </tr>
            </thead>
            <tbody>
              {live.map((r: any, i: number) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>
                    {FLAGS[r.country] || ''} {r.company}
                    <br />
                    <span className="muted">
                      {r.city}
                      {r.listed ? ' · listed' : ''}
                    </span>
                  </td>
                  <td>
                    {r.display_name}
                    {r.generation > 1 ? <span className="muted"> · generation {r.generation}</span> : null}
                  </td>
                  <td className="num">{byCountry(r.value, r.country)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ marginTop: 20 }}>
        <Link className="btn" href="/play">
          Play
        </Link>
      </p>
    </main>
      <SiteFooter />
      </>
  );
}
