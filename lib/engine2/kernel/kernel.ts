/*
 * The kernel: runs one step (an action, or a month) over a state with the registered systems.
 * It owns the random streams, the event bus and the log. Systems only see a Ctx.
 */
import { stream } from './rng.ts';
import { Bus, type GameEvent } from './bus.ts';
import { Registry, type Ctx, type State } from './registry.ts';

export function makeCtx(state: State, now: number, bus: Bus): Ctx {
  const meta = (state.meta = state.meta || {}), counters = (meta.rng = meta.rng || {});
  const seed = (state.seed as number) | 0;
  return {
    state, now,
    rng: (name) => stream(seed, name, counters),
    emit: (e) => bus.emit(e),
    log: (text, tone = '') => { const L = (state.log = state.log || []); L.push({ t: text, k: tone, mi: state.mi || 0 }); if (L.length > 200) L.splice(0, L.length - 200); bus.emit({ t: 'log', m: text, k: tone }); },
  };
}

export function runAction(reg: Registry, state: State, action: { type: string; [k: string]: unknown }, now: number) {
  const fn = reg.action(action.type);
  if (!fn) return { state, events: [] as GameEvent[], error: 'unknown action' };
  const next = structuredClone(state), bus = new Bus(), ctx = makeCtx(next, now, bus);
  reg.wire(bus, ctx);
  const err = fn(ctx, action);
  if (typeof err === 'string' && err) return { state, events: bus.out, error: err };
  return { state: next, events: bus.out };
}

export function runMonth(reg: Registry, state: State, now: number) {
  const next = structuredClone(state), bus = new Bus(), ctx = makeCtx(next, now, bus);
  reg.wire(bus, ctx);
  for (const s of reg.list()) s.month?.(ctx);
  bus.emit({ t: 'month.closed', mi: next.mi || 0 });
  return { state: next, events: bus.out };
}

export function readInfo(reg: Registry, state: State, now: number, sys: string, name: string) {
  const s = reg.list().find((x) => x.id === sys), f = s?.info?.[name];
  if (!f) return null;
  return f(makeCtx(state, now, new Bus()));
}
