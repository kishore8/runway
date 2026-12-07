// How the play screen talks to the game. In the app it calls the server; in tests and the design
// harness it runs the same engine in the browser.
import type { View } from '@/lib/engine2/game/view';

export type Act = { type: string; [k: string]: unknown };
export type StartOpts = { name: string; co: string; city: string; sector: string; origin: string; cofounder: boolean };
export type Res = { view: View | null; error?: string; events?: { t: string; [k: string]: unknown }[] };
export interface GameClient {
  load(): Promise<Res>;
  start(o: StartOpts): Promise<Res>;
  act(a: Act): Promise<Res>;
}

async function call(url: string, body?: unknown): Promise<Res> {
  try {
    const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) return { view: null, error: 'signin' };
    return { view: j.view ?? null, error: j.error, events: j.events };
  } catch {
    return { view: null, error: 'You seem to be offline. Your company is saved; try again in a moment.' };
  }
}

export const serverClient: GameClient = {
  load: () => call('/api/v2/game'),
  start: (o) => call('/api/v2/game', o),
  act: (a) => call('/api/v2/act', a),
};
