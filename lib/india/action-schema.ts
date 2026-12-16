/*
 * The shape of every India action, checked before it reaches the engine. The engine checks the meaning (enough hours,
 * enough cash); this checks that the fields are what the engine expects, so a malformed request can never put
 * "not a number" or a made-up role into a saved company.
 */
import { z } from 'zod';
import { BUILDINGS, type BuildingId } from './data/buildings.ts';
import { ROLE_IDS, type RoleId } from './data/roles.ts';
import { FILING_IDS, type FilingId } from './data/filings.ts';
import type { Play } from './api.ts';

const oneOf = <T extends string>(ids: readonly T[]) => z.enum(ids as unknown as [T, ...T[]]);
const id = z.string().min(1).max(60);
const via = z.enum(['self', 'ca']);

const PlayShape = z.discriminatedUnion('t', [
  z.object({ t: z.literal('endWeek') }),
  z.object({ t: z.literal('sell') }),
  z.object({ t: z.literal('build') }),
  z.object({ t: z.literal('rest'), hours: z.number().min(0).max(168) }),
  z.object({ t: z.literal('hire'), role: oneOf<RoleId>(ROLE_IDS) }),
  z.object({ t: z.literal('fire'), id }),
  z.object({ t: z.literal('construct'), type: oneOf(Object.keys(BUILDINGS) as BuildingId[]) }),
  z.object({ t: z.literal('sign'), stage: id, option: id }),
  z.object({ t: z.literal('negotiate'), stage: id }),
  z.object({ t: z.literal('file'), id: oneOf<FilingId>(FILING_IDS), via }),
  z.object({ t: z.literal('returns'), via }),
  z.object({ t: z.literal('price'), value: z.number().min(0).max(10) }),
  z.object({ t: z.literal('marketing'), value: z.number().min(0).max(1e9) }),
  z.object({ t: z.literal('reply'), id, choice: z.number().int().min(0).max(9) }),
  z.object({ t: z.literal('shutdown') }),
  z.object({ t: z.literal('raise') }),
  z.object({ t: z.literal('pitch'), investor: id }),
  z.object({ t: z.literal('grant'), id }),
  z.object({ t: z.literal('ipo') }),
]);

/** The action if it is well formed, or null. */
export function parsePlay(raw: unknown): Play | null {
  const r = PlayShape.safeParse(raw);
  return r.success ? r.data : null;
}
