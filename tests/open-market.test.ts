// The open market: a founder with no league friend in their market gets another founder's company as their rival, at
// its real price and size, and the game never says whose it is (lib/engine/open-market.ts, lib/game/open-market.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
import * as E from '../lib/engine/core.ts';
import '../lib/engine/content.ts';
import { BAND, FLOOR, STAY, STRANGER, called, label, pick, type Listed } from '../lib/engine/open-market.ts';
const { openRival, forget, FRESH_DAYS } = await import('../lib/game/open-market.ts');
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
  assert.deepEqual(r, { n: 'Third Wave Chai', by: '', price: 0.9 * 0.9, users: 1300, open: 1 });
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
