/*
 * The open market inside one company: the news that comes back from other founders' games.
 *
 * Which company is whose rival, and what the letters say, are ../open-market.ts. This file only puts the letters in
 * the inbox. core.ts calls it when the server brings news on a visit (openNews).
 */
import { S } from '../state.ts';
import * as Open from '../open-market.ts';
import { inboxAdd } from '../core.ts';

/** News of what this company did in other founders' markets, as letters. Returns how many were written. */
export function openMail(list: any[]): number {
  if (S.phase !== 'hq') return 0;
  const mail = Open.letters(list, S.co);
  for (const m of mail) inboxAdd(m);
  return mail.length;
}
