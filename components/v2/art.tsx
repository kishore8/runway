// Drawn art for the story: a portrait for each person in the cast and a small scene for each kind of story.
import type { ReactElement } from 'react';
// Flat vector shapes in the game's palette, so they scale to any screen and cost nothing to load.

type Look = { bg: string; skin: string; hair: string; style: 'short' | 'long' | 'bun' | 'grey' | 'bald' | 'curly' | 'wavy'; glasses?: boolean; beard?: boolean; bindi?: boolean; tie?: string; shirt: string };
const LOOK: Record<string, Look> = {
  you: { bg: '#ffb52e', skin: '#c98d62', hair: '#1d1745', style: 'short', shirt: '#5b44e6' },
  ira: { bg: '#4c7cf0', skin: '#b87c55', hair: '#1a1212', style: 'long', glasses: true, shirt: '#19c2a6' },
  amma: { bg: '#d9534f', skin: '#a8714c', hair: '#3b2a2a', style: 'bun', bindi: true, shirt: '#ffb52e' },
  kulkarni: { bg: '#3aa37a', skin: '#c48b5e', hair: '#d8d4cc', style: 'grey', glasses: true, shirt: '#fdfbff', tie: '#1d1745' },
  zoya: { bg: '#e0832b', skin: '#d29b70', hair: '#2b1a14', style: 'wavy', shirt: '#1d1745' },
  neel: { bg: '#1f9e95', skin: '#c08a62', hair: '#1a1a1a', style: 'short', beard: true, shirt: '#fdfbff', tie: '#5b44e6' },
  kartik: { bg: '#b23a48', skin: '#b98058', hair: '#120c0c', style: 'curly', shirt: '#1d1745' },
  anjali: { bg: '#c2477e', skin: '#c99068', hair: '#231515', style: 'long', glasses: true, shirt: '#8fd3ff' },
  sameer: { bg: '#2f9fc4', skin: '#9c6a45', hair: '#141010', style: 'short', beard: true, shirt: '#ffb52e' },
  bobby: { bg: '#7a8b99', skin: '#c48f66', hair: '#2a1d14', style: 'wavy', shirt: '#fdfbff', tie: '#d93d33' },
  fernandes: { bg: '#6a86b8', skin: '#b07850', hair: '#9a948a', style: 'bald', glasses: true, shirt: '#fdfbff' },
  customer: { bg: '#2f9fc4', skin: '#b8835a', hair: '#1e1414', style: 'bun', shirt: '#ff5f5f' },
  team: { bg: '#8c6bd6', skin: '#b98058', hair: '#1d1745', style: 'short', shirt: '#19c2a6' },
};

export type Mood = 'calm' | 'happy' | 'worried' | 'angry';
/** Reads a line's mood from its words, so faces react to what is being said. */
export function moodOf(t: string): Mood {
  if (/sorry|worried|scared|not fine|hospital|heart|tired|exhausted|leaving|resign|trouble|lost|missing|late|fraud|down|stopped/i.test(t)) return 'worried';
  if (/overruled|in front of|again\b|why should|not .* any more|decide who|cut prices|copied/i.test(t)) return 'angry';
  if (/thank|great|love|congrat|believe|healthy competition|proud|good|right|well done|wins?\b/i.test(t)) return 'happy';
  return 'calm';
}

export function Portrait({ id, size = 48, mood = 'calm' }: { id: string; size?: number; mood?: Mood }) {
  const L = LOOK[id];
  if (!L) return null;
  return (
    <svg className={'av portrait m-' + mood} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={L.bg} />
      <clipPath id={`pc-${id}`}><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath={`url(#pc-${id})`}>
        {/* hair behind */}
        {L.style === 'long' && <path d="M14 30c0-14 8-21 18-21s18 7 18 21v26H14z" fill={L.hair} />}
        {L.style === 'wavy' && <path d="M15 32c-2-15 8-23 17-23s20 8 17 23c3 6 1 14-2 20H17c-4-6-5-14-2-20z" fill={L.hair} />}
        {/* body */}
        <path d="M10 64c2-11 10-16 22-16s20 5 22 16z" fill={L.shirt} />
        {L.tie && <path d="M30 49h4l1 4-3 11-3-11z" fill={L.tie} />}
        <rect x="27" y="40" width="10" height="10" rx="4" fill={L.skin} />
        {/* face */}
        <ellipse cx="32" cy="30" rx="12" ry="13.5" fill={L.skin} />
        {/* hair on top */}
        {L.style === 'short' && <path d="M19.5 28c0-10 5.5-15 12.5-15s12.5 5 12.5 15c-2-5-6-7-12.5-7s-10.5 2-12.5 7z" fill={L.hair} />}
        {L.style === 'curly' && <path d="M19 28c-2-9 4-16 13-16s15 7 13 16c-1-3-3-5-5-5-1-2-4-3-8-3s-7 1-8 3c-2 0-4 2-5 5z" fill={L.hair} />}
        {(L.style === 'long' || L.style === 'wavy') && <path d="M20 26c1-8 6-12 12-12s11 4 12 12c-4-4-8-6-12-6s-8 2-12 6z" fill={L.hair} />}
        {L.style === 'bun' && <><circle cx="32" cy="12" r="5.5" fill={L.hair} /><path d="M20 27c0-9 5-13 12-13s12 4 12 13c-3-4-7-6-12-6s-9 2-12 6z" fill={L.hair} /></>}
        {L.style === 'grey' && <path d="M20 26c0-3 1-6 3-8 1 3 4 4 9 4s8-1 9-4c2 2 3 5 3 8-2-2-5-3-12-3s-10 1-12 3z" fill={L.hair} />}
        {L.style === 'bald' && <path d="M20 30c0-3 1-5 2-6 0 3 1 5 2 6zM44 30c0-3-1-5-2-6 0 3-1 5-2 6z" fill={L.hair} />}
        {/* eyes (they blink), brows and mouth follow the mood */}
        <g className="eyes"><ellipse cx="27" cy="30" rx="1.7" ry={mood === 'happy' ? 1.2 : 1.7} fill="#1d1745" /><ellipse cx="37" cy="30" rx="1.7" ry={mood === 'happy' ? 1.2 : 1.7} fill="#1d1745" /></g>
        <path d={mood === 'worried' ? 'M24.5 25.5q2.5 1.5 5 -0.5M34.5 25q2.5 2 5 0.5' : mood === 'angry' ? 'M24.5 25.5l5 2M39.5 25.5l-5 2' : mood === 'happy' ? 'M24.5 25.5q2.5-2.5 5 0M34.5 25.5q2.5-2.5 5 0' : 'M24.5 26.5q2.5-1.5 5 0M34.5 26.5q2.5-1.5 5 0'} stroke="#1d1745" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".8" />
        {mood === 'happy' ? <path d="M27 35q5 5 10 0z" fill="#7a1f1f" stroke="#1d1745" strokeWidth="1.2" strokeLinejoin="round" />
          : mood === 'worried' ? <path d="M28 37.5q2-2 4 0t4 0" stroke="#1d1745" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          : mood === 'angry' ? <path d="M28 38q4-3 8 0" stroke="#1d1745" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          : <path d="M28 36q4 3 8 0" stroke="#1d1745" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
        {L.beard && <path d="M21 33c1 7 5 11 11 11s10-4 11-11c-2 3-5 4-11 4s-9-1-11-4z" fill={L.hair} opacity=".9" />}
        {L.glasses && <g stroke="#1d1745" strokeWidth="1.3" fill="none"><circle cx="27" cy="30" r="4" /><circle cx="37" cy="30" r="4" /><path d="M31 30h2" /></g>}
        {L.bindi && <circle cx="32" cy="24.5" r="1.3" fill="#d93d33" />}
      </g>
    </svg>
  );
}

/** A small scene for each kind of story, shown at the top of the card. */
export function Scene({ kind }: { kind: string }) {
  const k = SCENES[kind] ? kind : 'product';
  return <svg className="scene" viewBox="0 0 320 96" aria-hidden="true">{SCENES[k]}</svg>;
}
const sky = (a: string, b: string) => <><defs><linearGradient id={`g-${a}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs><rect width="320" height="96" fill={`url(#g-${a})`} /></>;
const SCENES: Record<string, ReactElement> = {
  money: <>{sky('#fff1cf', '#ffe0a0')}{[0, 1, 2, 3].map((i) => <g key={i} className="bob" style={{ animationDelay: `${i * 0.15}s` }}><ellipse cx={120 + i * 26} cy={78 - i * 4} rx="16" ry="5" fill="#c67a00" /><rect x={104 + i * 26} y={60 - i * 10} width="32" height={18 + i * 6} fill="#ffb52e" /><ellipse cx={120 + i * 26} cy={60 - i * 10} rx="16" ry="5" fill="#ffd77a" /></g>)}<text x="236" y="56" fontSize="30" fontWeight="800" fill="#c67a00">₹</text></>,
  people: <>{sky('#ffe1ee', '#ffc6dc')}<circle cx="130" cy="40" r="12" fill="#8a1f4f" /><path d="M110 92c2-20 10-30 20-30s18 10 20 30z" fill="#e2559c" /><circle cx="190" cy="40" r="12" fill="#3b2a8f" /><path d="M170 92c2-20 10-30 20-30s18 10 20 30z" fill="#7f6bff" /><path className="rays" d="M150 72c10-6 20-6 20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /></>,
  rival: <>{sky('#ffe3e0', '#ffc2bb')}<rect x="80" y="44" width="40" height="52" fill="#3b2a8f" /><rect x="196" y="14" width="52" height="82" fill="#8f1f17" />{[0, 1, 2, 3].map((i) => <rect key={i} x="206" y={24 + i * 16} width="32" height="6" fill="#ff8a80" />)}<path d="M128 70h56" stroke="#d93d33" strokeWidth="4" strokeDasharray="6 6" /></>,
  outage: <>{sky('#ffe3e0', '#ffd0ca')}{[0, 1, 2].map((i) => <g key={i}><rect x={110 + i * 36} y="26" width="28" height="64" rx="4" fill="#3d3480" />{[0, 1, 2].map((j) => <circle key={j} className="blink" style={{ animationDelay: `${(i + j) * 0.2}s` }} cx={124 + i * 36} cy={38 + j * 16} r="3" fill={i === 1 ? '#ff5f5f' : '#7ef0b5'} />)}</g>)}<path d="M228 20l-12 26h12l-10 26" stroke="#d93d33" strokeWidth="5" fill="none" strokeLinejoin="round" /></>,
  security: <>{sky('#ece7ff', '#d8cfff')}<path d="M160 12l40 14v24c0 22-18 36-40 42-22-6-40-20-40-42V26z" fill="#5b44e6" /><rect x="148" y="46" width="24" height="20" rx="3" fill="#ffd77a" /><path d="M152 46v-6a8 8 0 0116 0v6" stroke="#ffd77a" strokeWidth="4" fill="none" /></>,
  media: <>{sky('#e2f2ff', '#bfe3ff')}<rect x="120" y="30" width="80" height="50" rx="8" fill="#0f4d7a" /><circle cx="160" cy="55" r="16" fill="#8fd3ff" /><circle cx="160" cy="55" r="8" fill="#0f4d7a" /><rect x="132" y="22" width="20" height="10" rx="3" fill="#0f4d7a" /><path className="rays" d="M216 30l16-8M218 52h18M216 74l16 8" stroke="#0f4d7a" strokeWidth="4" strokeLinecap="round" /></>,
  reg: <>{sky('#ece7ff', '#ddd4ff')}<rect x="118" y="14" width="70" height="80" rx="4" fill="#fdfbff" />{[0, 1, 2, 3].map((i) => <rect key={i} x="128" y={28 + i * 12} width={50 - (i % 2) * 14} height="5" rx="2" fill="#c9bdf0" />)}<circle cx="206" cy="62" r="20" fill="none" stroke="#d93d33" strokeWidth="5" /><text x="206" y="68" textAnchor="middle" fontSize="14" fontWeight="800" fill="#d93d33">GST</text></>,
  support: <>{sky('#dcf7ef', '#b8efdf')}<rect x="96" y="18" width="80" height="36" rx="14" fill="#0d8571" /><path d="M112 54l-6 12 16-12" fill="#0d8571" /><rect x="148" y="46" width="80" height="36" rx="14" fill="#fdfbff" /><path d="M212 82l6 10-16-10" fill="#fdfbff" />{[0, 1, 2].map((i) => <circle key={i} className="typing" style={{ animationDelay: `${i * 0.18}s` }} cx={176 + i * 14} cy="64" r="3.5" fill="#0d8571" />)}</>,
  product: <>{sky('#dcf7ef', '#c2f0e2')}<rect x="104" y="18" width="112" height="64" rx="6" fill="#1d1745" /><rect x="112" y="26" width="96" height="48" rx="3" fill="#8fd3ff" /><rect x="92" y="82" width="136" height="8" rx="4" fill="#3d3480" /><rect x="120" y="36" width="40" height="6" rx="3" fill="#fdfbff" /><rect x="120" y="48" width="64" height="6" rx="3" fill="#fdfbff" /><circle className="blink" cx="194" cy="62" r="7" fill="#ffb52e" /></>,
  life: <>{sky('#fde9dc', '#fbd2b8')}<path d="M110 50l50-34 50 34v42H110z" fill="#fff3dc" /><path d="M100 54l60-42 60 42" stroke="#d9534f" strokeWidth="8" fill="none" strokeLinejoin="round" /><rect x="148" y="62" width="24" height="30" fill="#c67a00" /><rect x="122" y="60" width="18" height="16" fill="#8fd3ff" /><rect x="180" y="60" width="18" height="16" fill="#8fd3ff" /></>,
};
