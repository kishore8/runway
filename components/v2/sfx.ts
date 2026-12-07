// Sound and touch: small synthesised cues (no audio files) and phone vibration for big moments.
// Off when the player mutes it, quiet by default, and never during reduced-motion preference for haptics.
type Cue = 'tap' | 'good' | 'bad' | 'month' | 'win' | 'coin';
let ctx: AudioContext | null = null;
let muted = (() => { try { return localStorage.getItem('runway-sound') === 'off'; } catch { return false; } })();
const subs = new Set<(m: boolean) => void>();

export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; try { localStorage.setItem('runway-sound', m ? 'off' : 'on'); } catch { /* private mode */ } subs.forEach((f) => f(m)); }
export function onMute(f: (m: boolean) => void) { subs.add(f); return () => { subs.delete(f); }; }

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + at);
  g.gain.setValueAtTime(0, ctx.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + dur + 0.02);
}

const SEQ: Record<Cue, [number, number, number, OscillatorType?, number?][]> = {
  tap: [[660, 0, 0.05, 'triangle', 0.04]],
  coin: [[988, 0, 0.08, 'square', 0.03], [1319, 0.07, 0.14, 'square', 0.03]],
  good: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.22]],
  bad: [[196, 0, 0.25, 'sawtooth', 0.04], [147, 0.15, 0.35, 'sawtooth', 0.035]],
  month: [[392, 0, 0.09, 'triangle', 0.05], [523, 0.08, 0.16, 'triangle', 0.05]],
  win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.4]],
};
const BUZZ: Partial<Record<Cue, number[]>> = { good: [20], bad: [60, 40, 60], win: [30, 50, 30, 50, 80], month: [12] };

export function play(c: Cue) {
  if (muted || typeof window === 'undefined') return;
  try {
    ctx = ctx || new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [f, at, d, t, v] of SEQ[c]) tone(f, at, d, t, v);
  } catch { /* no audio */ }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && BUZZ[c] && 'vibrate' in navigator) try { navigator.vibrate(BUZZ[c]!); } catch { /* not allowed */ }
}
