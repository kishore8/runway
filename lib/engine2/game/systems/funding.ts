// Raising money and selling the company: rounds, term sheets, dilution, acquisition offers and listing.
import type { System, Ctx } from '../../kernel/registry.ts';
import type { GameState } from '../state.ts';
import { ROUNDS, CLIMATES, IPO, ACQ, type ClimateId } from '../data/rounds.ts';
import { revenue, growth, net } from '../econ.ts';
import { endGame } from './endings.ts';
import { draw, hash32 } from '../../kernel/rng.ts';

/** A shared economy's climate for a real moment: changes every ten days, the same for every company in it. */
export function sharedClimate(key: string, now: number): ClimateId {
  const ids: ClimateId[] = ['boom', 'normal', 'normal', 'winter'];
  return ids[Math.floor(draw(hash32(key), 'climate', Math.floor(now / (10 * 864e5))) * ids.length)];
}

export type Offer = { id: number; who: string; round: string; amount: number; post: number; until: number };
export type Funding = {
  stake: number;            // founder's share
  esop: number;             // employee pool
  raised: number;           // total invested (1x liquidation preference)
  round: number;            // index of the next round in ROUNDS
  ask: { round: number; since: number; left: string[] } | null;
  offers: Offer[];
  acq: Offer | null;
  climate: ClimateId; climateUntil: number;
  profitRun: number;        // months in a row with profit
  nextId: number;
};

export const fundingOf = (s: GameState): Funding => ((s as any).funding ||= { stake: 1, esop: 0, raised: 0, round: 0, ask: null, offers: [], acq: null, climate: 'normal', climateUntil: 18, profitRun: 0, nextId: 1 });
const arr = (s: GameState) => revenue(s) * 12;
/** Average monthly growth over the last 3 months, so one lucky month does not decide a round. */
function growth3(s: GameState) { const b = s.books.slice(-4); if (b.length < 4 || b[0].revenue <= 0) return growth(s); return (b[3].revenue / b[0].revenue) ** (1 / 3) - 1; }

/** How an investor sees you, 0..1: traction against the round's bar, growth, buzz, product, and the climate. */
export function pitchScore(s: GameState, ri: number) {
  const R = ROUNDS[ri], f = fundingOf(s), C = CLIMATES[f.climate];
  const trac = R.arr ? Math.min(1.5, arr(s) / R.arr) : Math.min(1.2, s.product.quality / 60 + (s.launched ? 0.3 : 0));
  const gr = R.growth ? Math.max(0, Math.min(1.5, growth3(s) / R.growth)) : 1;
  const word = (s.brain.hb.promise ?? 0.5) - 0.5; // investors hear whether you keep your word
  // far below a round's bar, nobody takes the meeting; growth only counts on a real base
  if (R.arr && arr(s) < R.arr * 0.3) return 0;
  const raw = 0.45 * trac + 0.3 * gr * Math.min(1, trac) + 0.1 * (s.market.hype / 60) + 0.1 * (s.product.quality / 100) + 0.2 * word;
  return Math.max(0, Math.min(0.9, raw * C.yes - 0.3));
}

/** A term sheet's price: revenue multiple for the round, scaled by growth and climate. */
function priceOf(s: GameState, ri: number, ctx: Ctx) {
  const R = ROUNDS[ri], f = fundingOf(s), C = CLIMATES[f.climate], r = ctx.rng('funding');
  const g = Math.max(0.5, Math.min(1.8, 1 + (growth3(s) - R.growth) * 6));
  const post = Math.max(R.minPost * (0.6 + r.next() * 0.5), arr(s) * R.mult * g) * C.price;
  const dil = R.dil[0] + r.next() * (R.dil[1] - R.dil[0]);
  const amount = Math.max(R.size[0], Math.min(R.size[1] * 1.5, post * dil));
  return { post: Math.round(post / 1e5) * 1e5, amount: Math.round(amount / 1e5) * 1e5 };
}

export const funding: System = {
  id: 'funding',
  actions: {
    raise(ctx) {
      const s = ctx.state as GameState, f = fundingOf(s);
      if (!s.registered) return 'register the company first';
      if (f.ask) return 'you are already raising';
      if (f.round >= ROUNDS.length) return 'no more private rounds; think about listing';
      const R = ROUNDS[f.round];
      f.ask = { round: f.round, since: s.mi, left: R.investors.slice() };
      ctx.log(`You started pitching for a ${R.name.toLowerCase()}.`);
      ctx.emit({ t: 'funding.started', round: R.id });
    },
    accept(ctx, a) {
      const s = ctx.state as GameState, f = fundingOf(s), o = f.offers.find((x) => x.id === Number(a.id));
      if (!o) return 'no such offer';
      const dil = o.amount / o.post;
      if (f.round === 1 && f.esop === 0) { f.esop = 0.1; f.stake *= 0.9; } // seed investors insist on an employee pool
      f.stake *= 1 - dil;
      s.cash += o.amount; f.raised += o.amount; f.round++; f.offers = []; f.ask = null;
      s.market.hype = Math.min(100, s.market.hype + 10);
      ctx.log(`You raised ${o.round}: ₹${(o.amount / 1e7).toFixed(1)} crore from ${o.who}. You now own ${(f.stake * 100).toFixed(1)}%.`, 'good');
      ctx.emit({ t: 'funding.closed', amount: o.amount, post: o.post });
    },
    decline(ctx, a) {
      const s = ctx.state as GameState, f = fundingOf(s), n = f.offers.length;
      f.offers = f.offers.filter((x) => x.id !== Number(a.id));
      if (f.offers.length === n) return 'no such offer';
    },
    sell(ctx) {
      const s = ctx.state as GameState, f = fundingOf(s), o = f.acq;
      if (!o) return 'no offer to sell';
      // investors get their money back first (1x preference), then everyone shares by stake
      const payout = Math.max(0, Math.round((o.post - f.raised) * f.stake));
      endGame(s, 'acq', `You sold ${s.founder.co} to ${o.who} for ₹${(o.post / 1e7).toFixed(0)} crore.`, payout);
      ctx.emit({ t: 'game.over', kind: 'acq', payout });
    },
    refuse(ctx) { const f = fundingOf(ctx.state as GameState); if (!f.acq) return 'no offer'; f.acq = null; },
    list(ctx) {
      const s = ctx.state as GameState, f = fundingOf(s);
      if (arr(s) < IPO.arr) return `listing needs ₹${IPO.arr / 1e7} crore of yearly revenue`;
      if (f.profitRun < IPO.profitMonths) return `listing needs ${IPO.profitMonths} profitable months in a row`;
      const C = CLIMATES[f.climate], ok = ctx.rng('funding').chance(f.climate === 'winter' ? 0.35 : f.climate === 'boom' ? 0.8 : 0.6);
      if (!ok) { ctx.log(`The listing was pulled: bankers said the ${C.name.toLowerCase()} market would not pay your price. Try again later.`, 'bad'); s.market.hype = Math.max(0, s.market.hype - 8); return; }
      const value = arr(s) * IPO.mult * C.price, payout = Math.round(value * f.stake * 0.15); // founders sell a small slice at listing
      endGame(s, 'ipo', `${s.founder.co} listed on the stock exchange at ₹${(value / 1e7).toFixed(0)} crore.`, payout);
      ctx.emit({ t: 'game.over', kind: 'ipo', payout });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState, f = fundingOf(s), r = ctx.rng('funding');
    if (s.phase === 'over') return;
    if (s.shared) { const c = sharedClimate(s.shared, ctx.now); if (c !== f.climate) { f.climate = c; ctx.log(`The funding climate is now: ${CLIMATES[c].name}.`); } }
    else if (s.mi >= f.climateUntil) { const ids: ClimateId[] = ['boom', 'normal', 'normal', 'winter']; f.climate = r.pick(ids); f.climateUntil = s.mi + 12 + r.int(18); ctx.log(`The funding climate is now: ${CLIMATES[f.climate].name}.`); }
    f.profitRun = s.registered && net(s) > 0 ? f.profitRun + 1 : 0;
    f.offers = f.offers.filter((o) => o.until > s.mi);
    // investors reply one or two a month; each yes is a term sheet
    if (f.ask) {
      const R = ROUNDS[f.ask.round], p = pitchScore(s, f.ask.round);
      for (let i = 0; i < 1 + r.int(2) && f.ask.left.length; i++) {
        const who = f.ask.left.splice(r.int(f.ask.left.length), 1)[0];
        if (r.chance(p)) { const pr = priceOf(s, f.ask.round, ctx); f.offers.push({ id: f.nextId++, who, round: R.name, amount: pr.amount, post: pr.post, until: s.mi + 3 }); ctx.emit({ t: 'funding.offer', who }); }
        else ctx.log(`${who[0].toUpperCase() + who.slice(1)} passed.`);
      }
      if (!f.ask.left.length) { if (!f.offers.length) ctx.log(`Nobody said yes to your ${R.name.toLowerCase()} this time.`, 'bad'); f.ask = null; }
    }
    // acquirers: once you matter, now and then someone wants to buy you
    if (!f.acq && arr(s) >= ACQ.arr && r.chance(0.035 + Math.max(0, growth3(s)) * 0.4)) {
      const m = ACQ.mult[0] + r.next() * (ACQ.mult[1] - ACQ.mult[0]);
      f.acq = { id: f.nextId++, who: r.pick(['a listed Indian company', 'a global company entering India', 'your largest rival', 'a big tech company']), round: 'acquisition', amount: 0, post: Math.round(arr(s) * m * CLIMATES[f.climate].price / 1e5) * 1e5, until: s.mi + 2 };
      ctx.emit({ t: 'funding.acq', post: f.acq.post });
    }
    if (f.acq && f.acq.until <= s.mi) f.acq = null;
  },
};
