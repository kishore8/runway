/*
 * what an effect does
 *
 * A card, a message or a rule elsewhere states its effects as names with numbers ({ cash: -200000, morale: 4 }); the
 * names and what each means are in ../effects.ts. `apply()` carries one such list out on the company. It used to be a
 * section of core.ts and was moved here word for word (checked with `npm run parity`). It reads the shared state from
 * ../state.ts and calls the rest of the engine through ../core.ts; core.ts imports `apply` back, and `ap()` there wraps
 * it with the reason for the ledger. Nothing here runs when the file loads.
 *
 * A name with no rule does nothing (tests/effects.test.ts reads this file to check every listed name has one).
 */
import { S, WHY } from '../state.ts';
import { PLAIN as PLAIN_FX } from '../effects.ts';
import { IN, SETC, cap, clamp, layoff, lev, reachSync, sell, syncOwn } from '../core.ts';

export function apply(fx: any) {
  const fund = fx && fx.own < 0 && S.fin;
  if (fund && fx.cash > 0) S.fin.cur.raised += fx.cash;
  if (fund && fx.cashPct > 0) S.fin.cur.raised += Math.round((Math.max(0, S.cash) * fx.cashPct) / 100);
  for (const k in fx) {
    const v = fx[k];
    if (k === 'sale') {
      sell(v);
      continue;
    }
    if (k === 'fund') {
      S.cash += IN(v, 'fund', WHY || 'Money put in');
      if (S.fin) S.fin.cur.raised += v;
      continue;
    }
    if (k === 'budgetPct') {
      const L = lev();
      L.budget = Math.max(0, Math.round((L.budget * (1 + v / 100)) / 1000) * 1000);
      continue;
    }
    if (k === 'salPct') {
      S.salCut = { p: Math.min(0.5, -v / 100), until: (S.mi || 0) + 6 };
      continue;
    }
    if (k === 'opsPct') {
      S.opsAdj = Math.max(0.6, Math.min(1.5, (S.opsAdj || 1) * (1 + v / 100)));
      continue;
    }
    if (k === 'own') {
      if (S.cap) {
        const me = S.cap.find((x: any) => x.kind === 'founder'),
          lost = me!.p * (-v / 100);
        me!.p -= lost;
        let o: any = S.cap.find((x: any) => x.kind === 'common');
        if (!o) S.cap.push((o = { n: 'Others (ESOPs, advisors, deals)', p: 0, kind: 'common' }));
        o.p += lost;
        syncOwn();
      } else S.own = Math.round(S.own * (1 + v / 100) * 10) / 10;
    } else if (k === 'usersPct') S.users = Math.round(S.users * (1 + v / 100));
    /* revenue for the same customers: what each one is worth (the same lever a key account's deal moves). This key
       used to fall through to the last line, which made a field called mrrPct and left revenue where it was. */ else if (
      k === 'mrrPct'
    )
      S.vpuX = Math.round((S.vpuX || 1) * (1 + v / 100) * 1000) / 1000;
    else if (k === 'cashPct')
      S.cash = SETC(Math.round(S.cash * (1 + v / 100)), fund && v > 0 ? 'fund' : 'event', WHY || 'Story event');
    else if (k === 'cash') S.cash += IN(v, fund && v > 0 ? 'fund' : 'event', WHY || 'Story event');
    else if (k === 'boardConf') S.boardConf = clamp((S.boardConf || 0) + v, -30, 30);
    else if (k === 'pxPct') {
      if (S.listed) S.px = Math.max(1, S.px * (1 + v / 100));
    } else if (k === 'llp') S.llp = 1;
    else if (k === 'layoff') layoff(v === 1 ? 10 : v);
    /* the plain numbers (morale, hype, customers, the founding team). A name with no rule does nothing: it used to
       be added to a field of that name, which is how a revenue effect became a NaN (lib/engine/effects.ts) */ else if (
      PLAIN_FX.has(k)
    )
      S[k] += v;
  }
  S.hype = clamp(S.hype);
  S.morale = clamp(S.morale);
  S.users = Math.max(0, Math.round(S.users));
  if (S.phase === 'hq') {
    reachSync();
    if (S.cash < 0) S.ap = (S.ap || 0) - S.cash;
    S.cash = SETC(Math.max(0, S.cash), 'short', 'Bills left unpaid: cash ran out');
    if (S.users > cap()) S.users = cap();
  }
}
