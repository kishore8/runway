// Selling to a friend: the price has a floor and a ceiling, and both companies are saved together or not at all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from './stubs/routes.ts';
import * as E from '../lib/engine/core.ts';
const { makeOffer, decideOffer, memberKey } = await import('../lib/game/offers.ts');

const game = (u: string) => db.rows('games').find((g) => g.user_id === u)!;
const offer = () => db.rows('company_offers')[0];
/** Two campus companies in one league; the settle_offer stand-in follows migration 030. */
function setup(cash = 5e8, onSettle: () => void = () => {}) {
  db.reset();
  for (const u of ['buyer', 'seller']) {
    const s: any = E.newGame({ name: u, co: u + ' Co', city: 'Pune', sector: 'saas', year: 2026, seed: 7, now: Date.now(), demo: true } as any).state;
    assert.equal(s.phase, 'hq');
    Object.assign(s, { val: 1e7, cash: u === 'buyer' ? cash : 1e6 });
    db.rows('games').push({ id: 'g-' + u, user_id: u, status: 'active', slot: 'main', version: 1, company: u + ' Co', state: s });
    db.rows('league_members').push({ league_id: 'l1', user_id: u });
    db.rows('profiles').push({ id: u, display_name: u, rep: 0 });
  }
  db.rpcs.settle_offer = (a: any) => {
    onSettle();
    const o = db.rows('company_offers').find((x) => x.id === a.p_offer && x.status === 'open'); if (!o) return 'closed';
    const b = game('buyer'), s = game('seller');
    if (b.version !== a.p_buyer_version || s.version !== a.p_seller_version) return 'changed';
    Object.assign(b, structuredClone(a.p_buyer_patch), { version: b.version + 1 }); Object.assign(s, structuredClone(a.p_seller_patch), { version: s.version + 1 }); o.status = 'accepted';
    return 'ok';
  };
}
const worth = () => { E.bindView(game('seller').state); return Math.round((E.empireInfo(game('seller').state) as any).coValue); };
const send = async (price: number) => { const r: any = await makeOffer('buyer', memberKey('seller'), price); if (r.ok) offer().status = 'open'; return r; };

test('an offer is between half and three times the value', async () => {
  setup();
  const v = worth(); assert.ok(v > 0);
  assert.match((await send(Math.round(v * 0.4))).error, /at least half/);
  assert.match((await send(Math.round(v * 3.1))).error, /at most three times/);
  assert.ok((await send(v)).ok);
});

test('a save by either founder meanwhile: the sale is worked out again from the fresh companies', async () => {
  let n = 0;
  setup(5e8, () => { if (!n++) { game('buyer').version++; game('buyer').state.cash -= 1e6; } });
  const v = worth(); await send(v);
  const r: any = await decideOffer('seller', offer().id, 'accept');
  assert.ok(r.ok, r.error); assert.equal(n, 2);
  assert.ok(Math.abs(game('buyer').state.cash - (5e8 - 1e6 - v)) < 2, 'the fresh balance pays the price, once');
  assert.equal(game('seller').status, 'ended');
  assert.equal(db.rows('scores').length, 1);
});

test('the buyer spends the cash meanwhile: nobody is paid and the offer expires', async () => {
  setup(5e8, () => { game('buyer').version++; game('buyer').state.cash = 10; });
  await send(worth());
  const r: any = await decideOffer('seller', offer().id, 'accept');
  assert.match(r.error, /no longer has the cash/);
  assert.equal(game('buyer').state.cash, 10); assert.equal(game('seller').status, 'active'); assert.equal(offer().status, 'expired');
});

test('when the sale cannot be saved, or the company cannot be read, nothing changes and the offer stays open', async () => {
  setup(5e8, () => { game('seller').version++; });
  await send(worth());
  assert.match(((await decideOffer('seller', offer().id, 'accept')) as any).error, /Nothing has changed/);
  db.fail = (q) => (q.table === 'games' ? 'timeout' : null);
  await assert.rejects(() => decideOffer('seller', offer().id, 'accept'), /could not load/);
  db.fail = null;
  assert.equal(game('buyer').state.cash, 5e8); assert.equal(game('seller').status, 'active'); assert.equal(offer().status, 'open');
  assert.equal(db.rows('scores').length, 0);
});

test('an open offer from before the ceiling cannot be accepted', async () => {
  setup(1e12);
  db.rows('company_offers').push({ id: 'old', from_user: 'buyer', from_game: 'g-buyer', to_user: 'seller', to_game: 'g-seller', price: 1e11, status: 'open' });
  assert.match(((await decideOffer('seller', 'old', 'accept')) as any).error, /three times/);
  assert.equal(game('seller').status, 'active');
});
