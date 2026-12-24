import 'server-only';
import { requireUser } from '@/lib/supabase/server';

/** The signed-in person, if their email is listed in ADMIN_EMAILS; otherwise null. */
export async function requireAdmin() {
  const user = await requireUser();
  const admins = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return user?.email && admins.includes(user.email.toLowerCase()) ? user : null;
}
