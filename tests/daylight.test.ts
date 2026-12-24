import test from 'node:test';
import assert from 'node:assert/strict';
import { lightFor, fadeLight, mixLight, mixColour, DAY, DUSK, NIGHT } from '../lib/client/daylight.ts';

const lum = (c: number) => (((c >> 16) & 255) * 0.2126 + ((c >> 8) & 255) * 0.7152 + (c & 255) * 0.0722) / 255;
const red = (c: number) => (c >> 16) & 255,
  blue = (c: number) => c & 255;

test('Day keeps the light the city has always had', () => {
  const d = lightFor(DAY);
  assert.ok(Math.abs(d.sun - (0.15 + 2.1 * 0.91)) < 1e-9);
  assert.ok(Math.abs(d.fill - (0.13 + 0.94 * 0.91)) < 1e-9);
  assert.equal(d.sunCol, 0xfff0d6);
  assert.equal(d.topMix, 0);
  assert.equal(d.horMix, 0);
  assert.equal(d.lamp, 0);
  assert.equal(d.pool, 0);
  const rain = lightFor(DAY, { weather: true });
  assert.ok(rain.sun < d.sun && rain.day < d.day);
});

test('each time of day is darker than the one before, and its lights are brighter', () => {
  for (const weather of [false, true]) {
    const [d, k, n] = [DAY, DUSK, NIGHT].map((m) => lightFor(m, { weather }));
    const lit = (l: any) => l.sun * lum(l.sunCol) + l.fill * lum(l.skyCol);
    assert.ok(lit(d) > lit(k) && lit(k) > lit(n), `daylight falls (${weather ? 'rain' : 'clear'})`);
    assert.ok(d.day > k.day && k.day > n.day);
    for (const glow of ['win', 'sign', 'lamp', 'pool', 'bloom'] as const)
      assert.ok(d[glow] < k[glow] && k[glow] < n[glow], `${glow} rises towards night`);
  }
});

test('Dusk is warm and Night is cool, and Night still shows the buildings', () => {
  const k = lightFor(DUSK),
    n = lightFor(NIGHT);
  assert.ok(red(k.sunCol) > blue(k.sunCol) + 60, 'a warm sun at dusk');
  assert.ok(blue(k.skyCol) > red(k.skyCol), 'cool shadows at dusk');
  assert.ok(blue(n.sunCol) > red(n.sunCol), 'moonlight is cool');
  assert.ok(n.fill >= 0.4, 'enough fill at night to read every building');
  assert.ok(n.topMix > 0.9 && lum(n.topCol) < 0.08, 'a dark sky at night');
});

test('a company that has shut down goes dark whatever the time of day', () => {
  for (const mood of [DAY, DUSK, NIGHT]) {
    const l = lightFor(mood, { lightsOut: true });
    assert.equal(l.win, 0);
    assert.equal(l.lamp, 0);
    assert.equal(l.pool, 0);
    assert.ok(l.sun < lightFor(NIGHT).sun);
  }
});

test('a change of light arrives, never overshoots, and restarts from what is on screen', () => {
  const day = lightFor(DAY),
    night = lightFor(NIGHT),
    dusk = lightFor(DUSK);
  assert.equal(fadeLight(null, day, 0.1).now, day, 'the first frame jumps');
  assert.equal(fadeLight(fadeLight(null, day, 1), night, 1).now, night, 'reduced motion jumps');
  let f = fadeLight(null, day, 1);
  let frames = 0;
  let last = day.sun;
  do {
    f = fadeLight(f, lightFor(NIGHT), 1 - Math.exp(-5 / 60));
    assert.ok(f.now.sun <= last + 1e-9 && f.now.sun >= night.sun - 1e-9, 'the sun only goes down');
    last = f.now.sun;
    frames++;
  } while (f.p < 1 && frames < 600);
  assert.ok(frames < 120, `arrives in under two seconds at 60 frames a second (${frames})`);
  assert.deepEqual(f.now, night);
  // turn to Dusk half-way to Night: it starts from the light on screen, not from Day or Night
  let g = fadeLight(null, day, 1);
  for (let i = 0; i < 10; i++) g = fadeLight(g, night, 0.08);
  const mid = g.now.sun;
  g = fadeLight(g, dusk, 0.08);
  assert.ok(Math.abs(g.now.sun - mid) < Math.abs(dusk.sun - mid) * 0.1, 'no jump when the wanted light changes');
  // a slow frame (k = 0) and the same light asked for again change nothing
  const still = fadeLight(null, day, 1);
  assert.equal(fadeLight(still, lightFor(DAY), 0.3), still);
});

test('colours mix channel by channel', () => {
  assert.equal(mixColour(0x000000, 0xffffff, 0), 0x000000);
  assert.equal(mixColour(0x000000, 0xffffff, 1), 0xffffff);
  assert.equal(mixColour(0xff0000, 0x0000ff, 0.5), 0x800080);
  const half = mixLight(lightFor(DAY), lightFor(NIGHT), 0.5);
  assert.ok(half.sun < lightFor(DAY).sun && half.sun > lightFor(NIGHT).sun);
});
