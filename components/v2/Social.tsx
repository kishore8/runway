'use client';
import { useEffect, useState } from 'react';
import { money } from './format';
import { Icon } from './icons';

type Item = { id: number; me: boolean; name: string; company: string; text: string; at: string; counts: Record<string, number>; my: string | null };
const R: Record<string, string> = { clap: '👏', fire: '🔥', oof: '😬', idea: '💡' };
const RN: Record<string, string> = { clap: 'Clap', fire: 'Fire', oof: 'Oof', idea: 'Idea' };

/** News from friends in your leagues. */
export function Feed() {
  const [d, setD] = useState<{ friends: number; items: Item[] } | null>(null);
  useEffect(() => { fetch('/api/feed', { cache: 'no-store' }).then((r) => r.json()).then(setD).catch(() => setD({ friends: 0, items: [] })); }, []);
  const react = (id: number, r: string) => fetch('/api/feed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, r }) }).then((x) => x.json()).then((j) => j.items && setD(j)).catch(() => {});
  if (!d) return null;
  return (
    <section>
      <h2><Icon n="people" size={22} />Friends</h2>
      {d.items.length === 0 ? <p className="body">{d.friends ? 'Quiet so far. News appears when friends launch, raise or sell.' : 'Join or start a league to see your friends\' companies here.'}</p> : (
        <ul className="feed">
          {d.items.map((i) => (
            <li key={i.id}>
              <p><b>{i.me ? 'You' : i.name}</b> {i.text}.</p>
              <div className="reacts">
                {Object.keys(R).map((k) => (
                  <button key={k} className={i.my === k ? 'on' : ''} aria-pressed={i.my === k} aria-label={`${RN[k]}, ${i.counts[k] || 0}`} onClick={() => react(i.id, k)}>{R[k]} {i.counts[k] || ''}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The best exits of the last 90 days. */
export function Board() {
  const [rows, setRows] = useState<{ name: string; company: string; ending: string; payout: number; months: number }[] | null>(null);
  useEffect(() => { fetch('/api/v2/board').then((r) => r.json()).then((j) => setRows(j.rows || [])).catch(() => setRows([])); }, []);
  if (!rows) return null;
  return (
    <section>
      <h2><Icon n="revenue" size={22} />Best exits, last 90 days</h2>
      {rows.length === 0 ? <p className="body">Nobody has sold or listed yet. It could be you.</p> : (
        <ol className="board">
          {rows.map((r, i) => <li key={i}><span>{i + 1}</span><b>{r.name}</b><em>{r.company}, {r.ending === 'ipo' ? 'listed' : 'sold'} after {r.months} months</em><strong>{money(r.payout, true)}</strong></li>)}
        </ol>
      )}
    </section>
  );
}

/** Share a line about your company. The share sheet opens straight from the tap, which phones require. */
export function Share({ text }: { text: string }) {
  const [done, setDone] = useState('');
  const url = typeof window !== 'undefined' ? window.location.origin : 'https://runwaygame.app';
  const go = () => {
    const nav = navigator as Navigator & { share?: (d: { text: string; url: string }) => Promise<void> };
    if (nav.share) { nav.share({ text, url }).catch(() => {}); return; }
    navigator.clipboard?.writeText(`${text} ${url}`).then(() => setDone('Copied. Paste it anywhere.'), () => setDone(''));
  };
  return <div className="share"><button onClick={go}>Share</button>{done && <span className="fine" role="status">{done}</span>}</div>;
}
