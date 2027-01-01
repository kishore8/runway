/*
 * What a milestone looks and sounds like. Every one of them played the same four notes, at the moment it was earned,
 * which could be minutes before its banner came up from behind an open page; and most had the same star.
 *
 * Here each kind has a short tune of its own, played as its banner appears, and the ones that end a long piece of work
 * have a small scene drawn from the company itself: how many people, how many floors, how many years, who hands the
 * keys to whom. Words, notes and shapes only. lib/client/game-ui.ts plays and shows them; styles: `.ms-` in
 * app/monsoon.css, still under reduced motion.
 */

/** [pitches played together, seconds] */
export type Note = [number[], number];
const C4 = 262, D4 = 294, E4 = 330, G4 = 392, A4 = 440, C5 = 523, D5 = 587, E5 = 659, F5 = 698, G5 = 784, A5 = 880, C6 = 1047, E6 = 1319, G6 = 1568;
const TUNES: Record<string, Note[]> = {
  // money arrives: coins, then the chord they make
  round: [[[E6], 0.07], [[G6], 0.07], [[E6], 0.07], [[C5, E5, G5], 0.5]],
  // two voices that start apart and meet
  join: [[[C4, C6], 0.16], [[E4, A5], 0.16], [[G4, G5], 0.16], [[C5, E5], 0.46]],
  // a slow phrase that is put down and picked up again
  handover: [[[G5], 0.2], [[E5], 0.2], [[C5], 0.34], [[E5], 0.16], [[G5, C5], 0.5]],
  // one floor on another
  floors: [[[C4], 0.1], [[G4], 0.1], [[C5], 0.1], [[E5], 0.1], [[G5], 0.1], [[C5, G5, C6], 0.44]],
  // somewhere else: open fifths, no third
  abroad: [[[D4, A4], 0.2], [[G4, D5], 0.2], [[A4, E5], 0.44]],
  // long work finished: it takes its time and ends low
  long: [[[C5], 0.18], [[F5], 0.18], [[E5], 0.18], [[D5], 0.18], [[C4, G4, C5, E5], 0.8]],
  // a handshake
  hands: [[[E5], 0.12], [[E5, G5], 0.14], [[C5, E5], 0.36]],
  // somebody has gone
  left: [[[E4], 0.24], [[D4], 0.24], [[C4], 0.6]],
  rise: [[[C5], 0.1], [[E5], 0.1], [[G5], 0.1], [[C6], 0.3]],
};
const WHICH: Record<string, keyof typeof TUNES> = {
  round: 'round', listed: 'round', exit: 'round', spin: 'round', acq: 'join', merge: 'join', rebrand: 'join', priv: 'join', succ: 'handover', hq: 'floors', tower: 'floors', main: 'floors',
  abroad: 'abroad', global: 'abroad', venture: 'abroad', aim: 'long', unicorn: 'long', turf: 'long', pact: 'hands', team: 'hands', left: 'left',
};
export const tune = (kind: string): Note[] => TUNES[WHICH[kind] || 'rise'];

/** What a scene is drawn from. */
export type Facts = { people: number; floors: number; years: number; from: string; to: string; countries: number };
/** The facts of this company, for the scenes. Never fails on an old save. */
export function facts(s: any): Facts {
  const past = (s?.gens || []).slice(-1)[0], staff = Object.values(s?.staff || {}).reduce((n: number, x: any) => n + (Number(x) || 0), 0) as number;
  return {
    people: Math.max(1, staff + (s?.team || 0)),
    floors: Math.max(1, s?.b?.find((b: any) => b.t === 'hq')?.lvl || 1),
    years: Math.max(0, Math.floor((s?.mi || 0) / 12)),
    from: String(past?.name || ''),
    to: String(s?.name || ''),
    countries: 1 + (s?.abroad || []).filter((x: any) => x.live).length,
  };
}
const person = (x: number, y: number, c: string, h = 1, extra = '') =>
  `<g transform="translate(${x} ${y}) scale(${h})"${extra}><circle cy="-21" r="5" fill="#c98a5e"/><path d="M-6 0V-9Q-6-15 0-15Q6-15 6-9V0Z" fill="${c}"/></g>`;
const ground = '<path d="M0 104H320" stroke="#eeb87566" stroke-width="2"/>';
const COATS = ['#4f9fc4', '#e0975a', '#6fae86', '#b58ad0', '#d8b04e'];
const frame = (inner: string, say: string) => `<figure class="ms-scene"><svg viewBox="0 0 320 120" aria-hidden="true">${inner}</svg>${say ? `<figcaption>${say}</figcaption>` : ''}</figure>`;

/** The scene for the kinds that have one, '' for the rest. `esc` makes names safe to print. */
export function scene(kind: string, f: Facts, esc: (s: any) => string): string {
  const n = (x: number, one: string) => `${x} ${one}${x === 1 ? '' : 's'}`;
  if (kind === 'succ')
    return frame(
      `<path d="M128 104V34H192V104" fill="#22344f" stroke="#eeb875" stroke-width="2"/><path d="M136 104V42H184V104" fill="#ffd89a" opacity=".85"/>${ground}${person(104, 104, '#5b6f8c', 1.5, ' class="ms-out"')}${person(214, 104, '#e0975a', 1.5, ' class="ms-in"')}<g class="ms-keys" fill="none" stroke="#ffd35c" stroke-width="2.4"><circle cx="150" cy="74" r="5"/><path d="M155 74H170M165 74V79M170 74V78"/></g>`,
      f.from && f.to ? `${esc(f.from)}, then ${esc(f.to)}` : '',
    );
  if (kind === 'hq' || kind === 'tower') {
    const rows = Math.min(8, f.floors + 1), h = rows * 10;
    return frame(
      `${ground}<path d="M0 104V84H40V104M250 104V74H282V104M288 104V90H320V104" fill="#1b2b44"/><g class="ms-rise"><path d="M126 104V${104 - h}H194V104Z" fill="#2c4568" stroke="#eeb875" stroke-width="1.6"/>${Array.from({ length: rows * 5 }, (_, i) => `<path class="ms-lamp" style="animation-delay:${(0.3 + Math.floor(i / 5) * 0.14).toFixed(2)}s" d="M${131 + (i % 5) * 12.4} ${98 - Math.floor(i / 5) * 10}h8v4h-8Z" fill="#ffd89a"/>`).join('')}</g>`,
      '',
    );
  }
  if (kind === 'team') {
    const k = Math.min(12, f.people);
    return frame(`${ground}${Array.from({ length: k }, (_, i) => person(160 + (i - (k - 1) / 2) * 23, 104 - (i % 2) * 5, COATS[i % 5], 1.15, ` class="ms-pop" style="animation-delay:${(i * 0.06).toFixed(2)}s"`)).join('')}`, '');
  }
  if (kind === 'abroad' || kind === 'global')
    return frame(
      `<path d="M26 92Q160-24 294 92" fill="none" stroke="#eeb875" stroke-width="2" stroke-dasharray="4 5" class="ms-draw"/><path d="M10 104V82H24V72H40V104M276 104V66H290V78H308V104" fill="#2c4568" stroke="#eeb87588"/>${ground}<g class="ms-fly"><path d="M-9 0 9-5 4 5-1 2-3 7-4 1Z" fill="#fff3da"/></g>`,
      f.countries > 1 ? `Trading in ${n(f.countries, 'country').replace('countrys', 'countries')}` : '',
    );
  if (kind === 'aim') {
    // the years themselves: one step for each, and somebody at the top of them
    const k = Math.max(3, Math.min(10, f.years)), w = 220 / k;
    return frame(`${ground}${Array.from({ length: k }, (_, i) => `<path class="ms-pop" style="animation-delay:${(i * 0.09).toFixed(2)}s" d="M${40 + i * w} 104V${100 - (i + 1) * (60 / k)}h${w - 3}V104Z" fill="#2c4568" stroke="#eeb87588"/>`).join('')}${person(40 + (k - 0.5) * w, 40, '#e0975a', 1.3, ' class="ms-in"')}<path d="M${40 + (k - 0.1) * w} 40V14M${40 + (k - 0.1) * w} 14l18 6-18 6" stroke="#ffd35c" stroke-width="2.4" fill="#ffd35c"/>`, f.years ? `${n(f.years, 'year')} of the company` : '');
  }
  if (kind === 'pact')
    return frame(`<path d="M20 104V58H74V104M246 104V48H300V104" fill="#22344f" stroke="#eeb87588"/>${ground}${person(136, 104, '#4f9fc4', 1.6, ' class="ms-from-left"')}${person(184, 104, '#b58ad0', 1.6, ' class="ms-from-right"')}<path class="ms-lamp" style="animation-delay:.7s" d="M146 86H174" stroke="#c98a5e" stroke-width="5" stroke-linecap="round"/>`, '');
  if (kind === 'left')
    return frame(`${ground}<path d="M116 104V80H190V104M110 78H196" stroke="#8a9ab2" stroke-width="3" fill="none"/><path d="M210 104V86H232M232 104V62" stroke="#8a9ab2" stroke-width="3" fill="none"/><path d="M130 78V58L142 50" stroke="#8a9ab2" stroke-width="2.4" fill="none"/><path class="ms-dim" d="M140 46L150 54L172 78H118Z" fill="#ffd89a"/>`, '');
  return '';
}
