import { adminClient } from '@/lib/supabase/server';
import type { Shock } from '@/lib/engine/shock';

type Row = { id: string; kind: Shock['kind']; title: string; body: string; sectors: string[] | null; pct: number; months: number; starts_at: string; ends_at: string; active: boolean; created_at: string };
let cache: { at: number; v: Row[] } | null = null;
const FIELDS = 'id,kind,title,body,sectors,pct,months,starts_at,ends_at,active,created_at';

/** Market news running now, oldest first. Kept for a minute; quiet if the table is not there yet, so play never stops for it. */
export async function activeShocks(now = Date.now()): Promise<Shock[]> {
  if (!cache || now - cache.at > 60_000) {
    let v: Row[] = [];
    try {
      const { data } = await adminClient().from('market_shocks').select(FIELDS).eq('active', true).order('created_at', { ascending: true }).limit(50);
      v = (data || []) as Row[];
    } catch {}
    cache = { at: now, v };
  }
  return cache.v
    .filter((r) => Date.parse(r.starts_at) <= now && Date.parse(r.ends_at) > now)
    .map((r) => ({ id: r.id, kind: r.kind, title: r.title, text: r.body, sectors: r.sectors || [], pct: r.pct, months: r.months }));
}
export const forgetShocks = () => { cache = null; };

export async function allShocks(): Promise<Row[]> {
  const { data, error } = await adminClient().from('market_shocks').select(FIELDS).order('created_at', { ascending: false }).limit(30);
  if (error) throw new Error(error.message);
  return (data || []) as Row[];
}
