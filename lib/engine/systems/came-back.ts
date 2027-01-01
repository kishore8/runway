/* Which cards this company has met before and what the founder said then (`S.again`). The words are in ../came-back.ts. */
import { S } from '../state.ts';
import * as Again from '../came-back.ts';
import { U, money, mrr } from '../core.ts';

const r = () => Math.max(mrr(), 1);
/** The card to use instead of the usual one when this kind has come before; the mark that makes the answer count, always. */
export function cameBack(k: Again.Kind): Partial<Again.Again> & { again: Again.Kind } {
  const b: Again.Before | undefined = S.again?.[k],
    card = Again.again(k, b, {
      co: S.co,
      rival: S.rival?.n || 'A competitor',
      people: U(),
      money,
      spend: (x) => Math.round((r() * x) / 1000) * 1000,
      ago: Again.agoWords((S.mi || 0) - (b?.at || 0)),
    });
  return { ...(card || {}), again: k };
}
/** Remember what was said, for the next time. */
export function answered(e: any, c: any) {
  if (!e?.again || !c?.l) return;
  S.again = {
    ...S.again,
    [e.again]: { n: (S.again?.[e.again]?.n || 0) + 1, at: S.mi || 0, l: String(c.l).slice(0, 90) },
  };
}
