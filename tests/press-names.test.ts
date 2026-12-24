import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUTLET, pressStep } from '../lib/engine/press.ts';

/* Real publications. The game must never show one of these saying something it made up about a company. The first thirty
   are the names this file used until 24 December 2026; the rest are other well-known ones a later edit might reach for. */
const REAL = [
  'Inc42', 'YourStory', 'The Ken', 'Economic Times', 'Mint', 'TechCrunch', 'The Information', 'Business Insider', 'Axios', 'Forbes',
  'Sifted', 'City A.M.', 'The Times', 'UKTN', 'Financial Times', 'Tech in Asia', 'The Business Times', 'DealStreetAsia', 'e27',
  'The Straits Times', 'Wamda', 'Gulf News', 'Arabian Business', 'Khaleej Times', 'The National', 'TechCabal', 'Techpoint Africa',
  'BusinessDay', 'Nairametrics', 'The Guardian',
  'Moneycontrol', 'Business Standard', 'The Hindu', 'Times of India', 'Hindustan Times', 'Entrackr', 'The Morning Context', 'NDTV',
  'CNBC', 'Bloomberg', 'Reuters', 'Fortune', 'Wall Street Journal', 'New York Times', 'The Verge', 'Wired', 'BBC', 'The Economist',
  'The Telegraph', 'Channel NewsAsia', 'Punch', 'Vanguard',
];
const has = (text: string, name: string) => new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z]|$)`, 'i').test(text);

test('no outlet in the game is a real publication', () => {
  const names = Object.values(OUTLET).flat();
  assert.equal(Object.keys(OUTLET).sort().join(), 'ae,in,ng,sg,uk,us');
  for (const list of Object.values(OUTLET)) assert.ok(list.length >= 3, 'each country has a few, so the same paper does not write every story');
  assert.equal(new Set(names).size, names.length, 'no name is used twice');
  for (const n of names) for (const r of REAL) assert.ok(!has(n, r) && !has(r, n), `"${n}" is, or contains, the real "${r}"`);
});

test('the file that writes press stories names no real publication anywhere', () => {
  const src = readFileSync(new URL('../lib/engine/press.ts', import.meta.url), 'utf8');
  /* "Mint", "Fortune", "Punch", "Vanguard", "Wired" and "The National" are also ordinary words: look for those as quoted names only */
  const plain = new Set(['Mint', 'Fortune', 'Punch', 'Vanguard', 'Wired', 'The National', 'The Times']);
  for (const r of REAL) assert.ok(plain.has(r) ? !src.includes(`'${r}'`) : !has(src, r), `press.ts mentions the real "${r}"`);
});

test('a press story reaches the inbox from a made-up outlet, in every country', () => {
  for (const ctry of Object.keys(OUTLET)) for (let mi = 30; mi < 60; mi++) {
    const got: any[] = [];
    const S: any = { clim: 1, phase: 'hq', mi, co: 'Jhatpat', inbox: [], users: 5000, trail: [{ mi, k: 'term', t: 'Signed a term sheet' }] };
    pressStep(S, { ctry, hh: (_k: string, n: number) => n * 7, inboxAdd: (m: any) => got.push(m), money: (n: number) => String(n), supCov: () => 1, mrr: () => 0 });
    assert.equal(got.length, 1, `${ctry}, month ${mi}`);
    assert.ok(OUTLET[ctry].includes(got[0].from), `${ctry}: from ${got[0].from}`);
    assert.ok(got[0].title.startsWith(got[0].from) && got[0].text.includes(got[0].from));
    for (const r of REAL) assert.ok(!has(`${got[0].title} ${got[0].text}`, r), `${ctry}: the story names the real "${r}"`);
  }
});
