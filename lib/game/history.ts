// The game's long histories (every cash movement, every decision, the review marks, the playbook)
// make up about 60% of the state, and the browser only needs them on a few screens: Finances >
// Money history, the "What happened" trail, the decision review, the playbook and the end screens.
// So every action's answer carries only their recent tail (what the browser's instant guess needs),
// and those screens load the full lists once from /api/game/history and keep them up to date by
// adding the newer tail entries each answer brings.
// Pure functions, shared by the server (trim, read) and the browser (merge).

/** How many recent entries each answer keeps. pbook (the playbook) is only read on its own screen. */
export const TAIL = { led: 40, trail: 60, revj: 12, pbook: 0 } as const;
const CAP = { led: 400, trail: 400, revj: 300 };

export type History = { led: any[]; ledN: number; trail: any[]; revj: any[]; pbook: any[] };
/** Full lengths of what was cut, so the browser knows it is looking at a tail. */
export type Cut = { led?: number; trail?: number; revj?: number; pbook?: number };

/** The answer's copy of the state, with only the recent tail of each long history. Ended games keep everything. */
export function trimForClient<T extends Record<string, any>>(pub: T): T {
  if (!pub || pub.phase === 'over' || pub.cut) return pub;
  const out: any = { ...pub }, cut: Cut = {};
  const L = pub.led;
  if (L && Array.isArray(L.e) && L.e.length > TAIL.led) { out.led = { ...L, e: L.e.slice(-TAIL.led) }; cut.led = L.e.length; }
  for (const k of ['trail', 'revj', 'pbook'] as const) {
    const a = pub[k];
    if (Array.isArray(a) && a.length > TAIL[k]) { out[k] = TAIL[k] ? a.slice(-TAIL[k]) : []; cut[k] = a.length; }
  }
  if (!Object.keys(cut).length) return pub;
  out.cut = cut;
  return out;
}

/** What /api/game/history sends: the full lists. */
export function historyOf(state: any): History {
  return { led: state?.led?.e || [], ledN: state?.led?.n || 0, trail: state?.trail || [], revj: state?.revj || [], pbook: state?.pbook || [] };
}

const same = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
/** Full list = loaded list + whatever came after its last entry in the newer tail; null if the tail no longer reaches back that far. */
function extend(full: any[], tail: any[], cap: number): any[] | null {
  if (!full.length) return tail.slice();
  const last = full[full.length - 1];
  for (let k = tail.length - 1; k >= 0; k--) if (same(tail[k], last)) return full.concat(tail.slice(k + 1)).slice(-cap);
  // nothing new since the load: the tail is entirely inside the loaded list
  if (tail.length && full.some((x) => same(x, tail[tail.length - 1]))) return full;
  return tail.length ? null : full;
}

/**
 * The state with its full histories put back, for the screens that show them.
 * Returns the state unchanged when nothing was cut, and null when the loaded history is too old
 * to join to the newest tail (the caller loads it again).
 */
export function withHistory<T extends Record<string, any>>(S: T, H: History | null): T | null {
  if (!S || !S.cut) return S;
  if (!H) return null;
  const out: any = { ...S };
  if (S.cut.led != null && S.led) {
    const d = (S.led.n || 0) - H.ledN, tail = S.led.e || [];
    if (d < 0 || d > tail.length) return null;
    out.led = { ...S.led, e: H.led.concat(d ? tail.slice(-d) : []).slice(-CAP.led) };
  }
  for (const k of ['trail', 'revj'] as const) {
    if (S.cut[k] == null) continue;
    const v = extend(H[k], S[k] || [], CAP[k]);
    if (!v) return null;
    out[k] = v;
  }
  if (S.cut.pbook != null) {
    const ids = new Set(H.pbook.map((x: any) => x && x.id));
    out.pbook = H.pbook.concat((S.pbook || []).filter((x: any) => x && !ids.has(x.id)));
  }
  delete out.cut;
  return out;
}
