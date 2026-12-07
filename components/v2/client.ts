// How the play screen talks to the game. In the app it calls the server; in tests and the design
// harness it runs the same engine in the browser.
import type { View } from '@/lib/engine2/game/view';

export type Slot = 'main' | 'season' | 'team';
export type Act = { type: string; [k: string]: unknown };
export type StartOpts = { name: string; co: string; city: string; sector: string; origin: string; cofounder: boolean };
export type Crew = { id: string; role: string; name: string }[];
export type TeamInfo = { code: string | null; crew: Crew; me: string } | undefined;
export type Res = { view: View | null; error?: string; events?: { t: string; [k: string]: unknown }[]; team?: TeamInfo };
export interface GameClient {
  slot: Slot;
  load(): Promise<Res>;
  start(o: StartOpts): Promise<Res>;
  act(a: Act): Promise<Res>;
}

export async function call(url: string, body?: unknown, slot?: Slot): Promise<any> {
  try {
    const headers: Record<string, string> = slot ? { 'x-runway-slot': slot } : {};
    const r = await fetch(url, body ? { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store', headers });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) return { view: null, error: 'signin' };
    return j;
  } catch {
    return { view: null, error: 'You seem to be offline. Your company is saved; try again in a moment.' };
  }
}

export const serverClient = (slot: Slot = 'main'): GameClient => ({
  slot,
  load: () => call('/api/v2/game', undefined, slot),
  start: (o) => call('/api/v2/game', o, slot),
  act: (a) => call('/api/v2/act', a, slot),
});
