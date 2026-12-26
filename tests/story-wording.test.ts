// Words that read the company: each test is a line a player was shown that could not be true of their company.
// Found by reading simulated games (pull request #121 lists them, with the seed each one came from).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E0 from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import * as W from '../lib/engine/story-words.ts';
import * as BD from '../lib/engine/board.ts';
import * as B from '../lib/engine/business.ts';
import { RARE, LATER } from '../lib/engine/consequences.ts';
import { LAUNCHES, launchesFor, accountWord } from '../lib/engine/accounts.ts';
import { storyArcs } from '../lib/engine/stories.ts';
import { storyHeart } from '../lib/engine/heart.ts';
import { CRISES } from '../lib/engine/crises.ts';
import { G_MORE } from '../lib/engine/scenarios.ts';
import { cofLines } from '../lib/engine/cofounder.ts';
import { pitchQs } from '../lib/engine/pitchq.ts';
import { shape } from '../lib/engine/mind/usual.ts';
import { areaOf } from '../lib/engine/skills.ts';

const E: any = E0;
const T0 = 1_800_000_000_000;
function campus(sector: string, o: any = {}, country = 'in') {
  E.setCountry(country);
  const city = country === 'in' ? 'Bengaluru' : E.PACKS[country].cities[0];
  const s: any = E.newGame({ name: 'A', co: 'K', city, sector, year: 2026, seed: 9, now: T0, demo: true, country } as any).state;
  s.phase = 'hq'; Object.assign(s, o); E.bindView(s); return s;
}
/* what a story card needs to know about the company, for the cards read here */
const G = (sector: string, arch: string, side: string) => ({
  S: () => ({ sector, phase: 'hq', mi: 30, goal: 2, users: 5000, co: 'K', flags: {} }), fl: () => undefined, ago: () => 99,
  arch: () => arch, makerSide: () => side, cname: (id: string) => id, fmt: String, money: String, prod: () => ({ u: 'bag', us: 'bags' }), heads: () => 9, staffN: () => 0,
});
const card = (cards: any[], id: string) => { const c = cards.find((x: any) => x.id === id); return { ...c, ...(c.build ? c.build() : {}) }; };
const said = (c: any) => [c.title, c.text, ...(c.lines || []).map((l: any) => l[1])].join(' ');

test('1. a company in one city is not told about "two of your biggest markets"', () => {
  const ban: any = RARE.find((r: any) => r.k === 'ban');
  assert.doesNotMatch(ban.make(0, { cities: 1 }).text, /two of your biggest markets/);
  assert.match(ban.make(0, { cities: 1 }).text, /in your home state\.$/);
  assert.match(ban.make(0, { cities: 3 }).text, /in two of your biggest markets\.$/);
});

test('2. a coffee roaster and a snack brand are not asked for a menu or a second kitchen, and get no letter about a hot meal', () => {
  for (const sector of ['coffee', 'chips']) {
    const mine = launchesFor('food', sector);
    assert.doesNotMatch(mine.map((l: any) => `${l.n} ${l.ask}`).join(' '), /menu|kitchen|their staff|other office/i, sector);
    // the same launches underneath, so a saved game and the balance do not move
    assert.deepEqual(mine.map(({ n, ask, ...rest }: any) => rest), LAUNCHES.food.map(({ n, ask, ...rest }: any) => rest), sector);
    const letter = card(storyHeart(G(sector, 'food', 'production')), 'h_letter');
    assert.match(letter.title, /^A letter from/);
    assert.doesNotMatch(said(letter), /meal|hot food|rider/, sector);
  }
  assert.match(launchesFor('food', 'food').map((l: any) => l.n).join(' '), /menu/, 'a cloud kitchen still has one');
  const chef = (sector: string) => said(card(storyArcs(G(sector, 'food', 'production')), 'fd3'));
  assert.doesNotMatch(chef('coffee') + chef('chips'), /chef|menu|hotel\b(?! chain)/);
  assert.match(chef('coffee'), /^Your head roaster has an offer from a hotel chain If your roast profiles.*half the blends/);
  assert.match(chef('chips'), /^Your food technologist has an offer from a bigger snack brand If your recipes.*half the flavours/);
  assert.match(chef('food'), /head chef/);
  // and the card still says why it came: the same reason the head chef's card gives
  for (const sector of ['coffee', 'chips', 'food']) {
    campus(sector, { users: 400_000 });
    const c = card(storyArcs(G(sector, 'food', 'production')), 'fd3');
    assert.match(E.whyNow({ title: c.title, text: c.text, lines: c.lines, arc: c.arc }).why, /people on the payroll/, sector);
  }
});

test('3. a company that makes goods has no "engineering" for the co-founder to carry, and no engineers to be poached', () => {
  assert.equal(W.makerSide('goods', 'brand'), 'production');
  assert.equal(W.makerSide('goods', 'food'), 'production');
  assert.equal(W.makerSide('goods', 'hardware'), 'engineering', 'an electric vehicle is engineered');
  assert.equal(W.makerSide('tech', 'food'), 'engineering', 'a food delivery app has engineers');
  const tired = (side: string) => card(storyArcs(G('skincare', 'brand', side)), 'cf3').text;
  assert.equal(tired('production'), 'She has been carrying production on her back. If she breaks, so does the product.');
  assert.match(tired('engineering'), /carrying engineering on her back/);
  assert.match(cofLines(tired('production'), 'm'), /^He has been carrying production on his back\. If he breaks/, 'and his pronouns follow');
  assert.match(cofLines(tired('production'), 'n'), /^They have been carrying production on their back\. If they break/);
  const poach: any = CRISES.find((c: any) => /top 3 engineers/.test(c.title));
  const goods = poach.dyn({ makerSide: 'production' }, poach);
  assert.doesNotMatch(goods.title + goods.text, /engineer/);
  assert.match(goods.text, /^Three of your best people got offers/);
  assert.equal(poach.dyn({ makerSide: 'engineering' }, poach), poach);
  // through the game: the same crisis, sized for a skincare brand and for a software company
  for (const [sector, re] of [['skincare', /best people/], ['saas', /best engineers/]] as const) {
    const s = campus(sector);
    assert.equal(E.evFacts().makerSide, sector === 'skincare' ? 'production' : 'engineering');
    assert.match(poach.dyn(E.evFacts(), poach).text, re);
    void s;
  }
});

test('4. a promise that was not a target does not come back as "the target you promised"', () => {
  const p: any = (LATER as any).pitchPromise;
  assert.doesNotMatch(p.title + ' ' + p.text, /target|worked weekends/);
  assert.match(p.text, /promise/);
});

test('5. the rent deposit card does not name Bengaluru to a company in Delhi', () => {
  const rent: any = G_MORE.find((c: any) => c.id === 'x_rent');
  assert.doesNotMatch(rent.text, /Bengaluru|Mumbai|Delhi/);
});

test('6. never "1 months"', () => {
  assert.equal(W.monthsOf(0.3), '1 month');
  assert.equal(W.monthsOf(1.4), '1 month');
  assert.equal(W.monthsOf(3.6), '4 months');
  const X = (runway: number) => ({ runway, burn: 1e6, heads: 9, money: String });
  for (const e of CRISES as any[]) {
    if (!e.dyn || !/runway/i.test(e.title + e.text)) continue;
    for (const r of [0.2, 0.6, 1, 1.4, 1.6, 5]) {
      const d = e.dyn(X(r), e);
      assert.doesNotMatch(d.title + ' ' + d.text, /\b1 months\b|\b0 months?\b/, `${e.title} at ${r}`);
    }
    assert.match(e.dyn(X(0.3), e).title + e.dyn(X(0.3), e).text, /unway is 1 month\b/);
  }
  // and the team still knows "1 month" and "4 months" as one matter, under the name a saved company already has for it
  assert.equal(shape('Runway is 1 month and the board wants cuts'), shape('Runway is 4 months and the board wants cuts'));
  assert.equal(shape('Runway is 1 month and the board wants cuts'), '* is #months and the board wants cuts');
  // the investor's question about raising late
  const pitch: any = { money: String, U: 'customers', co: 'K', rw: 0.8, profitable: false, burnMult: 1.2, growth: 0.06, growthPrev: 0.05, ltvcac: 2, cac: 1000, ltv: 2000, churn: 3, own: 70, raised: 0, topShare: 0.1, topName: 'A', cities: 1, heads: 6 };
  assert.match(pitchQs(pitch).find((q) => q.k === 'late')!.q, /You have about 1 month of cash\./);
});

test('7. the note on a first hire or a first building uses the name in its own title', () => {
  assert.equal(W.ownJob('Your first food technologist adds three days to your shelf life without changing the taste.', 'head roaster'), 'Your first head roaster adds three days to your shelf life without changing the taste.');
  assert.equal(W.ownJob('Your risk lead finds you have been refunding the same fraudsters three times.', 'policy operations'), 'Your policy operations hire finds you have been refunding the same fraudsters three times.');
  assert.equal(W.ownJob('Your first retail sales hire gets you into a chain of 40 stores.', 'distributor sales manager'), 'Your first distributor sales manager gets you into a chain of 40 stores.');
  assert.equal(W.ownJob('Your first growth marketer runs a neighbourhood flyer test.', 'growth marketer'), 'Your first growth marketer runs a neighbourhood flyer test.', 'left alone when it already fits');
  assert.equal(W.ownPlace('Clinical Compliance opens. Your first audit passes without a single finding.', 'Clinical Compliance', 'Telemedicine Compliance Office'), 'Telemedicine Compliance Office opens. Your first audit passes without a single finding.');
  assert.equal(W.ownPlace('Your first Dark Store opens. Shelves, scanners and a whiteboard.', 'Dark Store', 'Sorting Hub'), 'Your Sorting Hub opens. Shelves, scanners and a whiteboard.');
  assert.equal(E.lcN('RERA-registered agent'), 'RERA-registered agent');
  assert.equal(E.lcN('AI engineer'), 'AI engineer');
  assert.equal(E.lcN('Compliance officer (MLRO)'), 'compliance officer (MLRO)');
  // and the article before it: letters spoken one by one take "an", an acronym said as a word takes "a"
  campus('prop'); assert.equal(E.aJob('rep'), 'a RERA-registered agent');
  campus('upi'); assert.equal(E.aJob('law'), 'an RBI compliance officer');
  campus('saas'); assert.equal(E.aJob('hr'), 'an HR manager');
  campus('qcom'); assert.equal(E.aJob('law'), 'an FSSAI and licensing manager');
  // every business in every country: the sentence names the job the title names
  let notes = 0;
  for (const country of ['in', 'us', 'uk', 'sg', 'ae', 'ng']) {
    E.setCountry(country);
    for (const sec of E.SECTORS.filter((x: any) => !x.hidden)) {
      campus(sec.id, {}, country);
      const F: any = (B.FIRSTS_BY_SECTOR as any)[sec.id] || (B.FIRSTS as any)[B.archFor(sec.id, sec.base)];
      for (const [k, t] of Object.entries(F.r || {}) as [string, string][]) {
        const job = E.lcN(E.rn(k)), name = job.replace(/\s*\([^)]*\)$/, '');
        notes++;
        assert.ok(W.ownJob(t, job).toLowerCase().includes(name.toLowerCase()), `${country}/${sec.id} ${k}: "First ${job}" but "${W.ownJob(t, job)}"`);
      }
    }
  }
  assert.ok(notes > 300, `${notes} notes checked`);
  E.setCountry('in');
});

test('7. in the game, a coffee company\'s first head roaster is called a head roaster', () => {
  const s = campus('coffee');
  s.pend = [{ r: 'eng', at: s.clock, len: 1 }];
  const out = E.advance(s, T0 + 5_000, 'live').state;
  const m = (out.inbox || []).find((x: any) => /^First /.test(x.title));
  assert.ok(m, 'the note arrives');
  assert.equal(m.title, 'First head roaster');
  assert.match(m.text, /^Your first head roaster adds three days/);
});

test('8. a city launch that wins nobody does not announce "+0 users"', () => {
  assert.equal(W.launchGain(0, '0', 'users'), '');
  assert.equal(W.launchGain(4200, '4.2k', 'customers'), ' +4.2k customers.');
});

test('9. only a company that sells seats loses "seats" when its biggest customer goes bust', () => {
  const words = (sector: string) => { const s = campus(sector); void s; const sec = E.SECTORS.find((x: any) => x.id === sector); return W.bustWords(accountWord(B.archFor(sector, sec.base), sector), E.unitWord()); };
  assert.deepEqual(words('saas'), { who: 'customer', gone: 'their seats are' });
  for (const sector of ['qcom', 'health', 'edtech', 'food', 'coffee', 'skincare', 'gaming', 'upi']) {
    const w = words(sector);
    assert.notEqual(w.who, 'customer', sector);
    assert.match(w.gone, /^the (users|customers) they brought you are$/, sector);
  }
  assert.equal(words('skincare').who, 'retailer');
  assert.equal(words('health').who, 'partner');
  // the game reads words to decide what a decision taught: under any of these names it is still a lesson about customers
  for (const who of ['customer', 'partner', 'retailer', 'account', 'dealer', 'buyer', 'developer'])
    assert.equal(areaOf('ev', `Your biggest ${who} went bust: Write it off and move on`), 'sales', who);
  // through the game: a grocery delivery company, with shocks turned all the way up
  E.setShockP(100);
  try {
    let found: any = null;
    for (let seed = 1; seed <= 40 && !found; seed++) {
      const s = campus('qcom', { mi: 30, shockAt: 0, shocks: 0, pending: null });
      s.seed = seed * 7919; E.bindView(s);
      const p = E.shockNow();
      if (p && /went bust/.test(p.e?.title || '')) found = p.e;
    }
    assert.ok(found, 'the shock came');
    assert.equal(found.title, 'Your biggest partner went bust');
    assert.match(found.text, /and the customers they brought you are gone with them\./);
    assert.doesNotMatch(found.text, /seats/);
    // it is still explained by the company's customers, and so is not counted as plain luck
    assert.match(E.whyNow(found).why, /customers, and the biggest ones carry weight/);
  } finally { E.setShockP(16); }
});

test('10. a profitable company is not told it has "211 months of cash"', () => {
  assert.equal(W.roundCash(211), '');
  assert.equal(W.roundCash(24), '');
  assert.equal(W.roundCash(19), ', with about 19 months of cash at this month\'s costs');
});

test('11. the cash warning does not quote a drift too small to matter', () => {
  // losing about ₹8.09L a month, "and the loss is growing by about ₹479 each month" (agri, seed 156, month 77)
  const flat = BD.outlook({ mi: 77, cash: 2.28e6, nets: [-808000, -808500, -808900, -809400, -809800, -810300] })!;
  assert.ok(flat, 'still warned'); assert.equal(flat.drift, 0); assert.equal(flat.months, 3);
  const growing = BD.outlook({ mi: 30, cash: 6e6, nets: [-0.7e6, -0.8e6, -0.9e6, -1.0e6, -1.1e6, -1.2e6] })!;
  assert.equal(growing.drift, 100000, 'a real trend is still said');
  const s = campus('saas', { mi: 30, cash: 2_280_000 });
  s.fin.months = [-808000, -808500, -808900, -809400, -809800, -810300].map((net, i) => ({ m: i, rev: 2e6, net, ebitda: net, pbt: net, oneoff: 0 }));
  E.bindView(s); E.outlookNow();
  const m = (s.inbox || []).find((x: any) => /cash lasts about/.test(x.title));
  assert.ok(m); assert.doesNotMatch(m.text, /growing|shrinking/); assert.match(m.text, /losing about ₹8\.1L a month\. If nothing changes/);
});
