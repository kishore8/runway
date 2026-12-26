import 'server-only';
import { z } from 'zod';
import { adminClient } from '@/lib/supabase/server';
import { allShocks, forgetShocks } from '@/lib/game/shocks';
import { SECTORS } from '@/lib/engine/core';
import { problems, RANGE } from '@/lib/engine/story-news';

/* News for a trade, and scenarios the owner writes: the checks and the writing, for /desk and for the older /admin/market. */
const num = ([a, b]: readonly [number, number]) => z.number().min(a).max(b).optional();
const Fx = z.object({ cash: num(RANGE.cash), usersPct: num(RANGE.usersPct), morale: num(RANGE.morale), hype: num(RANGE.hype), costs: num(RANGE.costs), months: num(RANGE.months) }).strict();
const Choice = z.object({ l: z.string().trim().min(1).max(70), t: z.string().trim().min(1).max(240), fx: Fx, odds: z.number().min(0.1).max(0.9).optional(), bad: z.object({ t: z.string().trim().max(240), fx: Fx }).optional() });
const Send = z.object({
  op: z.literal('send'),
  kind: z.enum(['cost_up', 'cost_down', 'demand_up', 'demand_down', 'story']),
  card: z.object({ c: z.array(Choice).min(2).max(3) }).nullish(),
  every: z.enum(['once', 'week', 'month']).default('once'),
  stage: z.enum(['campus', 'garage', 'all']).default('campus'),
  title: z.string().trim().min(4).max(80),
  body: z.string().trim().min(10).max(400),
  sectors: z.array(z.string().max(20)).max(40).default([]),
  pct: z.number().int().min(5).max(40),
  months: z.number().int().min(2).max(12),
  days: z.number().int().min(1).max(365),
});
const Stop = z.object({ op: z.literal('stop'), id: z.string().uuid() });

type Out = { status: number; body: any };
const bad = (error: string, status = 400): Out => ({ status, body: { error } });
const done = async (): Promise<Out> => { forgetShocks(); return { status: 200, body: { ok: true, shocks: await allShocks().catch(() => []) } }; };
const form = (e: z.ZodError) => bad('Check the form: ' + e.issues.map((i) => i.path.join('.') || i.message).join(', '));

/** Send market news to every company in the chosen trades. */
export async function sendNews(x: unknown, by: string): Promise<Out> {
  const p = Send.safeParse(x);
  if (!p.success) return form(p.error);
  const b = p.data, known = new Set(SECTORS.map((s: any) => s.id));
  if (b.sectors.some((s) => !known.has(s))) return bad('unknown trade');
  if (b.kind === 'story') {
    const wrong = problems(b.card || { c: [] });
    if (wrong.length) return bad(wrong.join(' '));
  }
  const { error } = await adminClient().from('market_shocks').insert({
    card: b.kind === 'story' ? b.card : null, every: b.every, stage: b.kind === 'story' ? b.stage : 'campus',
    kind: b.kind, title: b.title, body: b.body, sectors: b.sectors, pct: b.pct, months: b.months,
    starts_at: new Date().toISOString(), ends_at: new Date(Date.now() + b.days * 864e5).toISOString(), active: true, created_by: by,
  });
  return error ? bad('Could not send it. Have migrations 032 and 033 run?', 503) : done();
}
/** Stop news that is running. */
export async function stopNews(x: unknown): Promise<Out> {
  const p = Stop.safeParse(x);
  if (!p.success) return form(p.error);
  const { error } = await adminClient().from('market_shocks').update({ active: false }).eq('id', p.data.id);
  return error ? bad('Could not stop it. Try again.', 503) : done();
}
