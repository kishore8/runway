/*
 * Has this player come back, or are they still here?
 *
 * "Welcome back" used to follow the count of days played, which goes up at midnight: somebody in their first sitting at
 * ten to twelve was welcomed back ten minutes later. Now it needs an absence. The browser keeps the time it last saw the
 * game played; a visit that begins at least GAP after that is a return. A refresh, or a sign-in that leaves the page and
 * comes back, is not. Without storage nobody is called back.
 */
export const KEY = 'rw-seen', GAP = 4 * 3600_000;
type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** Once, when the page opens. */
export function returned(store: Store, now: number): boolean {
  try {
    const at = Number(store.getItem(KEY));
    return at > 0 && now - at >= GAP;
  } catch {
    return false;
  }
}
let kept = 0;
/** While the game is on screen: at most once a minute. */
export function seen(store: Store, now: number): void {
  if (now - kept < 60_000 && now >= kept) return;
  kept = now;
  try {
    store.setItem(KEY, String(now));
  } catch {}
}
