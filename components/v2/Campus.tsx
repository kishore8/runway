'use client';
// The campus: the company's real state as a place. 3D where the device can afford it, a drawing otherwise.
import { useEffect, useRef, useState } from 'react';
import type { View } from '@/lib/engine2/game/view';
import { campusModel, type CampusModel } from './campus-model';

export function Campus({ v }: { v: View }) {
  const m = campusModel(v);
  const box = useRef<HTMLDivElement>(null);
  const [three, setThree] = useState<null | { update: (m: CampusModel) => void; dispose: () => void }>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || failed || reduced() || !webgl()) return;
    let live = true, h: { update: (m: CampusModel) => void; dispose: () => void } | null = null;
    const fail = () => { h?.dispose(); h = null; setThree(null); setFailed(true); };
    el.addEventListener('campus-fail', fail);
    import('./campus3d').then(({ mountCampus }) => {
      if (!live) return;
      try { h = mountCampus(el, m); setThree(h); } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { live = false; el.removeEventListener('campus-fail', fail); h?.dispose(); setThree(null); };
    // mount once; updates go through update()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed]);
  useEffect(() => { three?.update(m); }, [three, JSON.stringify(m)]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <figure className="campus" aria-label={m.caption}>
      <div ref={box} className="c3d" hidden={!three} />
      {!three && <Flat m={m} />}
      <figcaption>{m.caption}</figcaption>
    </figure>
  );
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/** The drawing: same model, no WebGL. */
function Flat({ m }: { m: CampusModel }) {
  const W = 360, H = 170, ground = 140;
  const floors = Math.max(1, m.floors), fh = 14, bw = 92, bx = 40;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true">
      <rect x="0" y={ground} width={W} height={H - ground} className="c-ground" />
      {/* rival across the street */}
      {m.rival > 0 && <g><rect x={W - 78} y={ground - m.rival * 120} width="46" height={m.rival * 120} className="c-rival" /><text x={W - 55} y={ground - m.rival * 120 - 6} className="c-label" textAnchor="middle">{m.rivalName}</text></g>}
      {/* your building: one floor per few people */}
      {m.home ? (
        <g><rect x={bx} y={ground - 40} width="70" height="40" className="c-home" /><path d={`M${bx - 6} ${ground - 40} L${bx + 35} ${ground - 66} L${bx + 76} ${ground - 40} Z`} className="c-roof" /></g>
      ) : Array.from({ length: floors }).map((_, i) => (
        <g key={i}>
          <rect x={bx} y={ground - (i + 1) * fh} width={bw} height={fh - 1} className="c-floor" />
          {Array.from({ length: 6 }).map((__, j) => <rect key={j} x={bx + 6 + j * 14} y={ground - (i + 1) * fh + 4} width="8" height="6" className={j < Math.round(m.lit * 6) ? 'c-win on' : 'c-win'} />)}
        </g>
      ))}
      <text x={bx + (m.home ? 35 : bw / 2)} y={ground - (m.home ? 72 : floors * fh + 6)} className="c-label" textAnchor="middle">{m.name}</text>
      {/* servers: glow with load */}
      {m.servers > 0 && Array.from({ length: m.servers }).map((_, i) => <rect key={i} x={150 + i * 12} y={ground - 26} width="9" height="26" className={'c-rack' + (m.hot ? ' hot' : '')} />)}
      {/* customers walking in */}
      {Array.from({ length: m.crowd }).map((_, i) => <circle key={i} cx={20 + ((i * 37) % 300)} cy={ground + 10 + (i % 3) * 7} r="2.6" className="c-person" />)}
    </svg>
  );
}
