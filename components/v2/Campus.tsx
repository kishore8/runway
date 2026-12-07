'use client';
// The town: the company's real state as a place, and the home screen's main control. Every building
// has a label you can tap (the buildings themselves too, in 3D): your office opens Team, the billboard
// opens Marketing, the server room the Product, the bank Money. 3D where the device can afford it,
// a drawing otherwise, with the same labels.
import { useEffect, useRef, useState } from 'react';
import type { View } from '@/lib/engine2/game/view';
import { campusModel, type CampusModel, type TownSpot } from './campus-model';
import { Icon } from './icons';
import { money } from './format';

type Handle = { update: (m: CampusModel) => void; dispose: () => void };
const LABELS: Record<TownSpot, [string, string]> = {
  office: ['Team', 'team'], ads: ['Marketing', 'revenue'], servers: ['Product', 'product'], bank: ['Money', 'money'], rival: ['', 'bolt'],
};
/** The drawing's size: 360 wide, as tall as the stage's shape asks. */
const FW = 360;
/** Where labels sit on the drawing, in percent, from the same coordinates it is drawn with. */
function flatSpots(m: CampusModel, H: number): Record<TownSpot, { x: number; y: number }> {
  const g = H - 30, floors = Math.max(1, m.floors), top = m.home ? g - 70 : g - floors * 14 - 6;
  const at = (x: number, y: number) => ({ x: (x / FW) * 100, y: (Math.max(14, y) / H) * 100 });
  return { office: at(m.home ? 75 : 86, top), ads: at(155, g - 66), servers: at(218, g - 28), bank: at(264, g - 50), rival: at(FW - 55, g - m.rival * 120 - 4) };
}

export function Campus({ v, onTap }: { v: View; onTap?: (s: TownSpot) => void }) {
  const m = campusModel(v);
  const box = useRef<HTMLDivElement>(null);
  const tags = useRef<Partial<Record<TownSpot, HTMLElement | null>>>({});
  const [three, setThree] = useState<Handle | null>(null);
  const [failed, setFailed] = useState(false);
  const tapRef = useRef(onTap); tapRef.current = onTap;
  const stage = useRef<HTMLDivElement>(null);
  const [fh, setFh] = useState(170);
  useEffect(() => {
    // the drawing takes the stage's shape, so the labels line up at any width
    const el = stage.current;
    if (!el || three || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w && h) setFh(Math.round((FW * h) / w)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [three]);

  useEffect(() => {
    const el = box.current;
    if (!el || failed || reduced() || !webgl()) return;
    let live = true, h: Handle | null = null;
    const fail = () => { h?.dispose(); h = null; setThree(null); setFailed(true); };
    el.addEventListener('campus-fail', fail);
    import('./campus3d').then(({ mountCampus }) => {
      if (!live) return;
      try {
        h = mountCampus(el, m, {
          onTap: (s) => tapRef.current?.(s),
          // move the labels straight on the page, without a React render per frame
          onAnchors: (a) => {
            for (const [id, p] of Object.entries(a)) {
              const t = tags.current[id as TownSpot];
              if (t && p) { t.style.left = p.x + '%'; t.style.top = p.y + '%'; t.style.visibility = 'visible'; }
            }
          },
        });
        setThree(h);
      } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { live = false; el.removeEventListener('campus-fail', fail); h?.dispose(); setThree(null); };
    // mount once; updates go through update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed]);
  useEffect(() => { three?.update(m); }, [three, JSON.stringify(m)]); // eslint-disable-line react-hooks/exhaustive-deps

  const spots: TownSpot[] = ['office', 'ads', ...(m.servers > 0 ? (['servers'] as TownSpot[]) : []), 'bank', ...(m.rival > 0 ? (['rival'] as TownSpot[]) : [])];
  return (
    <figure className={'campus' + (onTap ? ' town' : '')} aria-label={m.caption}>
      <div className="stage" ref={stage}>
        <div ref={box} className="c3d" hidden={!three} />
        {!three && <Flat m={m} H={fh} />}
        {onTap && spots.map((id) => {
          const pos = three ? undefined : flatSpots(m, fh)[id];
          const style = pos ? { left: pos.x + '%', top: pos.y + '%' } : { visibility: 'hidden' as const };
          const ref = (e: HTMLElement | null) => { tags.current[id] = e; };
          if (id === 'rival') return <span key={id} ref={ref} className="tag rival" style={style}><Icon n="bolt" size={13} />{m.rivalName}</span>;
          const [label, icon] = LABELS[id];
          const alert = (id === 'bank' && m.bank) || (id === 'ads' && m.ads === 0 && m.servers > 0);
          return (
            <button key={id} ref={ref} className={'tag' + (alert ? ' alert' : '')} style={style} onClick={() => onTap(id)}>
              <Icon n={icon} size={14} />{label}
            </button>
          );
        })}
        {m.rev > 0 && <span key={m.mi} className="gain">+{money(m.rev)}</span>}
      </div>
      <figcaption>{m.caption}{onTap && <span className="hint"> Tap a building to run it. <a href="/town">Try the new Town mode</a>.</span>}</figcaption>
    </figure>
  );
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/** The drawing: same model, no WebGL. */
function Flat({ m, H }: { m: CampusModel; H: number }) {
  const W = FW, ground = H - 30;
  const floors = Math.max(1, m.floors), fh = 14, bw = 92, bx = 40;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-hidden="true">
      <rect x="0" y={ground} width={W} height={H - ground} className="c-ground" />
      {/* rival across the street */}
      {m.rival > 0 && <rect x={W - 78} y={ground - m.rival * 120} width="46" height={m.rival * 120} className="c-rival" />}
      {/* your building: one floor per few people */}
      {m.home ? (
        <g><rect x={bx} y={ground - 40} width="70" height="40" className="c-home" /><path d={`M${bx - 6} ${ground - 40} L${bx + 35} ${ground - 66} L${bx + 76} ${ground - 40} Z`} className="c-roof" /></g>
      ) : Array.from({ length: floors }).map((_, i) => (
        <g key={i}>
          <rect x={bx} y={ground - (i + 1) * fh} width={bw} height={fh - 1} className="c-floor" />
          {Array.from({ length: 6 }).map((__, j) => <rect key={j} x={bx + 6 + j * 14} y={ground - (i + 1) * fh + 4} width="8" height="6" className={j < Math.round(m.lit * 6) ? 'c-win on' : 'c-win'} />)}
        </g>
      ))}
      {/* billboard */}
      <g><rect x="140" y={ground - 42} width="3" height="42" className="c-rack" /><rect x="168" y={ground - 42} width="3" height="42" className="c-rack" /><rect x="132" y={ground - 62} width="46" height="24" className={m.ads > 0 ? 'c-win on' : 'c-floor'} /></g>
      {/* servers: glow with load */}
      {m.servers > 0 && Array.from({ length: Math.min(6, m.servers) }).map((_, i) => <rect key={i} x={196 + i * 9} y={ground - 24} width="7" height="24" className={'c-rack' + (m.hot ? ' hot' : '')} />)}
      {/* bank */}
      <g><rect x="244" y={ground - 32} width="40" height="32" className="c-home" /><path d={`M240 ${ground - 32} L264 ${ground - 46} L288 ${ground - 32} Z`} className="c-floor" /><circle cx="264" cy={ground - 18} r="6" className="c-win on" /></g>
      {/* customers walking in */}
      {Array.from({ length: m.crowd }).map((_, i) => <circle key={i} cx={20 + ((i * 37) % 300)} cy={ground + 10 + (i % 3) * 7} r="2.6" className="c-person" />)}
    </svg>
  );
}
