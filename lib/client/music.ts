/*
 * Quiet music, off until somebody turns it on. It is made as it plays, from a few soft notes and no recordings, so it
 * adds nothing to what a phone downloads. What it plays follows how the company is: open and slow when things are
 * steady, moving when it is growing, low and sparse when money is short.
 *
 * `mood` and `bar` are plain rules (tests/music.test.ts); `music()` plays them and is the only part that touches sound.
 */
export type Mood = 'steady' | 'growing' | 'tight';
export type Tone = {
  /** pitch */ f: number;
  /** seconds into the bar */ at: number;
  /** seconds long */ d: number;
  /** 0 to 1 */ v: number;
};
export const BAR = 6;
export function mood(x: { runway: number; growth: number; cash: number }): Mood {
  return x.cash < 0 || x.runway < 4 ? 'tight' : x.growth > 0.04 ? 'growing' : 'steady';
}
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
/* chords as semitones from the bottom note, one to a bar; nothing in them pulls anywhere, so it can stop at any time */
const CHORDS: Record<Mood, number[][]> = {
  steady: [
    [48, 55, 64, 71],
    [45, 55, 60, 67],
    [41, 57, 60, 67],
    [43, 55, 62, 69],
  ],
  growing: [
    [48, 55, 64, 67],
    [43, 55, 59, 67],
    [45, 57, 60, 64],
    [41, 53, 60, 69],
  ],
  tight: [
    [45, 52, 60],
    [41, 53, 60],
    [43, 50, 58],
    [40, 52, 59],
  ],
};
/** One bar: a held chord, and over it a few single notes that are never the same four bars running. */
export function bar(m: Mood, n: number): Tone[] {
  const c = CHORDS[m][n % 4],
    out: Tone[] = c.map((k, i) => ({ f: hz(k), at: i * 0.12, d: BAR * 1.15, v: i ? 0.5 : 0.7 }));
  const beats = m === 'growing' ? 6 : m === 'steady' ? 3 : 1;
  for (let b = 0; b < beats; b++) {
    const pick = (n * 7 + b * 5 + Math.floor(n / 4) * 3) % (c.length + 1);
    if (pick < c.length) out.push({ f: hz(c[pick] + 12), at: 0.8 + b * (BAR / (beats + 0.6)), d: 1.6, v: 0.32 });
  }
  return out;
}
/** Plays while `on()` says so and the page is in front. `now()` is asked for the mood at each bar. */
export function music(ctx: () => any, now: () => Mood, on: () => boolean) {
  let timer: any = null,
    n = 0,
    out: any = null;
  const LOUD = 0.05;
  const play = () => {
    timer = null;
    if (!on() || document.hidden) return stop();
    try {
      const c = ctx();
      if (!out) {
        out = c.createGain();
        out.gain.value = 0.0001;
        const soft = c.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 1400;
        out.connect(soft);
        soft.connect(c.destination);
        out.gain.exponentialRampToValueAtTime(LOUD, c.currentTime + 3);
      }
      const t0 = c.currentTime + 0.05;
      for (const x of bar(now(), n++)) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = 'sine';
        o.frequency.value = x.f;
        g.gain.setValueAtTime(0.0001, t0 + x.at);
        g.gain.exponentialRampToValueAtTime(x.v, t0 + x.at + Math.min(1.2, x.d * 0.3));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + x.at + x.d);
        o.connect(g);
        g.connect(out);
        o.start(t0 + x.at);
        o.stop(t0 + x.at + x.d + 0.05);
      }
    } catch {
      return;
    }
    timer = setTimeout(play, BAR * 1000);
  };
  const stop = () => {
    clearTimeout(timer);
    timer = null;
    if (out) {
      const g = out;
      out = null;
      try {
        const c = ctx();
        g.gain.cancelScheduledValues(c.currentTime);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8);
        setTimeout(() => g.disconnect(), 1000);
      } catch {
        /* the sound was never started */
      }
    }
  };
  return {
    start: () => {
      if (!timer && on()) play();
    },
    stop,
    playing: () => !!timer,
  };
}
