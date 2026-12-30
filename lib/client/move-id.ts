/* An id for one request that changes the game, so the server can tell the same request arriving twice from two taps
   (lib/game/once.ts). New for every request; never reused. */
export function newMoveId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {}
  const part = () => Math.floor(Math.random() * 0xffffffff).toString(36);
  return `m-${Date.now().toString(36)}-${part()}${part()}`;
}
