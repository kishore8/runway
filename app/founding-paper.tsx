'use client';

import { useEffect, useRef } from 'react';
import { groups, markets } from '@/lib/founding';
import { PAPERS } from '@/lib/start-paper';
import { profileOf } from '@/lib/engine/sector-profile';

/*
 * The paper on the wall: the start screen's set-up, as the document that ended the founder's last chapter.
 *
 * Laid off, it is the separation notice. Quit, the resignation letter. The founder writes the new company on it by hand.
 * Every story has the same four answers (name, company, business, city), so changing the story never loses an answer.
 * Looks live in home-experience.css under .fp-<story>.
 */

const AIRPORT: Record<string, string> = { Bengaluru: 'BLR', Mumbai: 'BOM', 'Delhi NCR': 'DEL', Hyderabad: 'HYD', Pune: 'PNQ', Chennai: 'MAA' };

const IDEAS = groups.flatMap((g) => g.ideas.map((i) => i));
const CITIES = Object.keys(markets);
const nameOf = (sector: string) => IDEAS.find((b) => b[0] === sector)?.[1] || '';
const costOf = (city: string) => Math.round((markets[city].ops - 1) * 100);
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';

/* ---------- the board a business or a city is picked from ---------- */
export function Board({ kind, sector, city, onPick, onClose }: {
  kind: 'business' | 'city'; sector: string; city: string; onPick: (id: string) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const tile = (id: string, on: boolean, title: string, note: string, good: boolean) => (
    <button key={id} type="button" className="fb-tile" aria-pressed={on} autoFocus={on} onClick={() => onPick(id)}>
      <b>{title}</b>
      <i className={good ? 'good' : undefined}>{note}</i>
    </button>
  );
  return (
    <dialog ref={ref} className={`fb fb-${kind}`} aria-labelledby="fb-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="fb-in">
        <header>
          <h2 id="fb-title">{kind === 'business' ? 'What will you build?' : 'Where will you build it?'}</h2>
          <button type="button" className="fb-x" aria-label="Close" onClick={() => ref.current?.close()}>
            <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </header>
        {kind === 'business' ? (
          groups.map((g) => (
            <section key={g.label}>
              <h3>{g.label}</h3>
              <div className="fb-grid">
                {g.ideas.map(([id, label]) => {
                  const fit = markets[city].fit[id];
                  return tile(id, id === sector, label, fit ? `+${fit}% growth here` : `First sale: ${profileOf(id).cycle.toLowerCase()}`, !!fit);
                })}
              </div>
            </section>
          ))
        ) : (
          <div className="fb-grid">
            {CITIES.map((name) => {
              const fit = markets[name].fit[sector];
              return tile(name, name === city, name, `${signed(costOf(name))} costs${fit ? `, +${fit}% growth` : ''}`, !!fit);
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}

const Chevron = () => (
  <svg className="fp-chev" viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function FoundingPaper({ story, bank, founder, company, sector, city, setFounder, setCompany, open }: {
  story: string; bank: string; founder: string; company: string; sector: string; city: string;
  setFounder: (v: string) => void; setCompany: (v: string) => void; open: (kind: 'business' | 'city') => void;
}) {
  const p = PAPERS[story] ?? PAPERS.laidoff;
  return (
    <div className={`fp fp-${story}`}>
      <span className="fp-pin" aria-hidden="true" />
      <div className="fp-head">
        <div>
          <p className="fp-title">{p.title}</p>
          <p className="fp-from">{p.from}</p>
        </div>
        {story === 'returnee' && <p className="fp-code" aria-hidden="true">{AIRPORT[city]}</p>}
        <p className="fp-stamp"><span>{p.bank}</span><b>{bank}</b></p>
      </div>
      <p className="fp-line" id="origin-detail" aria-live="polite">{p.line}</p>
      <div className="fp-fill">
        <label className="fp-field">
          <span>Founder</span>
          <input className="fp-in" autoComplete="given-name" placeholder="Your name" maxLength={20} value={founder} onChange={(e) => setFounder(e.target.value)} />
        </label>
        {/* The sign over the shutter repeats the company name as it is typed. */}
        <label className="fp-field">
          <span>New company</span>
          <input className="fp-in" autoComplete="organization" placeholder="Name the sign" maxLength={24} value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <button type="button" className="fp-field fp-pick" aria-haspopup="dialog" onClick={() => open('business')}>
          <span>Business</span>
          <em className={nameOf(sector).length > 16 ? 'long' : undefined}>{nameOf(sector)}<Chevron /></em>
        </button>
        <button type="button" className="fp-field fp-pick" aria-haspopup="dialog" onClick={() => open('city')}>
          <span>City</span>
          <em>{city}<Chevron /></em>
        </button>
      </div>
    </div>
  );
}

/** What that business in that city is like, in the numbers the game uses. */
export function Odds({ sector, city }: { sector: string; city: string }) {
  const cost = costOf(city), fit = markets[city].fit[sector] || 0, profile = profileOf(sector);
  return (
    <div className="fo" aria-live="polite">
      <dl>
        <div><dt>Running costs</dt><dd className={cost > 0 ? 'bad' : cost < 0 ? 'good' : undefined}>{signed(cost)}</dd></div>
        <div><dt>Growth here</dt><dd className={fit ? 'good' : undefined}>{fit ? `+${fit}%` : 'Normal'}</dd></div>
        <div><dt>First sale</dt><dd>{profile.cycle}</dd></div>
      </dl>
      <p>{IDEAS.find((b) => b[0] === sector)?.[2]} <span>Watch out for: {profile.risks[0]?.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}.</span></p>
    </div>
  );
}
