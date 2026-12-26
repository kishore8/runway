/*
 * One brain: how anything that happens to a company reaches the fight for the city.
 *
 * A district wants one of four things: price, service, product or a name. Whatever a founder decides changes one of them, so
 * every decision is also a push: it moves the districts that want that thing towards the company that made it, or away from
 * it. There are three kinds of push, and they all go through here:
 *
 *   you     a decision of this company
 *   rival   something the company on the other side did: an invented one, a copy of another player's, or one day a friend
 *           playing at the same time
 *   market  an event for everybody, sent from the desk (the-market.ts)
 *
 * The rules do not know who made a push, only which side it helps. That is what a city shared by two people needs: each
 * company sends its pushes, and the same `towards` puts both on one map.
 *
 * Pure. systems/turf-war.ts applies the pushes; focus.ts reads the same ones to judge an answer before a showdown.
 */
import type { Focus } from './turf.ts';
export type By = 'you' | 'rival' | 'market';
export type Push = { f: Focus; v: number };
/** A push that happened, for the "What moved the city" list and, later, for the other company to read. */
export type Moved = Push & { by: By; mi: number; t: string; d: string };
export const CAP = 7;
/** Smaller than this is noise: nobody on the street would notice. */
export const LEAST = 1.5;
const FS: Focus[] = ['price', 'service', 'product', 'name'];
const n = (v: any): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const cl = (v: number) => Math.max(-CAP, Math.min(CAP, v));
/** What a new colleague is good for, seen from the street. */
const JOINS: Record<string, Focus> = { eng: 'product', des: 'product', pm: 'product', sup: 'service', ops: 'service', rep: 'name', mkt: 'name' };
/** An answer about the thing itself: what it does to customers or to what people say is about the product, not the name. */
const MAKES = /\b(product|build|rebuild|ship|launch|release|feature|roadmap|quality|recipe|design|fix (it|the|them)|repair|redesign|engineer\w*|research|r&d|prototype|upgrade|better version|let the work speak)\b/i;
/** What a building does for the street: the ones not listed help the company, but nobody outside notices. */
export const BUILDS: Record<string, Push> = { lab: { f: 'product', v: 4 }, ai: { f: 'product', v: 5 }, hub: { f: 'service', v: 4 }, farm: { f: 'service', v: 2 }, wh: { f: 'price', v: 3 }, acad: { f: 'price', v: 2 }, mkt: { f: 'name', v: 3 }, sales: { f: 'name', v: 2 }, studio: { f: 'name', v: 4 } };
/** Somebody new at a desk. */
export const joins = (role: string): Push[] => (JOINS[role] ? [{ f: JOINS[role], v: 2 }] : []);
export type Did = { /** the words on the button */ l?: string; fx?: Record<string, any> | null; turf?: Push | null; ops?: number; opsPct?: number; opsCut?: number; build?: any; slow?: number; hire?: string; hireOps?: any; /** the role of somebody who leaves over this */ leave?: string; levB?: number; lev?: { price?: number; disc?: number; budget?: number } | null };
/** The pushes in one answer. `now` is the price (1 = normal) and the discount in % before it. */
export function pushes(o: Did, now: { price?: number; disc?: number } = {}): Push[] {
  const x = o.fx || {},
    pay = (p: number, d: number) => p * (1 - d / 100),
    p0 = now.price ?? 1,
    d0 = now.disc || 0,
    p1 = pay(o.lev?.price ?? p0, o.lev?.disc ?? d0),
    made = MAKES.test(o.l || ''),
    v: Record<Focus, number> = {
      /* cheaper for the customer, or a company that costs less to run and can afford to be */
      price: (pay(p0, d0) - p1) * 40 - (n(x.opsPct) + n(o.opsPct)) * 0.3 + n(o.opsCut) * 0.3,
      /* people who are not worn out look after customers; so does an operation that works */
      service: n(x.morale) * 0.25 + n(o.ops) * 0.5,
      product: (o.build ? 3 : 0) - (o.slow ? 3 : 0) + (made ? n(x.hype) * 0.5 + n(x.usersPct) * 0.6 : 0),
      name: n(x.hype) * (made ? 0.2 : 0.55) + (o.levB ? (o.levB - 1) * 6 : 0),
    },
    who = o.hire || (o.hireOps ? 'ops' : '');
  if (JOINS[who]) v[JOINS[who]] += 3;
  /* whoever goes takes what they knew, and the company across the street has a desk ready */
  if (o.leave && JOINS[o.leave]) v[JOINS[o.leave]] -= 3;
  /* a card that names its own push means it: that one is not worked out again */
  if (o.turf?.f) v[o.turf.f] = n(o.turf.v);
  return FS.map((f) => ({ f, v: Math.round((f === o.turf?.f ? v[f] : cl(v[f])) * 10) / 10 })).filter((q) => Math.abs(q.v) >= LEAST);
}
/** Somebody hurt, ill, harassed or gone is not a way to win a street. These cards never mention the fight and never move it. */
const WORST = /\b(posh|harass\w*|assault\w*|died|death|funeral|passed away|suicid\w*|miscarriage)\b/i,
  TITLE = /\b(in hospital|to hospital|hospitali[sz]ed|injur\w*|accident|collapsed at|ill|illness|cancer|heart attack|grief|grieving|burnt out|panic attack)\b/i;
/** The title says most; in the text only the worst words count, because a health company writes about illness every day. */
export const grave = (title?: any, text?: any) => (typeof title === 'string' && (WORST.test(title) || TITLE.test(title))) || (typeof text === 'string' && WORST.test(text));
/** A push seen from one side of the map: what helps the other company takes from this one. */
export const towards = (by: By, v: number) => (by === 'rival' ? -v : v);
/** What an answer does for one kind of district, as focus.ts asks before a showdown. */
export const worth = (f: Focus, o: Did, now?: { price?: number; disc?: number }) => pushes(o, now).find((q) => q.f === f)?.v || 0;
