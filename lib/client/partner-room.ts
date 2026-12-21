// A small skyline behind the speaker. Geometry is stable between answers.
// Reuse the game's cast animation for the foreground portrait.
export const partnerColor = {
  growth: '#ffbc72',
  margin: '#86cfff',
  customers: '#ffac9a',
  team: '#c3a6ff',
};
export function room(city: string) {
  const seed = Array.from(city).reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 7);
  const windows = Array.from({ length: 16 }, (_, i) => {
    const h = 18 + (((seed % 97) + i * 41 + i * i * 11) % 59);
    return `<i style="height:${h}%;opacity:${0.4 + (i % 4) * 0.18}"></i>`;
  }).join('');
  return `<div class="partner-window" aria-hidden="true">${windows}</div>`;
}

// The face moves independently from the jacket and the office window.
export function partnerLook(id: string, hash: number, hair: string) {
  const long = [
    'kaveri',
    'deccan',
    'banyan',
    'bharat',
    'courtyard',
    'pebble',
    'sparkline',
    'daybreak',
    'delta',
    'kiln',
    'dharini',
    'strait',
    'tanjong',
    'passage',
    'orchard',
  ].includes(id);
  const cut = (hash >>> 10) % 4;
  const coat = ['#253e62', '#693c50', '#4b3d66', '#185362', '#473e48'][(hash >>> 15) % 5];
  const shape = [
    'M16 30Q10 12 25 11Q36 4 47 10L44 14Q51 18 47 31L42 21Q34 24 26 18Q23 24 16 30',
    'M17 32Q10 11 30 10Q50 9 47 31L43 25Q39 23 37 17Q33 25 21 25Z',
    'M17 31Q8 26 15 21Q11 13 21 13Q21 6 28 10Q33 3 38 10Q46 8 46 14Q54 18 47 30L41 20Q35 24 27 20Q24 24 20 23Z',
    'M16 31Q13 8 33 10Q49 11 48 32Q44 20 31 17Q19 21 16 31',
  ][cut];
  const back = long ? `<path d="M15 40Q7 11 32 11Q54 11 50 40L54 54H10Z" fill="${hair}"/>` : '';
  const top = `<path d="${shape}" fill="${hair}"/><path d="M20 18Q26 12 37 14" stroke="#fff" stroke-width="1.4" opacity=".15" fill="none"/>`;
  const glasses =
    hash % 3 === 0
      ? `<g stroke="#30263a" stroke-width="1.2" fill="#93bfff22"><rect x="20" y="29" width="10.7" height="8" rx="3"/><rect x="33.3" y="29" width="10.7" height="8" rx="3"/><path d="M31 32h2"/></g>`
      : '';
  const accessory = long
    ? '<g fill="#f4c26f"><circle cx="18" cy="38" r="1.2"/><circle cx="46" cy="38" r="1.2"/></g>'
    : cut === 2 || cut === 0
      ? `<path d="M18 34Q23 46 28 43Q32 42 36 43Q43 45 46 34Q44 50 32 50Q20 48 18 34" opacity=".85" fill="${hair}"/>`
      : '';
  return { top, back, coat, extra: glasses + accessory };
}

// Distance is measured in street crossings, with HQ facing the central crossing.
export function officeDirection(x: number, z: number): [number, number] {
  if (z !== 0) return [0, -Math.sign(z)];
  return x !== 0 ? [-Math.sign(x), 0] : [0, 0];
}
