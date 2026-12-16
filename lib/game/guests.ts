import 'server-only';
import { adminClient } from '@/lib/supabase/server';

/** When this player last saved in a table (0 = never), or null when it could not be read: never delete on a guess. */
async function lastPlayed(db: ReturnType<typeof adminClient>, table: string, userId: string): Promise<number | null> {
  const { data, error } = await db.from(table).select('updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (error) return /does not exist|schema cache/i.test(error.message) ? 0 : null; // before the table's migration nobody has played it
  return data ? new Date((data as any).updated_at).getTime() : 0;
}

/**
 * Deletes guest accounts (Supabase anonymous sign-ins) that were never saved to Google and have
 * not played either game (the main one or India) for 30 days, with everything linked to them (ON DELETE CASCADE) and their ops rows.
 * Called by the daily clean-up job; at most 200 a run so it stays well inside the time limit.
 */
export async function pruneGuests(maxDelete = 200): Promise<number> {
  const db = adminClient();
  const cut = Date.now() - 30 * 864e5;
  let deleted = 0;
  for (let page = 1; page <= 20 && deleted < maxDelete; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data?.users?.length) break;
    for (const u of data.users) {
      if (deleted >= maxDelete) break;
      if (!(u as any).is_anonymous) continue;
      if (new Date(u.last_sign_in_at || u.created_at).getTime() >= cut) continue;
      const last = await Promise.all(['games', 'india_games'].map((t) => lastPlayed(db, t, u.id)));
      if (last.some((at) => at === null || at >= cut)) continue; // still playing, or we could not tell
      await db.from('ops_events').delete().eq('user_id', u.id).then(() => undefined, () => undefined);
      const { error: e2 } = await db.auth.admin.deleteUser(u.id);
      if (!e2) deleted++;
    }
    if (data.users.length < 1000) break;
  }
  return deleted;
}
