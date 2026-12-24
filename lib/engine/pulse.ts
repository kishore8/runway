/*
 * How morale and hype behave once there is a campus.
 *
 * They used to fill up and stay full: cafés and gyms added morale without end, and only a team below 20 made any difference.
 * By the second year both stood near 100, so an option that cost morale or hype cost nothing, and there was nothing to weigh.
 *
 * Now each has a level it settles at, and a decision moves it away from there for a few months:
 *   - morale settles where the workplace puts it: rooms and HR lift it, size and an overloaded support team pull it down;
 *   - hype settles where the product can back it up. Above that, people arrive expecting more than they get, and some leave.
 * And both matter all the way up and down, not only at the bottom.
 *
 * Pure: core.ts passes the company in. A campus month is 120 seconds.
 */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type Workplace = { people: number; cafes: number; gyms: number; hr: number; /** share of customers support can handle */ support: number; /** training floors */ school: number };
/** Where morale settles if nothing else happens. */
export function moraleRest(w: Workplace): number {
  const rooms = w.cafes + 1.4 * w.gyms + 0.7 * w.hr + w.school, need = 2.5 + w.people / 60;
  return clamp(50 + 27 * (1 - Math.exp(-rooms / need)) - clamp(3 * Math.log2(Math.max(1, w.people) / 25), 0, 12) - 14 * (1 - clamp(w.support, 0, 1)), 20, 82);
}
/** What holds it there, strongest first, in words for the Company page. */
export function moraleWhy(w: Workplace): string {
  const out: [number, string][] = [
    [14 * (1 - clamp(w.support, 0, 1)), 'support is overloaded'],
    [clamp(3 * Math.log2(Math.max(1, w.people) / 25), 0, 12), 'the company is large, and people know fewer faces'],
    [27 * Math.exp(-(w.cafes + 1.4 * w.gyms + 0.7 * w.hr + w.school) / (2.5 + w.people / 60)), 'there is little for the team outside their desks'],
  ];
  const top = out.sort((a, b) => b[0] - a[0])[0];
  return top[0] >= 4 ? top[1] : '';
}
/** Morale after dt seconds: a fifth of the gap closes each month. */
export const moraleStep = (now: number, rest: number, dt: number) => now + (rest - now) * (1 - Math.pow(0.82, dt / 120));

/** The hype this product can live up to. An average product (1.0) backs up 58. */
export const hypeEarned = (quality: number) => clamp(58 + (quality - 1) * 75, 25, 88);
/** Hype after dt seconds. It always fades a little; far above what is earned it fades fast. A studio slows it. */
export function hypeStep(now: number, earned: number, studios: number, dt: number): number {
  const over = Math.max(0, now - earned), month = Math.max(0.4, 2.4 - 0.45 * studios) + over * 0.12;
  const next = now > 15 ? Math.max(15, now - (month * dt) / 120) : now;
  return next < Math.min(60, earned) && studios ? Math.min(60, next + (0.72 * studios * dt) / 120) : next;
}

/** How well the team works: 1 at 70, a tenth better when flying, a third worse when broken. */
export const workRate = (morale: number) => clamp(0.65 + morale / 200, 0.65, 1.12) * (morale < 20 ? 0.5 : 1);
/** The same, for the quality of what they build. */
export const craft = (morale: number) => clamp(0.83 + (0.17 * morale) / 70, 0.83, 1.06);
/** Extra customers lost because the team is worn out: none from 60 up, half as many again at zero. */
export const wornOut = (morale: number) => 1 + clamp((60 - morale) / 60, 0, 1) * 0.5;
/** The hype that still brings customers: a little past what the product has earned, and no more. */
export const hypeThatWorks = (hype: number, earned: number) => Math.min(hype, earned + 6);
/** An ad from a company people have heard of works better: a fifth less for a stranger, a tenth more for a well-known name. */
export const nameHelps = (hype: number, earned: number) => 0.74 + 0.5 * (hypeThatWorks(hype, earned) / 100);
/** Extra customers lost because the product does not match the noise. */
export const letDown = (hype: number, earned: number) => 1 + clamp((hype - earned - 8) / 40, 0, 1) * 0.45;
