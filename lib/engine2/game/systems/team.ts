// Hiring, letting go, and how the team feels.
import type { System } from '../../kernel/registry.ts';
import type { GameState } from '../state.ts';
import { ROLES, type RoleId } from '../data/roles.ts';
import { runway, growth, headcount } from '../econ.ts';

const isRole = (r: unknown): r is RoleId => typeof r === 'string' && r in ROLES;

export const team: System = {
  id: 'team',
  actions: {
    hire(ctx, a) {
      const s = ctx.state as GameState;
      if (!isRole(a.role)) return 'unknown role';
      if (!s.registered) return 'register the company before you hire';
      const R = ROLES[a.role];
      if (s.cash < R.hireFee + R.pay) return 'not enough cash to hire';
      s.cash -= R.hireFee;
      s.team.n[a.role]++;
      ctx.log(`You hired a ${R.name.toLowerCase()}.`);
      ctx.emit({ t: 'team.hired', role: a.role });
    },
    fire(ctx, a) {
      const s = ctx.state as GameState;
      if (!isRole(a.role)) return 'unknown role';
      if (s.team.n[a.role] < 1) return 'nobody in that role';
      const R = ROLES[a.role];
      s.cash -= R.pay; // a month's notice pay
      s.team.n[a.role]--;
      s.team.morale = Math.max(0, s.team.morale - 6);
      ctx.log(`You let a ${R.name.toLowerCase()} go. The team noticed.`, 'bad');
      ctx.emit({ t: 'team.fired', role: a.role });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState, t = s.team;
    if (!headcount(s)) { t.morale += (70 - t.morale) * 0.2; return; }
    const rw = runway(s), g = growth(s);
    let target = 65 + (g > 0.05 ? 10 : g < 0 ? -8 : 0) + (rw < 4 ? -15 : rw >= 18 ? 5 : 0);
    t.morale += (target - t.morale) * 0.25;
    t.morale = Math.max(0, Math.min(100, t.morale));
    if (t.morale < 35 && ctx.rng('team').chance(0.35)) {
      const roles = (Object.keys(t.n) as RoleId[]).filter((r) => t.n[r] > 0), r = ctx.rng('team').pick(roles);
      t.n[r]--;
      ctx.log(`A ${ROLES[r].name.toLowerCase()} quit. Morale was too low.`, 'bad');
      ctx.emit({ t: 'team.quit', role: r });
    }
  },
};
