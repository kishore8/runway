// A small icon set drawn for Runway: one stroke weight, rounded joins, 24px grid.
import type { ReactNode } from 'react';
import { Portrait, type Mood } from './art';

const P: Record<string, ReactNode> = {
  cash: <><circle cx="12" cy="12" r="8.5" /><path d="M9 8.5h6M9 11.5h6M10.5 8.5c3 0 3 6-1.5 6l5 3" /></>,
  runway: <><path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 5-8 8.5s8 3.5 8 8.5" /></>,
  revenue: <><path d="M4 19.5h16M6 16l4-5 3 3 5-7" /><path d="M14 7h4v4" /></>,
  people: <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5" /><circle cx="17" cy="9.5" r="2.4" /><path d="M15.5 14.3c2.6-.4 4.6 1 5 4.2" /></>,
  product: <><rect x="4" y="4" width="16" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></>,
  today: <><path d="M12 3.5l2.4 5 5.4.6-4 3.7 1.1 5.4L12 15.5 7.1 18.2l1.1-5.4-4-3.7 5.4-.6z" /></>,
  company: <><path d="M4 20.5V8l6-3.5V20.5M10 20.5V9.5l10 3.5v7.5M3 20.5h18" /><path d="M6.5 10v.01M6.5 13v.01M6.5 16v.01M13.5 14v.01M16.5 15v.01" /></>,
  team: <><circle cx="12" cy="7.5" r="3" /><path d="M6 20c.5-4 3-6 6-6s5.5 2 6 6" /><circle cx="5" cy="10" r="2" /><circle cx="19" cy="10" r="2" /></>,
  money: <><rect x="3" y="6.5" width="18" height="11" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v.01M17.5 14.5v.01" /></>,
  you: <><circle cx="12" cy="9" r="4" /><path d="M5 20.5c1-4 3.8-6 7-6s6 2 7 6" /></>,
  neg: <><path d="M3.5 12l4-4 3 2 3-3 3 2 4-1M7.5 8l4 7.5M13.5 7l3.5 7" /><path d="M3.5 12l7 6c1 .8 2.2.4 2.5-.5M20.5 11l-4 5" /></>,
  sprint: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 4v16M15 4v16M5.5 8h2M10.5 11h3M16.5 7h2" /></>,
  draft: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="11" r="2.2" /><path d="M5.8 16.5c.5-1.8 1.7-2.7 3.2-2.7s2.7.9 3.2 2.7M14.5 10h3.5M14.5 13h3.5" /></>,
  explore: <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  call: <><path d="M5 4.5h3.5l1.5 4-2 1.3a10 10 0 005.2 5.2l1.3-2 4 1.5V18a1.5 1.5 0 01-1.6 1.5C10 19 5 14 4.5 6.1A1.5 1.5 0 015 4.5z" /></>,
  rocket: <><path d="M12 15l-3-3c1-5 4-8 9-8.5-.5 5-3.5 8-6 11.5zM9 12l-3.5.5L4 15l3.5.5M12 15l-.5 3.5L9 20l-.5-3.5" /><circle cx="14.5" cy="9.5" r="1.3" /></>,
  bolt: <><path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z" /></>,
  warn: <><path d="M12 4l9 16H3z" /><path d="M12 10v4.5M12 17.2v.01" /></>,
  up: <><path d="M5 15l7-7 7 7" /></>,
  bulb: <><path d="M9 17.5h6M10 20.5h4M8.5 14c-1.8-1.3-2.5-3-2.5-4.8a6 6 0 0112 0c0 1.8-.7 3.5-2.5 4.8l-.5 1.5h-6z" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  play: <><path d="M8 5.5v13l10-6.5z" /></>,
  sound: <><path d="M4 9.5h3l5-4v13l-5-4H4z" /><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" /></>,
  soundoff: <><path d="M4 9.5h3l5-4v13l-5-4H4z" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></>,
  share: <><circle cx="17.5" cy="6" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18" r="2.5" /><path d="M8.8 10.8l6.4-3.6M8.8 13.2l6.4 3.6" /></>,
};
export type IconName = keyof typeof P;

export function Icon({ n, size = 20, label }: { n: IconName | string; size?: number; label?: string }) {
  return (
    <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {P[n] ?? null}
    </svg>
  );
}

/** A character portrait: their colour, their initial, a simple face. */
export function Avatar({ name, color, size = 56, me = false, id, mood }: { name: string; color: string; size?: number; me?: boolean; id?: string; mood?: Mood }) {
  if (id) { const p = Portrait({ id, size, mood }); if (p) return p; }
  const ch = me ? 'You' : name.replace(/^(Dr\.|A|The)\s+/i, '').charAt(0);
  return (
    <svg className="av" width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="27" fill={color} />
      <circle cx="28" cy="28" r="27" fill="url(#avshine)" />
      <defs><radialGradient id="avshine" cx="30%" cy="25%" r="80%"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".12" /></radialGradient></defs>
      <text x="28" y={me ? 33 : 36} textAnchor="middle" fontSize={me ? 15 : 24} fontWeight="800" fill="#fff" fontFamily="var(--f-display)">{ch}</text>
    </svg>
  );
}
