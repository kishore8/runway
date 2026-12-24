// The city's light at each time of day. Day keeps the numbers it always had. Dusk is a low, warm sun with cool
// shadows and the first lit windows. Night is moonlight: the sun's part falls to a cool glow, and windows, signs and
// street lamps do the work. Plain numbers in and out, so it is tested without three.js (tests/daylight.test.ts);
// loop3D in game-ui.ts eases from one to the next and puts the numbers on the lights.

export type Light = {
  /** 0..1, how much of the city theme's own daytime sky shows; the wet pavement reads 1 - day */
  day: number;
  /** where the sun or moon stands, in turns: 0 is the horizon, 0.25 is overhead */
  angle: number;
  sun: number;
  sunCol: number;
  /** the light from the sky above and the ground below (what fills the shadows) */
  fill: number;
  skyCol: number;
  groundCol: number;
  env: number;
  /** how far the top of the sky and the horizon (and so the haze) leave the theme's colours for these */
  topCol: number;
  topMix: number;
  horCol: number;
  horMix: number;
  /** glow: windows, signs, lamp bulbs, the pool of light under each lamp, and the bloom around all of them */
  win: number;
  sign: number;
  lamp: number;
  pool: number;
  bloom: number;
};
export type Sky = { weather?: boolean; lightsOut?: boolean };

export const DAY = 0,
  DUSK = 1,
  NIGHT = 2;
const COLOURS = ['sunCol', 'skyCol', 'groundCol', 'topCol', 'horCol'] as const;

/* Day, by the formulas the city has always used (d is the daylight, lower in rain). */
function day(weather: boolean): Light {
  const d = 0.91 * (weather ? 0.84 : 1);
  return {
    day: d,
    angle: 0.17,
    sun: (0.15 + 2.1 * d) * (weather ? 0.72 : 1),
    sunCol: 0xfff0d6,
    fill: 0.13 + 0.94 * d + (weather ? 0.12 : 0),
    skyCol: 0xdfe9ff,
    groundCol: 0x6b5530,
    env: 0.06 + 0.3 * d,
    topCol: 0x5aa9e6,
    topMix: 0,
    horCol: 0xdff1ff,
    horMix: 0,
    win: (1 - d) * 0.55,
    sign: 0.2 + (1 - d) * 0.5,
    lamp: 0,
    pool: 0,
    bloom: 0.08 + (1 - d) * 0.25,
  };
}
/* Golden hour: a strong orange sun low in the sky, lavender in the shadows, a peach horizon. Lamps come on. */
const DUSK_LIGHT: Light = {
  day: 0.55,
  angle: 0.035,
  sun: 2.3,
  sunCol: 0xff9a52,
  fill: 0.62,
  skyCol: 0xb9a8e6,
  groundCol: 0x7a4c3a,
  env: 0.16,
  topCol: 0x5b63b0,
  topMix: 0.75,
  horCol: 0xffb07a,
  horMix: 0.8,
  win: 0.7,
  sign: 0.5,
  lamp: 1.4,
  pool: 0.4,
  bloom: 0.22,
};
/* Night: a cool moon high enough to keep shadows short, a dim blue fill so every building still reads, and the
   lights people switch on. */
const NIGHT_LIGHT: Light = {
  day: 0.08,
  angle: 0.11,
  sun: 0.55,
  sunCol: 0x9fb8ff,
  fill: 0.5,
  skyCol: 0x41568f,
  groundCol: 0x141a2b,
  env: 0.05,
  topCol: 0x070c20,
  topMix: 0.95,
  horCol: 0x1a2748,
  horMix: 0.92,
  win: 1.7,
  sign: 0.85,
  lamp: 2.6,
  pool: 1,
  bloom: 0.5,
};

/** The light for a time of day (0 Day, 1 Dusk, 2 Night). Rain dims it; a company that has shut down goes dark. */
export function lightFor(mood: number, sky: Sky = {}): Light {
  if (sky.lightsOut) return { ...NIGHT_LIGHT, sun: 0.4, fill: 0.36, win: 0, sign: 0.2, lamp: 0, pool: 0, bloom: 0.1 };
  if (mood !== DUSK && mood !== NIGHT) return day(!!sky.weather);
  const base = mood === DUSK ? DUSK_LIGHT : NIGHT_LIGHT;
  if (!sky.weather) return base;
  return { ...base, day: base.day * 0.84, sun: base.sun * 0.72, fill: base.fill + 0.08 };
}

const channel = (a: number, b: number, shift: number, k: number) => {
  const x = (a >> shift) & 255,
    y = (b >> shift) & 255;
  return Math.round(x + (y - x) * k) << shift;
};
/** A colour between two colours (0xrrggbb). */
export const mixColour = (a: number, b: number, k: number) =>
  channel(a, b, 16, k) | channel(a, b, 8, k) | channel(a, b, 0, k);

/** The light part of the way from one light to another (k from 0 to 1). */
export function mixLight(from: Light, to: Light, k: number): Light {
  const out: any = {};
  for (const key of Object.keys(to) as (keyof Light)[])
    out[key] = (COLOURS as readonly string[]).includes(key)
      ? mixColour(from[key], to[key], k)
      : from[key] + (to[key] - from[key]) * k;
  return out as Light;
}
const same = (a: Light, b: Light) => (Object.keys(a) as (keyof Light)[]).every((key) => a[key] === b[key]);

/** A change of light under way: where it started, where it is going, how far along (p, 0 to 1), and the light now. */
export type Fade = { from: Light; to: Light; p: number; now: Light };
/**
 * One frame of a change of light. `to` is the light wanted; k is how much of the remaining way to go this frame
 * (1 jumps). When the wanted light changes mid-way, the change starts again from the light on screen, so nothing
 * snaps. p reaches exactly 1 when it has arrived, and the caller can stop updating the lights.
 */
export function fadeLight(fade: Fade | null | undefined, to: Light, k: number): Fade {
  if (!fade || k >= 1) return { from: to, to, p: 1, now: to };
  if (!same(fade.to, to)) fade = { from: fade.now, to, p: 0, now: fade.now };
  if (fade.p >= 1) return fade;
  const p = fade.p + (1 - fade.p) * Math.max(0, k);
  return p > 0.995 ? { from: to, to, p: 1, now: to } : { from: fade.from, to, p, now: mixLight(fade.from, to, p) };
}
