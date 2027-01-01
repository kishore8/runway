/* What this founder has found out about this rival (`S.found`), read once a month from what the game has decided. The
   rule and the words are in ../rival-file.ts. Nothing here changes what the rival does, and no chance is drawn. */
import { S } from '../state.ts';
import * as F from '../rival-file.ts';
import { bname, lcN, log } from '../core.ts';

/** Months a rival needs between two plans at the least (plotStep in mind.ts), and between two answers to one habit. */
const PLAN = 9,
  HABIT = 18;
const rival = () => (S.rival?.n && S.rival.p && !S.rival.fr && !S.rival.real ? S.rival : null);

function truth(): F.True {
  const r = S.rival,
    mi = S.mi || 0,
    here = (S.ppl || []).filter((p: any) => !p.gone && p.role !== 'cofounder'),
    due = (k: string) =>
      (r.watch || []).filter((x: any) => x.k === k).map((x: any) => ({ x, in: Math.max(1, x.at - mi) }));
  return {
    month: mi,
    won: [S.turf, ...Object.values(S.fronts || {})].reduce((n: number, t: any) => n + (t?.wins || 0), 0),
    kept: S.between?.with === r.n ? S.between.kept : 0,
    called: r.poach != null || S.lastDefection?.rival === r.n,
    read: S.reads?.ok || 0,
    studied: (r.knows || []).length,
    copying: due('copy').map(({ x, in: n }: any) => ({ n: lcN(bname(x.t)), in: n })),
    cities: due('follow').map(({ x, in: n }: any) => ({ n: x.c, in: n })),
    loose: here.filter((p: any) => (p.trust ?? 50) < 65 && mi - (p.mi || 0) >= 3).map((p: any) => p.n),
    next: S.plot?.at != null ? S.plot.at + PLAN : null,
    used: (r.knows || [])
      .filter((k: any, i: number, l: any[]) => l.findIndex((y) => y.k === k.k) === i)
      .map((k: any) => ({ t: k.t, in: Math.max(0, (r.learned?.[k.k] ?? -99) + HABIT - mi) })),
  };
}
/** Once a month, for the month that has just closed. */
export function fileMonth() {
  if (S.phase !== 'hq' || !rival()) return;
  const was: F.Known[] = S.found?.with === S.rival.n ? S.found.known : [],
    r = F.month(was, truth());
  if (!r.known.length) return;
  S.found = { with: S.rival.n, known: r.known };
  for (const k of r.news)
    log(`You found out something about ${S.rival.n}: ${F.HEAD[k].toLowerCase()}. It is on the market map.`, 'good');
}
/** For the screen: what is known, and how the rest could be. It is told only what is known. */
export function fileInfo() {
  if (!S?.clim || S.phase !== 'hq' || !rival()) return null;
  const known: F.Known[] = S.found?.with === S.rival.n ? S.found.known : [];
  return {
    rival: S.rival.n as string,
    known: known.map((f) => ({ n: F.HEAD[f.k], t: f.t, ago: (S.mi || 0) - f.mi })),
    left: F.FACTS.filter((k) => !known.some((f) => f.k === k)).map((k) => ({ n: F.HEAD[k], how: F.HOW[k] })),
  };
}
