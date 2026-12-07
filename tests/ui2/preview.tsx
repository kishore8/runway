// A playable preview of the rebuilt game that runs entirely in the browser (no account, no server).
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { Game } from '../../components/v2/Game';
import * as G from '../../lib/engine2/game/api.ts';
import type { GameClient } from '../../components/v2/client.ts';

const KEY = 'runway-preview-v1';
let S: any = null, SHIFT = 0;
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j) { S = j.s; SHIFT = j.shift || 0; } } catch { /* fresh */ }
const now = () => Date.now() + SHIFT;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ s: S, shift: SHIFT })); } catch { /* private mode */ } };
const res = (error?: string, events?: any[]) => ({ view: S ? G.view(S, now()) : null, error, events });

const client: GameClient = {
  slot: 'main',
  async load() { return res(); },
  async start(o) { S = G.newGame({ ...o, sector: o.sector as any, origin: o.origin as any, seed: Math.floor(Math.random() * 2 ** 30) + 1, year: new Date().getFullYear(), month: new Date().getMonth() }); keep(); return res(); },
  async act(a) { const r = a.type === 'month' ? G.month(S, now(), true) : G.act(S, a as any, now()); if (!r.error) { S = r.state; keep(); } return res(r.error, r.events as any[]); },
};

function Bar() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const skip = () => { SHIFT += 3 * 3600e3; keep(); document.dispatchEvent(new Event('visibilitychange')); };
  const reset = () => { if (window.confirm?.('Start over?') !== false) { try { localStorage.removeItem(KEY); } catch { /* */ } location.reload(); } };
  return (
    <div className="pv">
      <span>Preview. Saved on this device only.</span>
      <button onClick={skip}>Skip 3 hours</button>
      <button onClick={reset}>Start over</button>
      <button aria-label="Hide" onClick={() => setOpen(false)}>×</button>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<><Game clientFor={() => client} /><Bar /></>);
