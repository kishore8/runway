/*
 * Loads stories from the database (table india_stories) for the server, checks each one, and hands them to the
 * engine. Falls back to the built-in pack when the table is empty or unreachable. Cached for five minutes.
 */
import 'server-only';
import { adminClient } from '@/lib/supabase/server';
import { STORY_PACK } from './data/story-pack.ts';
import { type Story, checkStory } from './systems/stories.ts';
import { useStories } from './systems/week.ts';

let at = 0;
let loaded: Story[] = STORY_PACK;

export async function loadStories(): Promise<Story[]> {
  if (Date.now() - at < 5 * 60_000) return loaded;
  at = Date.now();
  try {
    const { data, error } = await adminClient().from('india_stories').select('key, story').eq('active', true).limit(5000);
    if (error) throw error;
    const good: Story[] = [];
    for (const row of data || []) {
      const st = { ...(row.story as Story), key: row.key as string };
      const bad = checkStory(st);
      if (bad.length) console.warn('india story skipped', row.key, bad.join('; '));
      else good.push(st);
    }
    // built-in stories stay unless the database has one with the same key (an edited copy)
    const byKey = new Map(STORY_PACK.map((x) => [x.key, x]));
    for (const st of good) byKey.set(st.key, st);
    loaded = [...byKey.values()];
  } catch (e) {
    console.warn('india stories: using the built-in pack', e);
    loaded = STORY_PACK;
  }
  useStories(loaded);
  return loaded;
}
