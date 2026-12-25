import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PACKS } from '../lib/engine/countries/index.ts';
import { LOCAL } from '../lib/engine/countries/local.ts';
import { LINEUP } from '../lib/engine/countries/sectors.ts';
import { INVESTORS } from '../lib/india/data/money.ts';

/* Names this game made up that turned out to be a real firm, company or app (a web search on 25 December 2026, not a
   trademark search). They were replaced, and none may come back as the name of a company, an investor, a buyer or a
   rival. Several are also ordinary words ("Tally", "Bastion", "Brisk", "Oasis", "Saathi", "Jaldi"), so this checks the
   name lists only, never the prose. Saved companies keep whatever names they already hold. */
const RETIRED = [
  // investors
  'Banyan Tree Ventures', 'Monsoon Partners', 'Northwind Partners', 'Tailwind Partners', 'Pacific Ridge Capital', 'Indus Strategic',
  'Daybreak Ventures', 'Plains Capital', 'Marigold Partners', 'Granite Hill', 'Heritage Family Office', 'Blue Harbour Partners',
  'Ironwood Activist Fund', 'Redwood Capital', 'Foxglove Capital', 'Kestrel Ventures', 'British Growth Fund', 'Merlion Capital',
  'Equator Ventures', 'Dune Capital', 'Skyline Ventures', 'Emirates Growth Fund', 'Lagos Angel Network',
  // buyers and private equity
  'Meridian Group', 'Lakeshore Ventures', 'Cascade Partners', 'Liberty Holdings', 'Mercia Ventures', 'Lion Ventures', 'Orchid Partners',
  'Atlas Ventures', 'Baobab Partners', 'Atlas Holdings', 'Brightline Group', 'Kingsway Group', 'Orchard Capital Group', 'Northgate Capital',
  'Summit Partners', 'Bluewater Equity', 'Harbour Equity', 'Greystone Partners', 'Ashdown Capital', 'Oasis Equity',
  // rivals
  'Fatafat', 'Jaldi', 'Tezz', 'Jhakaas', 'Kwiky', 'Saathi', 'Chaloo', 'Turant', 'Swiftly', 'Rushr', 'Cartwheel', 'Zesty Labs', 'Nimbl',
  'Dashly', 'Hustl', 'Pronto', 'Pronto UK', 'Brisk', 'Nippy', 'Quickstep', 'Zoom Zoom', 'Kiasu Labs', 'Shiok', 'Zoomz', 'Lion Labs', 'Fastrak',
  'Yalla', 'Najm', 'Sahm', 'Falcon Labs', 'Marhaba', 'Burj Labs', 'Wasl', 'Kiakia', 'Oya', 'Gbedu', 'Sharp-Sharp',
  // the name a new company is offered
  'Jhatpat', 'Bachat', 'Tickit', 'VoltRide', 'SuryaGhar', 'Zipmart', 'HomePlate', 'Stride Lab', 'Brieflane', 'Ledgerline', 'Bastion',
  'Good Boy Kitchen', 'Keen Edge', 'Tally', 'Kinly', 'QuickKart', 'BooksBay', 'Swiftlane', 'Clearbook', 'Hop Express', 'Flatfair', 'Splitpay',
  'Greenledger', 'Dune Labs', 'Qist', 'Sawt AI', 'Ustaz', 'Shams Power', 'Nakheel Treats', 'QuickMarket', 'MarketPay', 'Sendhome', 'Haulmate',
  'ChopNow', 'Alafia', 'SunBox',
  // other companies: second ventures, takeover targets, deals
  'Zipkart', 'PayNest', 'LedgerLoop', 'GlowLab', 'BrewBay', 'StrideUp', 'SwiftPay', 'BillBee', 'QuizQuest', 'MealMate', 'BeanBox',
  'Namaste Labs', 'Fastlane', 'DermaDew',
];
const src = (f: string) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const quoted = (s: string) => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
/* the text between two markers in a file: one list, or one block of lists */
const cut = (s: string, from: string, to: string) => {
  const a = s.indexOf(from);
  assert.ok(a >= 0, `"${from}" was found`);
  const b = s.indexOf(to, a + from.length);
  assert.ok(b > a, `"${from}" ends`);
  return s.slice(a + from.length, b);
};
const core = src('lib/engine/core.ts');
const LISTS: Record<string, string[]> = {
  'core.ts RIVALS': quoted(cut(core, 'const RIVALS = [', '];')),
  'core.ts BRANDS': quoted(cut(core, 'const BRANDS = [', '];')),
  'core.ts ACQ': quoted(cut(core, 'const ACQ = [', '];')),
  'core.ts EXB and EXPE': quoted(cut(core, 'const EXB: any = {', 'EXPE: any = {')).concat(quoted(cut(core, 'EXPE: any = {', '};\n'))),
  'core.ts activist funds': quoted(cut(core, 'const fund = [', ']')),
  'core.ts INV': [...cut(core, 'const INV = [', 'const LEADS = [').matchAll(/\bn: (['"])(.*?)\1,/g)].map((m) => m[2]),
  'core.ts starter names': [...core.matchAll(/\bco: '([^']+)'/g)].map((m) => m[1]),
  'partners.ts funds': quoted(cut(src('lib/engine/partners.ts'), 'const profiles: Profile[] = [', '];\n')),
  'india investors': INVESTORS.flatMap((i) => [i.name, i.firm]),
};
for (const [id, p] of Object.entries(PACKS) as [string, any][]) {
  LISTS[`${id} investors`] = Object.values(p.inv).map((v: any) => v.n);
  LISTS[`${id} buyers`] = p.acq;
  LISTS[`${id} starter names`] = Object.values(p.sectors).map((v: any) => v.co);
}
for (const [id, l] of Object.entries(LOCAL)) LISTS[`${id} rivals`] = l.rivals;
for (const [id, l] of Object.entries(LINEUP)) LISTS[`${id} line-up starter names`] = l.filter((e: any) => typeof e !== 'string').map((e: any) => e.co);

test('the name lists were all found, at the sizes the dice expect', () => {
  /* a pick from a list depends on how long the list is, so a rename keeps each list the same length */
  assert.equal(LISTS['core.ts RIVALS'].length, 12);
  assert.equal(LISTS['core.ts BRANDS'].length, 24);
  assert.equal(LISTS['core.ts ACQ'].length, 4);
  assert.equal(LISTS['core.ts EXB and EXPE'].length, 5 * 4 + 6 * 4);
  assert.equal(LISTS['core.ts activist funds'].length, 4);
  assert.ok(LISTS['core.ts INV'].length >= 10 && LISTS['core.ts starter names'].length >= 10);
  assert.equal(LISTS['partners.ts funds'].length, 20 * 7);
  for (const id of Object.keys(LOCAL)) assert.equal(LISTS[`${id} rivals`].length, 10, id);
  for (const [k, v] of Object.entries(LISTS)) assert.ok(v.length >= 4 && v.every((n) => typeof n === 'string' && n), k);
});

test('no retired name is used as a company, investor, buyer or rival', () => {
  const gone = new Set(RETIRED);
  /* "Pacific Ridge Capital (Singapore)" is still Pacific Ridge Capital */
  const bare = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '');
  for (const [k, names] of Object.entries(LISTS)) for (const n of names) assert.ok(!gone.has(n) && !gone.has(bare(n)), `${k}: "${n}" was retired because a real one exists`);
});

test('the story rival has one name: the cast list, the story lines and the swap abroad agree', () => {
  const name = /r: 'Founder, ([^']+)'/.exec(core)?.[1];
  assert.ok(name && !RETIRED.includes(name), 'the rival founder has a company');
  assert.ok(LISTS['core.ts RIVALS'].includes(name!), 'and it is one of the rivals');
  assert.ok(src('lib/engine/systems/cast.ts').includes(`sw('${name}', LOC().rivals[0])`), 'abroad it becomes the local rival');
  assert.ok(src('lib/engine/stories.ts').includes(`offers from ${name} this week`), 'the poaching story names the same company');
});

test('a company bought into is the same length as the one it replaced', () => {
  /* portfolioMonth in core.ts reads the length of a portfolio company's name, so these were replaced letter for letter in count */
  const was = ['Zipkart', 'PayNest', 'LedgerLoop', 'LearnLark', 'ThaliBox', 'ShaveDaily', 'CrunchCo', 'GlowLab', 'BrewBay', 'StrideUp', 'CartNinja', 'SwiftPay',
    'BillBee', 'QuizQuest', 'MealMate', 'TrimTribe', 'SnackNest', 'DermaDew', 'BeanBox', 'SoleSpark', 'Fastlane', 'Tiffin Tech', 'Namaste Labs', 'Chai Capital'];
  assert.deepEqual(LISTS['core.ts BRANDS'].map((n) => n.length), was.map((n) => n.length));
});
