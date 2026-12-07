/*
 * Systems declare what they do: their actions, what they do each month, how they react to other
 * systems' events, and the read models the UI asks for. The kernel wires them; systems never call
 * each other directly.
 */
import type { Rng } from './rng.ts';
import type { Bus, GameEvent } from './bus.ts';

export type State = Record<string, any>;
export interface Ctx {
  state: State;
  now: number;
  rng: (stream: string) => Rng;
  emit: (e: GameEvent) => void;
  log: (text: string, tone?: 'good' | 'bad' | '') => void;
}
export type ActionFn = (ctx: Ctx, a: Record<string, unknown>) => string | void;
export interface System {
  id: string;
  /** action type -> handler; return a string to refuse the action with that reason */
  actions?: Record<string, ActionFn>;
  /** once per game month, in registration order */
  month?: (ctx: Ctx) => void;
  /** react to another system's event */
  on?: Record<string, (ctx: Ctx, e: GameEvent) => void>;
  /** read models for the UI */
  info?: Record<string, (ctx: Ctx) => unknown>;
}

export class Registry {
  private systems: System[] = [];
  private actions = new Map<string, { sys: string; fn: ActionFn }>();
  add(s: System) {
    if (this.systems.some((x) => x.id === s.id)) throw new Error(`system ${s.id} registered twice`);
    for (const [t, fn] of Object.entries(s.actions || {})) {
      const prev = this.actions.get(t);
      if (prev) throw new Error(`action ${t} is claimed by both ${prev.sys} and ${s.id}`);
      this.actions.set(t, { sys: s.id, fn });
    }
    this.systems.push(s);
    return this;
  }
  has(type: string) { return this.actions.has(type); }
  owner(type: string) { return this.actions.get(type)?.sys; }
  action(type: string) { return this.actions.get(type)?.fn; }
  list() { return this.systems.slice(); }
  wire(bus: Bus, ctx: Ctx) { for (const s of this.systems) for (const [t, h] of Object.entries(s.on || {})) bus.on(t, (e) => h(ctx, e)); }
}
