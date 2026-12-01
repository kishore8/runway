import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser, adminClient, userClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';
import { sameOrigin } from '@/lib/http/origin';

export const dynamic = 'force-dynamic';
const Body = z.object({ confirm: z.literal('DELETE') }).strict();

/**
 * Deletes the player's account and everything linked to it (games, wallet, missions, raids,
 * season scores: every table references the user with ON DELETE CASCADE).
 * Needed for India's DPDP Act and for Google Play's account deletion rule.
 */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'bad origin' }, { status: 403 });
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: 'sign in first' }, { status: 401 });
  if (await limited('del:' + user.id, 3, 600_000)) return NextResponse.json({ error: 'slow down' }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'type DELETE to confirm' }, { status: 400 });
  // ops_events has no foreign key (it outlives games), so remove this player's visits and error reports by hand
  await adminClient().from('ops_events').delete().eq('user_id', user.id).then(() => undefined, () => undefined);
  const { error } = await adminClient().auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: 'could not delete the account, try again' }, { status: 500 });
  try {
    await (await userClient()).auth.signOut();
  } catch {
    /* the session belongs to a deleted user now; clearing cookies is best effort */
  }
  return NextResponse.json({ ok: true });
}
