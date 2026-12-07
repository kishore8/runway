import 'server-only';
import { createHash } from 'node:crypto';
import { adminClient } from '@/lib/supabase/server';
import { saveGame, type GameRow } from '@/lib/game/store';
import { friendDeal, empireInfo, bindView, money, type GameState } from '@/lib/engine/core';

/*
 * Buying a friend's company. League members in the same country, both on their own campus, can make
 * an offer for each other's company. Offers must be at least half the company's value and the buyer
 * must have the cash. When the owner accepts, the buyer pays and takes most of the customers, and the
 * seller's game ends with the sale (paid out through their cap table, like any acquisition).
 */
const db = () => adminClient();

/** A league table row's handle for offers: lets a player point at a league mate without seeing their account id. */
export const memberKey = (userId: string) => createHash('sha256').update('runway-member|' + userId).digest('hex').slice(0, 16);

async function leagueMates(userId: string): Promise<string[]> {
  const { data: mine } = await db().from('league_members').select('league_id').eq('user_id', userId);
  const ids = (mine || []).map((m: any) => m.league_id);
  if (!ids.length) return [];
  const { data } = await db().from('league_members').select('user_id').in('league_id', ids).neq('user_id', userId).limit(500);
  return Array.from(new Set((data || []).map((m: any) => m.user_id)));
}

async function mainGame(userId: string): Promise<GameRow | null> {
  const { data } = await db().from('games').select('id,user_id,state,version,status').eq('user_id', userId).eq('status', 'active').eq('slot', 'main').maybeSingle();
  return (data as GameRow) || null;
}

const valueOf = (s: GameState) => Math.round(((empireInfo(s) as any).coValue || 0) as number);
const nameOf = async (userId: string) => ((await db().from('profiles').select('display_name').eq('id', userId).maybeSingle()).data as any)?.display_name || 'A founder';

export async function makeOffer(userId: string, key: string, price: number) {
  const mates = await leagueMates(userId);
  const to = mates.find((u) => memberKey(u) === key);
  if (!to) return { error: 'You can only make offers to founders in your leagues.' };
  const [buyer, seller] = await Promise.all([mainGame(userId), mainGame(to)]);
  if (!buyer || !seller || buyer.state.phase !== 'hq' || seller.state.phase !== 'hq') return { error: 'Both companies need to be running on their campus.' };
  if (((buyer.state as any).country || 'in') !== ((seller.state as any).country || 'in')) return { error: 'You can only buy a company in your own country.' };
  bindView(seller.state);
  const val = valueOf(seller.state);
  if (price < Math.round(val * 0.5)) return { error: `Offer at least half what the company is worth (${money(Math.round(val * 0.5))}).` };
  if ((buyer.state.cash || 0) < price) return { error: 'You do not have that much cash.' };
  const { error } = await db().from('company_offers').insert({ from_user: userId, from_game: buyer.id, to_user: to, to_game: seller.id, price: Math.round(price) });
  if (error) return { error: /one_open/.test(error.message) ? 'You already have an open offer for this company.' : 'Offers are not available right now.' };
  return { ok: true };
}

export async function myOffers(userId: string) {
  const { data: inc } = await db().from('company_offers').select('id,from_user,from_game,price,created_at').eq('to_user', userId).eq('status', 'open').order('created_at', { ascending: false }).limit(10);
  const { data: out } = await db().from('company_offers').select('id,to_user,to_game,price,created_at').eq('from_user', userId).eq('status', 'open').order('created_at', { ascending: false }).limit(10);
  const co = async (gameId: string) => ((await db().from('games').select('company').eq('id', gameId).maybeSingle()).data as any)?.company || 'their company';
  return {
    incoming: await Promise.all((inc || []).map(async (o: any) => ({ id: o.id, price: Number(o.price), by: await nameOf(o.from_user), company: await co(o.from_game) }))),
    outgoing: await Promise.all((out || []).map(async (o: any) => ({ id: o.id, price: Number(o.price), to: await nameOf(o.to_user), company: await co(o.to_game) }))),
  };
}

export async function decideOffer(userId: string, id: string, op: 'accept' | 'decline' | 'withdraw') {
  const { data: o } = await db().from('company_offers').select('*').eq('id', id).eq('status', 'open').maybeSingle();
  if (!o) return { error: 'That offer is no longer open.' };
  const off = o as any;
  if (op === 'withdraw') {
    if (off.from_user !== userId) return { error: 'Only the buyer can withdraw an offer.' };
    await db().from('company_offers').update({ status: 'withdrawn', decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'open');
    return { ok: true };
  }
  if (off.to_user !== userId) return { error: 'Only the owner can answer an offer.' };
  if (op === 'decline') {
    await db().from('company_offers').update({ status: 'declined', decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'open');
    return { ok: true };
  }
  const [buyer, seller] = await Promise.all([mainGame(off.from_user), mainGame(off.to_user)]);
  if (!buyer || !seller || buyer.id !== off.from_game || seller.id !== off.to_game || buyer.state.phase !== 'hq' || seller.state.phase !== 'hq') {
    await db().from('company_offers').update({ status: 'expired', decided_at: new Date().toISOString() }).eq('id', id);
    return { error: 'One of the companies has changed since the offer was made. The offer has expired.' };
  }
  const price = Number(off.price);
  if ((buyer.state.cash || 0) < price) {
    await db().from('company_offers').update({ status: 'expired', decided_at: new Date().toISOString() }).eq('id', id);
    return { error: 'The buyer no longer has the cash. The offer has expired.' };
  }
  // claim the offer first, so it can only be accepted once
  const { data: claimed } = await db().from('company_offers').update({ status: 'accepted', decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'open').select('id');
  if (!claimed || !claimed.length) return { error: 'That offer is no longer open.' };
  const now = Date.now();
  const [bn, sn] = await Promise.all([nameOf(off.from_user), nameOf(off.to_user)]);
  const sold = friendDeal(seller.state, { side: 'sell', other: (buyer.state as any).co, by: bn, price }, now).state;
  const bought = friendDeal(buyer.state, { side: 'buy', other: (seller.state as any).co, by: sn, price, users: seller.state.users }, now).state;
  const okS = await saveGame(seller, sold);
  if (!okS) {
    await db().from('company_offers').update({ status: 'open', decided_at: null }).eq('id', id);
    return { error: 'Your company changed while you were deciding. Reload and try again.' };
  }
  // the buyer's save retries once if they were playing at that moment
  let okB = await saveGame(buyer, bought);
  if (!okB) {
    const fresh = await mainGame(off.from_user);
    if (fresh) okB = await saveGame(fresh, friendDeal(fresh.state, { side: 'buy', other: (seller.state as any).co, by: sn, price, users: seller.state.users }, now).state);
  }
  await db().from('company_offers').update({ status: 'expired', decided_at: new Date().toISOString() }).eq('status', 'open').or(`to_game.eq.${seller.id},from_game.eq.${seller.id}`);
  return { ok: true, state: sold };
}
