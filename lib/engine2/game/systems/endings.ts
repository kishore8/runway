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
    // one last scramble, once per company: founders who run out of cash get a final, costly way out
    if (s.cash < 0 && !s.flags.lastchance) {
      s.flags.lastchance = { v: 'offered', mi: s.mi };
      s.pending = {
        id: 'lastchance', kind: 'money', mi: s.mi, title: 'The bank account is empty',
        text: 'Salaries are due on Monday and there is nothing to pay them with. You have one last move before the company stops.',
        learn: 'Most companies do not die in one bad month; they die when founders wait too long to cut or to ask for help. Act at six months of cash, not at zero.',
        lines: [['kulkarni', 'Beta, I have seen this before. Decide today. Not tomorrow.']],
        choices: [
          { label: 'Borrow from family to cover two months', fx: { burnM: 2, morale: -6 }, after: 'Appa signs the cheque without a word. Now it has to work.', hb: { gamble: 0.8, buffer: 0 }, flag: { lastchance: 'family' } },
          { label: 'Cut half the team and all marketing', fx: { layoff: 0.5, marketingTo: 0, morale: -15, burnM: 0.6 }, after: 'The hardest week of your life. The company is smaller, and still alive.', hb: { buffer: 1, care: 0.3 }, flag: { lastchance: 'cut' } },
        ],
      };
      ctx.emit({ t: 'cash.lastchance' });
      return;
    }
    if (s.cash < 0) { endGame(s, 'broke', s.registered ? 'The company could not pay its bills.' : 'Your savings ran out before the product found customers.'); ctx.emit({ t: 'game.over', kind: 'broke' }); return; }
    if (s.mi >= 180) { endGame(s, 'long', 'Fifteen years in. You built something that lasts.'); ctx.emit({ t: 'game.over', kind: 'long' }); }
  },
};
