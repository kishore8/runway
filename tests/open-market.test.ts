// The open market: a founder with no league friend in their market gets another founder's company as their rival, at
// its real price and size, and the game never says whose it is (lib/engine/open-market.ts, lib/game/open-market.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { BAND, FLOOR, LETTERS, STAY, STRANGER, called, label, letters, pick, type Listed } from '../lib/engine/open-market.ts';
const { openRival, forget, FRESH_DAYS, shareMarket, marketMail } = await import('../lib/game/open-market.ts');
const X = E as any;

const co = (id: string, users: number, sector = 'coffee', price = 1, name = 'Bean ' + id): Listed => ({ id, co: name, sector, users, price });

/* ---- which company is chosen ---- */
test('the nearest company in size is chosen, and the same trade comes before the same kind of business', () => {
  const me = { sector: 'coffee', users: 1000 };
  assert.equal(pick(me, [co('a', 3000), co('b', 1400), co('c', 600)])!.id, 'b');
  assert.equal(pick(me, [co('a', 1050, 'food'), co('b', 2500, 'coffee')])!.id, 'b', 'a coffee company before a food company that is nearer in size');
  assert.equal(pick(me, [co('a', 1050, 'food')])!.id, 'a', 'the same kind of business when nobody is in the same trade');
});
test('a company far smaller or far larger is not a rival: the invented one stays', () => {
  const me = { sector: 'coffee', users: 1000 };
  assert.equal(pick(me, [co('a', 1000 * BAND + 1), co('b', Math.floor(1000 / BAND) - 1)]), null);
  assert.equal(pick(me, [co('a', 1000 * BAND)])!.id, 'a');
  assert.equal(pick(me, []), null);
  assert.equal(pick({ sector: 'coffee', users: FLOOR - 1 }, [co('a', 60)]), null, 'a company with no customers yet has no rival to compare with');
  assert.equal(pick(me, [co('a', FLOOR - 1)]), null);
});
test('the rival a company has stays its rival until it drifts far out of reach', () => {
  const list = [co('near', 1000), co('old', 5000, 'coffee', 1, 'Old Rival')];
  assert.equal(pick({ sector: 'coffee', users: 1000 }, list)!.id, 'near');
  assert.equal(pick({ sector: 'coffee', users: 1000, rival: 'Old Rival' }, list)!.id, 'old', 'five times the size: kept, though it would not be chosen new');
  const far = [co('near', 1000), co('old', 1000 * STAY + 1, 'coffee', 1, 'Old Rival')];
  assert.equal(pick({ sector: 'coffee', users: 1000, rival: 'Old Rival' }, far)!.id, 'near');
});
test('a company with a name not fit to show, or with nonsense numbers, is never chosen; ties go the same way every time', () => {
  const me = { sector: 'coffee', users: 1000 };
  const bad: any[] = [co('a', 1000, 'coffee', 1, '<'), co('b', NaN), co('c', 1000, 'coffee', 0), { id: '', co: 'No Id', sector: 'coffee', users: 1000, price: 1 }, null];
  assert.equal(pick(me, bad), null);
  const tie = [co('m', 2000), co('k', 500), co('z', 2000)];
  assert.equal(pick(me, tie)!.id, 'k');
  assert.equal(pick(me, tie.slice().reverse())!.id, 'k');
});
test('a friend’s company is called by whose it is; a company from the open market by its own name', () => {
  assert.equal(called({ n: 'LedgerLeaf', fr: 'Ravi' }), "Ravi's LedgerLeaf");
  assert.equal(called({ n: 'LedgerLeaf', fr: STRANGER, open: 1 }), 'LedgerLeaf');
  assert.equal(label({ n: 'LedgerLeaf', fr: 'Ravi' }), "Ravi's LedgerLeaf (your friend)");
  assert.equal(label({ n: 'LedgerLeaf', fr: STRANGER, open: 1 }), 'LedgerLeaf (another founder’s company)');
  assert.equal(label({ n: 'Made Up' }), 'Made Up');
});

/* ---- what it does in a company ---- */
const T0 = 1_800_000_000_000;
function company(): any {
  let s: any = E.newGame({ name: 'Asha', co: 'Play Coffee', city: 'Pune', sector: 'coffee', year: 2026, seed: 12, now: T0, demo: true } as any).state;
  assert.equal(s.phase, 'hq');
  /* hold: the founder ends each month by hand, so a test can step one month at a time */
  Object.assign(s, { pending: null, inbox: [], endQ: [], pendingEv: null, nextEvent: 1e9, boardAt: 1e9, crunchAt: 1e9, cash: 5e8, hold: 1 });
  return s;
}
const clear = (s: any) => {
  for (let k = 0; k < 20 && s.pending; k++) {
    const p = s.pending;
    const tries = p.k === 'event' ? [{ type: 'ev', i: 0 }, { type: 'dismiss' }] : [{ type: 'dismiss' }, { type: 'guide', i: 0 }, { type: 'ev', i: 0 }];
    let next = s;
    for (const a of tries) { const r = X.act(s, a, s.ts + 10); if (!r.error) { next = r.state; break; } }
    if (next === s) { s = { ...s, pending: null }; break; }
    s = next;
  }
  return s;
};
const month = (s: any) => X.act(clear(s), { type: 'endMonth' }, s.ts + 1500).state;
const meets = (s: any, fr: any) => X.setContext(s, { fr }, s.ts).state;
const THEM = { n: 'Third Wave Chai', by: 'Ravi Kumar', price: 0.8, users: 900, open: 1 as const };
const said = (s: any) => JSON.stringify([s.inbox, s.log, s.news, s.moves, s.rival, s.frRival]);

test('another founder’s company replaces the invented rival, at its real price and with a size from its real customers', () => {
  const before = month(company());
  assert.ok(before.rival?.n && !before.rival.fr, 'an invented rival first');
  const s = month(meets(before, THEM));
  assert.equal(s.rival.n, 'Third Wave Chai');
  assert.equal(s.rival.price, 0.8);
  assert.equal(s.rival.open, 1);
  const share = 900 / (900 + before.users), size = Math.min(0.9, Math.max(0.15, 0.15 + share * 0.75));
  assert.ok(Math.abs(s.rival.str - size) < 0.08, `strength ${s.rival.str} follows its share of the two companies’ customers (${size.toFixed(2)})`);
});
test('the game says it is a real company and never whose: no founder’s name, and nothing calls it a friend', () => {
  const s = month(meets(month(company()), THEM));
  assert.ok(s.inbox.some((m: any) => m.title === 'Third Wave Chai is your rival now' && /real company, run by another founder/.test(m.text)));
  assert.ok(!/Ravi|Kumar/.test(JSON.stringify(s)), 'the name the server was given for its founder is nowhere in the save');
  assert.ok(!/friend/i.test(said(s)), 'not called a friend');
  assert.equal(s.rival.fr, STRANGER);
  assert.equal(label(s.rival), 'Third Wave Chai (another founder’s company)');
});
test('its price moves are news under its own name', () => {
  let s = month(meets(month(company()), THEM));
  s = month(meets(s, { ...THEM, price: 0.6 }));
  const text = said(s) + JSON.stringify(s.pendingEv || '') + JSON.stringify(s.pending || '');
  assert.match(text, /Third Wave Chai cut/, 'the cut is told');
  assert.ok(!/Another founder's Third Wave Chai/.test(text));
});
test('when it is gone the invented rival comes back, and a friend still comes first when there is one', () => {
  const a = month(meets(month(company()), THEM));
  const gone = month(meets(a, null));
  assert.equal(gone.rival.fr, undefined); assert.equal(gone.rival.open, undefined); assert.notEqual(gone.rival.n, 'Third Wave Chai');
  const friend = month(meets(a, { n: 'LedgerLeaf', by: 'Meera', price: 0.9, users: 700 }));
  assert.equal(friend.rival.fr, 'Meera'); assert.equal(friend.rival.open, undefined);
  assert.ok(friend.inbox.some((m: any) => /Meera is your rival now/.test(m.title)));
});
test('the browser is not given the other game’s id', () => {
  const copy = { ...X.rivalCopy(company()), id: 'game-secret', co: 'Third Wave Chai' };
  const s = month(meets(month(company()), { ...THEM, copy, seen: 't1' }));
  assert.ok(!JSON.stringify(X.publicState(s)).includes('game-secret'));
});

/* ---- finding one ---- */
const ago = (days: number, now: number) => new Date(now - days * 864e5).toISOString();
function seed(now: number, more: any[] = []) {
  db.reset(); forget();
  const g = (id: string, user: string, company: string, users: number, x: any = {}) => ({ id, user_id: user, company, sector: 'coffee', city: 'Pune', status: 'active', slot: 'main', updated_at: ago(1, now), state: { phase: 'hq', users, lev: { price: 0.9, disc: 10 } }, ...x });
  db.rows('games').push(
    g('mine', 'me', 'Play Coffee', 1000),
    g('g-near', 'u1', 'Third Wave Chai', 1300),
    g('g-big', 'u2', 'Giant Beans', 90000),
    g('g-stale', 'u3', 'Long Gone', 1000, { updated_at: ago(FRESH_DAYS + 5, now) }),
    g('g-garage', 'u4', 'Still In A Garage', 1000, { state: { phase: 'garage', users: 1000 } }),
    g('g-ended', 'u5', 'Ended Co', 1000, { status: 'ended' }),
    g('g-season', 'u6', 'Season Run', 1000, { slot: 'season' }),
    g('g-delhi', 'u7', 'Delhi Roast', 1000, { city: 'Delhi' }),
    ...more.map((m) => g(m.id, m.user, m.company, m.users, m.x)),
  );
}
test('the server finds a company in the same city and business, about the same size, played lately, and never the founder’s own', async () => {
  const now = Date.now(); seed(now);
  const r = await openRival('me', 'Pune', 'coffee', 1000, undefined, now);
  assert.deepEqual(r, { n: 'Third Wave Chai', by: '', price: 0.9 * 0.9, users: 1300, open: 1, gid: 'g-near' });
  const q = db.calls.find((c: any) => c.table === 'games')!;
  assert.ok(q.where.some(([o, c, v]: any) => o === 'eq' && c === 'city' && v === 'Pune'));
  assert.ok(q.where.some(([o, c, v]: any) => o === 'eq' && c === 'slot' && v === 'main'));
  assert.ok(!/display_name|email/.test(q.cols), 'no founder’s name is read');
  seed(now); db.tables.games = db.rows('games').filter((g: any) => g.id !== 'g-near');
  assert.equal(await openRival('me', 'Pune', 'coffee', 1000, undefined, now), null, 'nobody else fits: the invented rival stays');
});
test('how it fights comes with it once it has fought for a city, and a failing database changes nothing', async () => {
  const now = Date.now(); seed(now);
  db.rows('rival_copies').push({ game_id: 'g-near', body: { co: 'Third Wave Chai', s: { price: 50, service: 60, product: 40, name: 30 } }, updated_at: 't9' });
  const r: any = await openRival('me', 'Pune', 'coffee', 1000, undefined, now);
  assert.equal(r.copy.id, 'g-near'); assert.equal(r.seen, 't9');
  seed(now); db.fail = (q: any) => (q.table === 'games' ? 'timeout' : null);
  assert.equal(await openRival('me', 'Pune', 'coffee', 1000, undefined, now), null);
});
test('on a visit: a founder with no league friend meets the company the open market chose, and one in a season run does not', async () => {
  const { withContext } = await import('../lib/game/liveops.ts');
  const now = Date.now(); seed(now);
  const mine = { ...company(), city: 'Pune', sector: 'coffee', users: 1000 };
  const s: any = await withContext('me', mine, mine.ts);
  assert.equal(s.frRival?.n, 'Third Wave Chai'); assert.equal(s.frRival.open, 1); assert.equal(s.frRival.by, STRANGER);
  seed(now);
  const run: any = await withContext('me', { ...mine, run: { k: 'season' } } as any, mine.ts);
  assert.equal(run.frRival ?? null, null, 'season and team runs meet nobody, as with friends');
});

/* ---- news that travels back ---- */
const cutBy = (s: any) => month(meets(month(meets(s, { ...THEM, gid: 'g-them' })), { ...THEM, gid: 'g-them', price: 0.6 }));
/* the price-cut card is waiting to be shown; show it and answer option i */
function answerCut(s: any, i: number) {
  const card = s.pendingEv || s.pending?.e;
  assert.ok(card?.openCut, 'the card about a real company’s price cut is marked');
  s = structuredClone(s); s.pending = { k: 'event', e: card }; s.pendingEv = null;
  const r = X.act(s, { type: 'ev', i }, s.ts + 10);
  assert.equal(r.error, undefined);
  return { card, state: r.state };
}
test('the card about a real company’s price cut does not invent a reason for it', () => {
  const { card } = answerCut(cutBy(company()), 0);
  assert.match(card.text, /Third Wave Chai has lowered its price\. It is a real company, and its founder decided that\./);
  assert.ok(!/noticed you undercutting/.test(card.text));
});
test('how a founder answers it is kept on their rival, with the month it arrived', () => {
  const s = cutBy(company());
  assert.equal(typeof s.rival.since, 'number');
  const hows = [0, 1, 2].map((i) => { const { card, state } = answerCut(s, i); return [card.c[i].lev ? 'price' : (card.c[i].fx?.cash || 0) < 0 ? 'product' : 'held', state.rival.said?.how, state.rival.said?.mi === s.mi]; });
  for (const [want, got, when] of hows) { assert.equal(got, want); assert.equal(when, true); }
  assert.deepEqual(hows.map((h) => h[0]).sort(), ['held', 'price', 'product'], 'the card offers all three answers');
  const gone = month(meets(answerCut(s, 0).state, null));
  assert.equal(gone.rival.said, undefined); assert.equal(gone.rival.since, undefined);
});
test('an invented rival’s price cut keeps nothing, and the other game’s id never reaches a browser', () => {
  let s = month(company());
  s.pendingEv = { title: 'Zingo cuts prices', text: '', c: [{ l: 'Lower', lev: { price: 0.9 }, t: '' }, { l: 'Wait', fx: {}, t: '' }] };
  s.pending = { k: 'event', e: s.pendingEv }; s.pendingEv = null;
  assert.equal(X.act(s, { type: 'ev', i: 0 }, s.ts + 10).state.rival.said, undefined);
  const real = cutBy(company());
  assert.equal(real.frRival.gid, 'g-them', 'kept on the server');
  assert.ok(!JSON.stringify(X.publicState(real)).includes('g-them'));
});
test('the letters say what happened and whose decision it was, the most telling first, and never more than a few', () => {
  const l = letters([
    { k: 'met', co: 'Bean One', city: 'Pune' }, { k: 'met', co: 'Bean Two', city: 'Pune' }, { k: 'met', co: 'Bean One', city: 'Pune' },
    { k: 'answer', how: 'price', co: 'Third Wave Chai', city: 'Pune' },
    { k: 'ended', how: 'broke', co: 'Kettle & Co', city: 'Pune' },
  ], 'Play Coffee');
  assert.equal(l.length, 3);
  assert.equal(l[0].title, 'Kettle & Co ran out of money');
  assert.match(l[0].text, /Play Coffee was its rival.*nothing in Play Coffee changes because of it/);
  assert.equal(l[1].title, 'Third Wave Chai cut its price to answer yours');
  assert.match(l[1].text, /its founder lowered its own price to keep its customers/);
  assert.equal(l[2].title, 'Play Coffee is the rival of 2 other founders’ companies now');
  assert.match(l[2].text, /Bean One and Bean Two are other founders’ companies/);
  assert.equal(letters([{ k: 'answer', how: 'product', co: 'A B', city: '' }], 'Me Co')[0].title, 'A B answered your price with a better product');
  assert.equal(letters([{ k: 'answer', how: 'held', co: 'A B', city: 'Pune' }], 'Me Co')[0].title, 'A B did not follow your price cut');
  assert.equal(letters([{ k: 'ended', how: 'something new', co: 'A B', city: 'Pune' }], 'Me Co')[0].title, 'A B closed');
  assert.equal(letters([{ k: 'met', co: 'Solo Co', city: 'Pune' }], 'Me Co')[0].title, 'Me Co is Solo Co’s rival now');
  const many = letters(Array.from({ length: 9 }, (_, i) => ({ k: 'ended', how: 'broke', co: 'Gone ' + i, city: 'Pune' })), 'Me Co');
  assert.equal(many.length, LETTERS);
});
test('news that is not news is dropped: an unknown kind, an answer the game does not know, a name or city not fit to show', () => {
  assert.deepEqual(letters([{ k: 'gossip', co: 'A B', city: 'Pune' }, { k: 'answer', how: 'bribed them', co: 'A B', city: 'Pune' }, { k: 'met', co: '<', city: 'Pune' }, null, 7], 'Me Co'), []);
  const l = letters([{ k: 'met', co: 'Good <b>Name', city: '<script>Pune' }], 'Me Co');
  assert.ok(!JSON.stringify(l).includes('<'));
  assert.deepEqual(letters(null as any, 'Me Co'), []);
});
test('on a visit the letters arrive in the inbox, and nothing else in the company moves', () => {
  const s = month(company());
  const r = X.openNews(s, [{ k: 'answer', how: 'held', co: 'Third Wave Chai', city: 'Pune' }], s.ts).state;
  assert.equal(r.inbox.length, s.inbox.length + 1);
  assert.ok(r.inbox.some((m: any) => m.title === 'Third Wave Chai did not follow your price cut' && !m.c, 'a letter, with nothing to answer'));
  for (const k of ['cash', 'users', 'morale', 'hype', 'mi', 'phase', 'own']) assert.equal(r[k], s[k], k);
  assert.deepEqual(r.rival, s.rival); assert.deepEqual(r.lev, s.lev);
  assert.equal(X.openNews(s, [], s.ts).state.inbox.length, s.inbox.length);
});

test('after a move the server carries the news to the right company, once, and only for a company from the open market', async () => {
  db.reset(); forget();
  const s = answerCut(cutBy(company()), 1).state;
  assert.equal(await shareMarket('g-me', s), 2);
  const rows = db.rows('market_reports');
  assert.deepEqual(rows.map((r: any) => [r.to_game, r.from_game, r.kind, r.how, r.company, r.city]).sort(), [['g-them', 'g-me', 'answer', 'product', 'Play Coffee', 'Pune'], ['g-them', 'g-me', 'met', '', 'Play Coffee', 'Pune']]);
  assert.equal(await shareMarket('g-me', s), 0, 'the same news is not offered twice');
  assert.equal(rows.length, 2);
  const over = { ...s, phase: 'over', end: 'broke' };
  assert.equal(await shareMarket('g-me', over), 1);
  assert.ok(db.rows('market_reports').some((r: any) => r.kind === 'ended' && r.how === 'broke'));
  forget();
  assert.equal(await shareMarket('g-me', month(company())), 0, 'an invented rival: nothing');
  assert.equal(await shareMarket('g-me', month(meets(month(company()), { n: 'LedgerLeaf', by: 'Meera', price: 0.9, users: 700 }))), 0, 'a friend: nothing');
  assert.equal(await shareMarket('g-me', { ...s, run: { k: 'season' } } as any), 0, 'a season run: nothing');
  assert.equal(await shareMarket('g-them', s), 0, 'never to itself');
});
test('with the table missing nothing is written, play goes on, and the news is offered again later', async () => {
  db.reset(); forget();
  const s = answerCut(cutBy(company()), 0).state;
  db.fail = (q: any) => (q.table === 'market_reports' ? 'relation "market_reports" does not exist' : null);
  assert.equal(await shareMarket('g-me', s), 0);
  assert.equal(await marketMail('g-them', month(company())), null);
  db.fail = null;
  assert.equal(await shareMarket('g-me', s), 2, 'offered again once the table is there');
});
test('the owner hears it on their next visit, once, as letters that name the other company and nobody', async () => {
  db.reset(); forget();
  const theirs = answerCut(cutBy(company()), 0).state;
  await shareMarket('g-me', theirs);
  const owner = { ...month(company()), co: 'Third Wave Chai' };
  const busy = { ...owner, pending: { k: 'event', e: { title: 'x', text: '', c: [] } } };
  assert.equal(await marketMail('g-them', busy), null, 'not while a card is open');
  const mail = await marketMail('g-them', owner, 1_000_000);
  assert.deepEqual(mail!.map((m: any) => [m.k, m.how, m.co]).sort(), [['answer', 'price', 'Play Coffee'], ['met', '', 'Play Coffee']]);
  assert.equal(await marketMail('g-them', owner, 1_000_000 + 10 * 60_000), null, 'read once');
  assert.equal(await marketMail('g-somebody-else', owner, 1_000_000), null);
  const told = X.openNews(owner, mail, owner.ts).state;
  const got = told.inbox.filter((m: any) => m.from === 'Market news').map((m: any) => m.title);
  assert.deepEqual(got.sort(), ['Play Coffee cut its price to answer yours', 'Third Wave Chai is Play Coffee’s rival now']);
  assert.ok(!/g-me|g-them|Asha/.test(JSON.stringify(told.inbox)), 'no game id and no founder’s name');
});
