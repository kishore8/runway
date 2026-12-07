import 'server-only';
import { adminClient } from '@/lib/supabase/server';

/** Daily allowances: questions to your advisors, and rewarded ads (when ads are on). Numbers live here. */
export type AdKind = 'skip' | 'ask';
export const CONFIG = {
  freeAsks: Number(process.env.FREE_ASKS_PER_DAY || 3),
  asksPerAd: 5,
  adCaps: { skip: 6, ask: 6 } as Record<AdKind, number>,
  adMinWatchMs: 10_000,
  adTicketTtlMs: 30 * 60_000,
  skipMinutes: 30, // a rewarded ad brings the next month 30 minutes sooner
};
const db = () => adminClient();
export const istDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);

async function counters(userId: string, day = istDay()) {
  const { data } = await db().from('daily_usage').select('kind,n').eq('user_id', userId).eq('day', day);
  const m: Record<string, number> = {};
  (data || []).forEach((r: any) => (m[r.kind] = r.n));
  return m;
}
async function bump(userId: string, kind: string, cap: number, n = 1, day = istDay()): Promise<number> {
  const { data, error } = await db().rpc('bump_daily', { p_user: userId, p_day: day, p_kind: kind, p_cap: cap, p_n: n });
  if (error) return -1;
  return Number(data);
}

export async function spendAsk(userId: string) { const c = await counters(userId); return (await bump(userId, 'ask', CONFIG.freeAsks + (c.ask_bonus || 0))) >= 0; }
export async function refundAsk(userId: string) { await bump(userId, 'ask', 1e6, -1); }
export async function asksLeft(userId: string) { const c = await counters(userId); return Math.max(0, CONFIG.freeAsks + (c.ask_bonus || 0) - (c.ask || 0)); }

export async function adTicket(userId: string, kind: AdKind) {
  const c = await counters(userId);
  if ((c['ad_' + kind] || 0) >= CONFIG.adCaps[kind]) return { error: 'daily limit reached for this reward' };
  const since = new Date(Date.now() - CONFIG.adMinWatchMs).toISOString();
  const { data: open } = await db().from('ad_tickets').select('id').eq('user_id', userId).is('redeemed_at', null).gte('created_at', since).limit(1);
  if (open && open.length) return { error: 'an ad is already playing' };
  const { data, error } = await db().from('ad_tickets').insert({ user_id: userId, kind }).select('id').single();
  if (error) return { error: 'try again' };
  return { ticket: (data as any).id as string };
}

export async function redeemTicket(userId: string, ticket: string): Promise<{ kind?: AdKind; error?: string }> {
  const { data: t } = await db().from('ad_tickets').select('id,kind,created_at,redeemed_at').eq('id', ticket).eq('user_id', userId).maybeSingle();
  if (!t || (t as any).redeemed_at) return { error: 'invalid ticket' };
  const age = Date.now() - new Date((t as any).created_at).getTime();
  if (age < CONFIG.adMinWatchMs) return { error: 'ad not finished' };
  if (age > CONFIG.adTicketTtlMs) return { error: 'ticket expired' };
  const { data: upd } = await db().from('ad_tickets').update({ redeemed_at: new Date().toISOString() }).eq('id', ticket).is('redeemed_at', null).select('id');
  if (!upd || !upd.length) return { error: 'invalid ticket' };
  const kind = (t as any).kind as AdKind;
  if (!(kind in CONFIG.adCaps)) return { error: 'invalid ticket' };
  if ((await bump(userId, 'ad_' + kind, CONFIG.adCaps[kind])) < 0) return { error: 'daily limit reached for this reward' };
  if (kind === 'ask' && (await bump(userId, 'ask_bonus', CONFIG.asksPerAd * (CONFIG.adCaps.ask + 1), CONFIG.asksPerAd)) < 0) return { error: 'try again' };
  return { kind };
}
