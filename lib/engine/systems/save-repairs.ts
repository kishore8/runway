/*
 * repairs to older saves
 *
 * A part of the engine that used to be a section of core.ts (the first to be moved out with a recorded replay as the
 * check: tests/save-repairs.test.ts). It reads the shared state from ../state.ts and calls the rest of the engine
 * through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 *
 * `migrate()` runs every time a save is taken in for a move or a tick. First the numbered migrations
 * (../save-format.ts). Then the older fixes below, which have no number and so run on every load: each is written to
 * do nothing to a save that does not need it. They move into numbered migrations one at a time, each with a save
 * that shows its fault. `reachMigrate()` is also run when a save is bound for viewing.
 */
import { S } from '../state.ts';
import * as SaveFormat from '../save-format.ts';
import * as Turf from '../turf.ts';
import { CAMP, GW, PLOT, RCH, angelMeeting } from '../core.ts';

/* The customer rescale (see PS above). Campus games saved before it count customers in the old, smaller units: bring them, and
   their customer history (ramped from the first campus month), to real customers. Revenue does not move. */
export function reachMigrate() {
  if (S.rs) return;
  S.rs = 1;
  if (!CAMP()) return;
  const g = RCH();
  S.gP = g;
  if (!(g > 1.0001)) return;
  S.users = Math.round((S.users || 0) * g);
  if (S.pipeU) S.pipeU = Math.round(S.pipeU * g);
  const ms = (S.fin && S.fin.months) || [],
    i0 = Math.max(
      0,
      ms.findIndex((m: any) => m && m.pr),
    ),
    n = ms.length - i0;
  for (let i = i0; i < ms.length; i++)
    if (ms[i] && ms[i].users > 0) ms[i].users = Math.round(ms[i].users * (1 + ((g - 1) * (i - i0 + 1)) / n));
  if (S.wg && S.wg.b && S.wg.b.users > 0) S.wg.b.users = Math.round(S.wg.b.users * g);
}
export function migrate() {
  // numbered migrations first (lib/engine/save-format.ts); the unnumbered fixes below still run on every load
  SaveFormat.upgrade(S);
  Turf.heal(S.turf);
  /* saves hit by the alumni invitation loop: keep one open invitation per person */ if (
    Array.isArray(S.inbox) &&
    S.inbox.some((m: any) => m && m.alum)
  ) {
    const seen = new Set();
    S.inbox = S.inbox.filter((m: any) => {
      if (!m || !m.alum || m.res) return true;
      const k = String(m.from || m.title);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  reachMigrate();
  /* an angel offer dealt before counteroffers could fail still had a free counter: deal it again with today's terms */
  if (
    S.card === 'arc' &&
    S.arcCard?.beat === 'angel' &&
    Array.isArray(S.arcCard.c) &&
    S.arcCard.c[1] &&
    S.arcCard.c[1].odds == null &&
    !S.flags?.angelMet
  ) {
    try {
      const fresh = angelMeeting();
      if (fresh) S.arcCard = fresh;
    } catch (e) {}
  }
  if (S.loans)
    for (const l of S.loans)
      if (l.k === 'Expansion loan') {
        l.k = 'debt';
        l.left = Math.round((l.emi || 0) * (l.left || 0));
      }
  if (S.gv === 4) return;
  if (!(S.gv >= 3)) {
    if (!(S.gv >= 2)) {
      (S.b || []).forEach((b: any) => {
        const r = Math.floor(b.i / 6),
          c = b.i % 6;
        b.i = (r + 2) * 10 + c + 2;
      });
      S.land = S.land || {};
      S.style = S.style || { risk: 0, safe: 0 };
      S.stats = S.stats || {};
      if (S.phase === 'hq' || S.phase === 'over')
        (S.cities || []).slice(1).forEach((c: any, j: any) => {
          S.land[c] = S.land[c] || [];
          if (!S.b.some((b: any) => b.t === 'hq' && Math.floor(b.i / 100) === j + 1))
            S.b.push({ t: 'hq', lvl: 1, i: (j + 1) * 100 + 44, s: 0, up: 0 });
        });
      S.gv = 2;
    }
    /* v3: the campus grew from 10x10 to 14x14; the old grid sits in the middle. */
    (S.b || []).forEach((b: any) => {
      const ci = Math.floor(b.i / 100),
        l = b.i % 100,
        r = Math.floor(l / 10),
        c = l % 10;
      b.i = ci * 196 + (r + 2) * 14 + c + 2;
    });
    S.land = S.land || {};
    S.gv = 3;
  }
  /* v4: the campus grew from 14x14 to 24x24; the old grid sits in the middle, so nothing moves and land already bought keeps its ring. */
  (S.b || []).forEach((b: any) => {
    const ci = Math.floor(b.i / 196),
      l = b.i % 196,
      r = Math.floor(l / 14),
      c = l % 14;
    b.i = ci * PLOT + (r + 5) * GW + c + 5;
  });
  S.sur = null;
  S.land = S.land || {};
  S.gv = 4;
}
