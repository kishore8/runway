import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { landing, marketProblems, type MarketEvent } from '@/lib/engine/the-market';
import { SECTORS } from '@/lib/engine/core';
import { allShocks } from '@/lib/game/shocks';
import { board, forgetMarket, isLive, rowsOf, type EventRow } from '@/lib/game/the-market';
import { listOf } from '@/lib/game/desk-door';

/*
 * What the desk can do: look at who an event would reach, send it, take it back, and read the log. Every change writes
 * a line in market_log first; if the line cannot be written, nothing is sent.
 */
const db = () => adminClient();
export type Draft = Omit<MarketEvent, 'id'>;
/** Time to change your mind: an event starts reaching players this long after it is sent. */
export const HOLD_MS = 10 * 60_000;
/** Below this many losing companies an event would be about them and not about the market. */
export const LEAST = 5;
export type Reach = { all: number; up: number; down: number; other: number; risk: number; /** far ahead, in every trade; and companies with a loan */ ahead: number; owing: number };
export const trades = () => SECTORS.filter((s: any) => !s.hidden).map((s: any) => ({ id: s.id as string, name: s.name as string }));

export async function note(who: string, what: string, detail: object = {}, eventId?: string) {
  const { error } = await db().from('market_log').insert({ who, what, detail, event_id: eventId || null });
  if (error) throw new Error('The log could not be written, so nothing was done. Has migration 037 run?');
}
export async function reach(d: Draft): Promise<Reach> {
  const l = landing({ side: 'down', pct: d.pct, months: d.months, prep: 'ride' });
  const { data, error } = await db().rpc('market_reach', { p_costs: l.costs, p_months: l.months });
  if (error) throw new Error('Could not count the companies. Have migrations 037 and 038 run?');
  const o: Reach = { all: 0, up: 0, down: 0, other: 0, risk: 0, ahead: 0, owing: 0 };
  for (const r of (data || []) as any[]) {
    const n = Number(r.companies) || 0;
    o.all += n; o.ahead += Number(r.ahead) || 0; o.owing += Number(r.owing) || 0;
    /* aimed at the strongest, only they lose; everyone else in those trades is left alone */
    if (d.down.includes(r.sector) && d.aim === 'top') { const t = Number(r.ahead) || 0; o.down += t; o.other += n - t; o.risk += Number(r.ahead_at_risk) || 0; }
    else if (d.down.includes(r.sector)) { o.down += n; o.risk += Number(r.at_risk) || 0; } else if (d.up.includes(r.sector)) o.up += n; else o.other += n;
  }
  return o;
}
/** Everything wrong with sending this now; empty when it can go. */
export async function check(d: Draft, now = Date.now()): Promise<{ wrong: string[]; reach: Reach | null }> {
  const wrong = marketProblems(d, trades().map((t) => t.id));
  if (wrong.length) return { wrong, reach: null };
  const r = await reach(d);
  if (r.down < LEAST) wrong.push(`Only ${r.down} ${r.down === 1 ? 'company loses' : 'companies lose'} from this. An event has to reach at least ${LEAST} on the losing side, so it is never about one player. Choose more trades.`);
  /* a try-out on test accounts does not stand in the way of a real one */
  const on = (await running(now)).find((e) => !e.testers);
  if (on) wrong.push(`“${on.title}” is still running. One event at a time: wait for it to end, or take it back.`);
  return { wrong, reach: r };
}
async function running(now: number) {
  const { data, error } = await rowsOf((f) => db().from('market_events').select(f).is('cancelled_at', null).gt('ends_at', new Date(now).toISOString()).limit(10));
  if (error) throw new Error('Could not read the events. Has migration 037 run?');
  return data;
}
/** The owner's own test accounts: the emails in MARKET_TESTERS that have signed in to the game. Nobody else can be tested on. */
export async function testers(): Promise<{ id: string; email: string }[]> {
  const list = listOf(process.env.MARKET_TESTERS).slice(0, 10);
  if (!list.length) return [];
  const { data, error } = await db().rpc('market_testers', { p_emails: list });
  if (error) throw new Error('Could not find the test accounts. Has migration 039 run?');
  return (data || []) as { id: string; email: string }[];
}
/** The same event, for the test accounts only: at once, however few they are. It ends after two days. */
export async function sendTest(d: Draft, by: { id: string; email: string }, now = Date.now()) {
  const wrong = marketProblems(d, trades().map((t) => t.id));
  if (wrong.length) return { wrong };
  const who = await testers();
  if (!who.length) return { wrong: ['None of the emails in MARKET_TESTERS has an account in the game yet. Sign in to the game with one of them first.'] };
  /* a new try replaces the last one, so there is never more than one */
  for (const e of (await running(now)).filter((x) => x.testers)) await takeBack(e.id, by, now);
  const id = crypto.randomUUID();
  await note(by.email, 'sent', { ...d, test: who.length }, id);
  const { error } = await db().from('market_events').insert({ id, ...d, turf: d.turf || null, aim: d.aim || 'all', loans: d.loans || 0, source: d.source || null, reach: {}, testers: who.map((x) => x.id), starts_at: new Date(now).toISOString(), ends_at: new Date(now + 2 * 864e5).toISOString(), created_by: by.id });
  if (error) throw new Error('The test was not sent. Has migration 039 run?');
  forgetMarket();
  return { id, to: who.length };
}
export async function send(d: Draft, by: { id: string; email: string }, now = Date.now()) {
  const c = await check(d, now);
  if (c.wrong.length) return { wrong: c.wrong };
  const id = crypto.randomUUID();
  await note(by.email, 'sent', { ...d, reach: c.reach }, id);
  /* new companies meet a twist for four days and a boss event for ten, so people who play at weekends meet it too */
  const { error } = await db().from('market_events').insert({ id, ...d, turf: d.turf || null, aim: d.aim || 'all', loans: d.loans || 0, source: d.source || null, reach: c.reach, starts_at: new Date(now + HOLD_MS).toISOString(), ends_at: new Date(now + HOLD_MS + (d.kind === 'boss' ? 10 : 4) * 864e5).toISOString(), created_by: by.id });
  if (error) throw new Error('It was not sent. Try again.');
  forgetMarket();
  return { id };
}
export async function takeBack(id: string, by: { email: string }, now = Date.now()) {
  await note(by.email, 'taken back', {}, id);
  const { error } = await db().from('market_events').update({ cancelled_at: new Date(now).toISOString() }).eq('id', id).is('cancelled_at', null);
  if (error) throw new Error('It could not be taken back. Try again.');
  forgetMarket();
}
export async function overview(now = Date.now()) {
  const [a, b] = await Promise.all([rowsOf((f) => db().from('market_events').select(f).order('created_at', { ascending: false }).limit(20)), db().from('market_log').select('id,at,who,what,event_id').order('id', { ascending: false }).limit(40)]);
  if (a.error || b.error) throw new Error('Could not read the desk. Has migration 037 run?');
  const rows = (a.data || []) as EventRow[];
  const events = await Promise.all(rows.map(async (e, i) => ({ ...e, live: isLive(e, now), waiting: !e.cancelled_at && Date.parse(e.starts_at) > now, board: i < 5 && Date.parse(e.starts_at) <= now ? await board(e.id, now) : null })));
  return { events, log: b.data || [], trades: trades(), testers: (await testers().catch(() => [])).map((x) => x.email), shocks: await allShocks().catch(() => []) };
}
