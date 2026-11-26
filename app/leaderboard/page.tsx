import Link from 'next/link';
import { userClient } from '@/lib/supabase/server';
import { PACKS, money as pmoney } from '@/lib/engine/countries';

export const revalidate = 30;

const ENDN: Record<string, string> = { ipo: 'Listed', acq: 'Acquired', broke: 'Ran out of cash', burnout: 'Burned out' };
const cityPack = (c: string) => Object.values(PACKS).find((p: any) => p.cities.includes(c)) as any;
const amt = (n: number, city: string) => {
  const p = cityPack(city);
  return p ? pmoney(p, n) : inr(n);
};
const inr = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(a >= 1e9 ? 0 : 1)}Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export default async function Leaderboard() {
  const sb = await userClient();
  const { data } = await sb
    .from('scores')
    .select('display_name,company,sector,city,ending,worth,peak_arr')
    .order('worth', { ascending: false })
    .order('peak_arr', { ascending: false })
    .limit(50);
  const rows = data || [];
  return (
    <main className="site">
      <h1>Hall of fame</h1>
      <p className="muted">Ranked by the value of the founder&apos;s stake at the end, then by peak ARR.</p>
      {rows.length === 0 ? (
        <p>No finished companies yet. Yours could be the first.</p>
      ) : (
        <div className="scroll">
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
      <p style={{ marginTop: 20 }}>
        <Link className="btn" href="/play">
          Play
        </Link>
      </p>
    </main>
  );
}
