// The product: how good it is, launching it, and what happens when it is overloaded.
import type { System } from '../../kernel/registry.ts';
import type { GameState } from '../state.ts';
import { load } from '../econ.ts';

export const MVP_QUALITY = 25;

export const product: System = {
  id: 'product',
  actions: {
    launch(ctx) {
      const s = ctx.state as GameState;
      if (s.launched) return 'already launched';
      if (s.product.quality < MVP_QUALITY) return `the product is not ready yet (${Math.round(s.product.quality)} of ${MVP_QUALITY})`;
      s.launched = true;
      s.market.users = Math.max(s.market.users, 20);
      ctx.log('You launched. The first customers are trying it.', 'good');
      ctx.emit({ t: 'product.launched' });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState, p = s.product;
    // the founder builds alone in the garage; engineers build faster, with diminishing returns
    const builders = (s.phase === 'garage' || s.team.n.eng === 0 ? 1 : 0) + (s.cofounder ? 1 : 0) + s.team.n.eng;
    const mood = 0.6 + s.team.morale / 250;
    // before launch the founder builds with full focus: a first version takes about four months
    const focus = s.launched ? 1 : 1.35;
    p.quality += 4.5 * focus * Math.sqrt(builders) * (1 - p.quality / 100) * mood;
    if (s.launched) p.quality -= 0.8 + Math.log10(1 + s.market.users) * 0.3; // bigger products break in more ways // the market moves on; standing still is falling behind
    const L = load(s);
    if (s.launched && L > 1) {
      p.quality -= Math.min(10, (L - 1) * 12);
      s.market.churnMo += Math.min(0.08, (L - 1) * 0.05);
      ctx.emit({ t: 'product.overloaded', load: L });
    }
    p.quality = Math.max(0, Math.min(100, p.quality));
  },
};
