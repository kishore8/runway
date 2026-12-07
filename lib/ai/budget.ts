import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { limited } from '@/lib/http/rate';

const ON = !!process.env.ANTHROPIC_API_KEY;
const DAILY = Number(process.env.AI_DAILY_LIMIT || 40);
const GLOBAL_DAILY = Number(process.env.AI_GLOBAL_DAILY || 5000);

/** Counts one AI call against the player's daily budget and a cap for the whole game. False when used up. */
export async function spendAi(userId: string): Promise<boolean> {
  if (!ON) return false;
  if (await limited('ai:global', GLOBAL_DAILY, 86_400_000)) return false;
  const { data, error } = await adminClient().rpc('bump_ai_usage', { p_user: userId });
  if (error) return false;
  return Number(data) <= DAILY;
}
