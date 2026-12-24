import { NextResponse } from 'next/server';
import { z } from 'zod';
import { adminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/game/admin';
import { allShocks, forgetShocks } from '@/lib/game/shocks';
import { SECTORS } from '@/lib/engine/core';

export const dynamic = 'force-dynamic';

const Send = z.object({
  op: z.literal('send'),
  kind: z.enum(['cost_up', 'cost_down', 'demand_up', 'demand_down']),
  title: z.string().trim().min(4).max(80),
  body: z.string().trim().min(10).max(400),
  sectors: z.array(z.string().max(20)).max(40).default([]),
  pct: z.number().int().min(5).max(40),
  months: z.number().int().min(2).max(12),
  days: z.number().int().min(1).max(60),
});
const Body = z.discriminatedUnion('op', [Send, z.object({ op: z.literal('stop'), id: z.string().uuid() })]);

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'not found' }, { status: 404 });
  try {
    return NextResponse.json({ shocks: await allShocks() });
  } catch {
    return NextResponse.json({ error: 'Could not read the market news. Has migration 032 run?' }, { status: 503 });
  }
}

/** Send market news to every company in the chosen trades, or stop news that is running. */
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Check the form: ' + p.error.issues.map((i) => i.path.join('.') || i.message).join(', ') }, { status: 400 });
  const b = p.data, db = adminClient();
  if (b.op === 'stop') {
    const { error } = await db.from('market_shocks').update({ active: false }).eq('id', b.id);
    if (error) return NextResponse.json({ error: 'Could not stop it. Try again.' }, { status: 503 });
  } else {
    const known = new Set(SECTORS.map((s: any) => s.id));
    if (b.sectors.some((s) => !known.has(s))) return NextResponse.json({ error: 'unknown trade' }, { status: 400 });
    const { error } = await db.from('market_shocks').insert({
      kind: b.kind, title: b.title, body: b.body, sectors: b.sectors, pct: b.pct, months: b.months,
      starts_at: new Date().toISOString(), ends_at: new Date(Date.now() + b.days * 864e5).toISOString(), active: true, created_by: admin.id,
    });
    if (error) return NextResponse.json({ error: 'Could not send it. Has migration 032 run?' }, { status: 503 });
  }
  forgetShocks();
  return NextResponse.json({ ok: true, shocks: await allShocks().catch(() => []) });
}
