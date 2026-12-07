/*
 * Events between systems within one step (an action or a tick). Systems emit what happened
 * ("month.closed", "hire.joined", "raise.signed"); others react without importing each other.
 * Everything emitted is also returned to the caller, so the UI and the server see the same list.
 */
export type GameEvent = { t: string; [k: string]: unknown };
type Handler = (e: GameEvent) => void;

export class Bus {
  private handlers = new Map<string, Handler[]>();
  readonly out: GameEvent[] = [];
  on(t: string, h: Handler) { const l = this.handlers.get(t) || []; l.push(h); this.handlers.set(t, l); }
  emit(e: GameEvent) {
    this.out.push(e);
    for (const h of this.handlers.get(e.t) || []) h(e);
    for (const h of this.handlers.get('*') || []) h(e);
  }
}
