// The books: the month's money in and out, tax, and cash. Also registering the company.
import type { System } from '../../kernel/registry.ts';
import type { GameState, Books } from '../state.ts';
import { REGISTER_COST, TAX } from '../data/roles.ts';
import { revenue, grossMargin, payroll, rent } from '../econ.ts';
import { FOUNDER_LIVING } from '../data/roles.ts';

export const finance: System = {
  id: 'finance',
  actions: {
    register(ctx) {
      const s = ctx.state as GameState;
      if (s.registered) return 'already registered';
      if (s.cash < REGISTER_COST) return 'not enough cash';
      s.cash -= REGISTER_COST;
      s.registered = true;
      s.phase = 'company';
      ctx.log(`${s.founder.co} is now a private limited company. Your savings are its first capital.`, 'good');
      ctx.emit({ t: 'company.registered' });
    },
  },
  month(ctx) {
    const s = ctx.state as GameState;
    s.mi++;
    const rev = revenue(s), cogs = rev * (1 - grossMargin(s)), pay = payroll(s), r = rent(s), mk = s.market.marketing;
    const other = s.registered ? 0 : FOUNDER_LIVING;
    const pre = rev - cogs - pay - r - mk - other;
    // tax on profit, settled monthly here (advance tax) for simplicity
    const tax = s.registered && pre > 0 ? pre * TAX : 0;
    const n = pre - tax;
    s.cash += n;
    const b: Books = { mi: s.mi, revenue: rev, cogs, payroll: pay, marketing: mk, rent: r, tax, other, net: n, cash: s.cash, users: s.market.users };
    s.books.push(b);
    if (s.books.length > 120) s.books.shift();
    ctx.emit({ t: 'month.books', net: n, cash: s.cash });
    if (s.cash < 0) ctx.emit({ t: 'cash.out', cash: s.cash });
  },
};
