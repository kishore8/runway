/*
 * The game API during the rebuild. Everything the app uses comes from here: actions owned by a v2
 * system run in the v2 kernel; everything else still runs in the current engine. As systems move
 * over, they register here and the old code for them is deleted. (Not wired into the app yet.)
 */
import * as legacy from '../engine/core.ts';
import { Registry } from './kernel/registry.ts';
import { runAction } from './kernel/kernel.ts';

export * from '../engine/core.ts';

/** v2 systems register here as they are migrated. */
export const V2 = new Registry();

export function act(state: any, action: { type: string; [k: string]: unknown }, now: number) {
  if (V2.has(action.type)) return runAction(V2, state, action, now);
  return legacy.act(state, action as any, now);
}
