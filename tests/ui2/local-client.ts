// Runs the real engine in the browser, for the design harness and screenshot tests.
import * as G from '../../lib/engine2/game/api.ts';
import type { GameClient } from '../../components/v2/client.ts';

let S: any = null;
let NOW = Date.now();
(window as any).__g = { get s() { return S; }, set s(v) { S = v; }, G, setNow: (t: number) => { NOW = t; }, advance: (ms: number) => { NOW += ms; document.dispatchEvent(new Event('visibilitychange')); } };
const res = (error?: string, events?: any[]) => ({ view: S ? G.view(S, NOW) : null, error, events });

export const localClient: GameClient = {
  slot: 'main',
  async load() { return res(); },
  async start(o) { S = G.newGame({ ...o, sector: o.sector as any, origin: o.origin as any, seed: 4242 }); return res(); },
  async act(a) {
    const r = a.type === 'month' ? G.month(S, NOW, true) : G.act(S, a as any, NOW);
    if (!r.error) S = r.state;
    return res(r.error, r.events as any[]);
  },
};
