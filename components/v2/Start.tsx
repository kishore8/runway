import { useState } from 'react';
import type { StartOpts, Slot } from './client';
import { SECTORS } from '@/lib/engine2/game/data/sectors';
import { ORIGINS } from '@/lib/engine2/game/data/origins';
import { money } from './format';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Indore', 'Coimbatore'];

/** Who you are and what you are building. Everything here changes how the game plays. */
const MODE: Record<Slot, string> = { main: '', season: 'Season run: everyone starts this season together and shares one economy. The table ranks growth in value.', team: 'Team company: you start it, then invite up to four friends with a code. Story decisions are votes.' };

export function Start({ onStart, busy, err, slot = 'main', onSlot }: { onStart: (o: StartOpts) => void; busy: boolean; err: string; slot?: Slot; onSlot?: (s: Slot) => void }) {
  const [o, set] = useState<StartOpts>({ name: '', co: '', city: 'Bengaluru', sector: 'saas', origin: 'laidoff', cofounder: false });
  const up = (p: Partial<StartOpts>) => set({ ...o, ...p });
  const ok = o.name.trim() && o.co.trim();
  return (
    <form className="start" onSubmit={(e) => { e.preventDefault(); if (ok) onStart(o); }}>
      <div className="hero">
        <h1 className="title">Runway</h1>
        <p className="lede">{MODE[slot] || 'Build a company in India from your savings to a sale or a listing. About one founder in ten makes it.'}</p>
        {slot !== 'main' && onSlot && <button type="button" className="link light" onClick={() => onSlot('main')}>Back to your own company</button>}
      </div>

      <fieldset>
        <legend>You</legend>
        <label>Your name<input value={o.name} maxLength={20} onChange={(e) => up({ name: e.target.value })} autoComplete="given-name" /></label>
        <label>Company name<input value={o.co} maxLength={24} onChange={(e) => up({ co: e.target.value })} /></label>
        <label>City<select value={o.city} onChange={(e) => up({ city: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </fieldset>

      <fieldset>
        <legend>Where you are starting from</legend>
        <div className="opts">
          {Object.entries(ORIGINS).map(([k, x]) => (
            <label key={k} className={'opt' + (o.origin === k ? ' on' : '')}>
              <input type="radio" name="origin" checked={o.origin === k} onChange={() => up({ origin: k })} />
              <b>{x.name}</b><span>{x.line}</span><em>{money(x.savings)} in savings</em>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>What you are building</legend>
        <div className="opts">
          {Object.values(SECTORS).map((x) => (
            <label key={x.id} className={'opt' + (o.sector === x.id ? ' on' : '')}>
              <input type="radio" name="sector" checked={o.sector === x.id} onChange={() => up({ sector: x.id })} />
              <b>{x.name}</b><span>About {money(x.price)} a month per {x.unit}; {Math.round(x.gm * 100)}% kept after costs.</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Alone or with a co-founder</legend>
        <div className="opts two">
          <label className={'opt' + (!o.cofounder ? ' on' : '')}><input type="radio" name="cf" checked={!o.cofounder} onChange={() => up({ cofounder: false })} /><b>Solo</b><span>Every decision is yours. So is every late night.</span></label>
          <label className={'opt' + (o.cofounder ? ' on' : '')}><input type="radio" name="cf" checked={o.cofounder} onChange={() => up({ cofounder: true })} /><b>With Ira Menon</b><span>Your former tech lead. Builds twice as fast; you will share the company and the arguments.</span></label>
        </div>
      </fieldset>

      {err && <p className="err" role="alert">{err}</p>}
      <button className="primary" disabled={!ok || busy}>{busy ? 'Starting…' : ok ? `Start ${o.co.trim()}` : 'Start the company'}</button>
    </form>
  );
}
