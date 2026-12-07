// How a game ends. Exits that pay (sale, IPO) arrive with fundraising in stage F2.
import type { System } from '../../kernel/registry.ts';
import type { GameState, EndKind } from '../state.ts';

export function endGame(s: GameState, kind: EndKind, why: string, payout = 0) {
  s.end = { kind, mi: s.mi, payout, why };
  s.phase = 'over';
  s.pending = null;
}

export const endings: System = {
  id: 'endings',
  actions: {
    shutdown(ctx) {
      const s = ctx.state as GameState;
      if (s.phase === 'over') return 'already over';
      endGame(s, 'shutdown', 'You closed the company yourself.');
      ctx.emit({ t: 'game.over', kind: 'shutdown' });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState;
    if (s.phase === 'over') return;
    if (s.cash < 0) { endGame(s, 'broke', s.registered ? 'The company could not pay its bills.' : 'Your savings ran out before the product found customers.'); ctx.emit({ t: 'game.over', kind: 'broke' }); return; }
    if (s.mi >= 180) { endGame(s, 'long', 'Fifteen years in. You built something that lasts.'); ctx.emit({ t: 'game.over', kind: 'long' }); }
  },
};
