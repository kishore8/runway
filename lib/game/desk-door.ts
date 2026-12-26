/*
 * Who may open The Market's desk, in one place and with no database in it, so every way in can be tested.
 *
 * closed   nobody is on the list (MARKET_EMAILS is empty): there is no desk
 * signin   not signed in here. Being signed in to the game does not count
 * refused  signed in, but not on the list, or with an account that has a company of its own
 * setup    on the list, and has no authenticator app yet
 * code     on the list with an app: the code is missing, or was given too long ago
 * open     everything holds. Only this one may read or send anything
 */
export type Step = 'closed' | 'signin' | 'refused' | 'setup' | 'code' | 'open';
export type Door = { step: Step; why?: string; user?: { id: string; email: string }; factor?: string };
/** After this long the desk asks for a new code, even if the browser was left open. */
export const CODE_LASTS = 4 * 3600_000;
type In = { emails: string | undefined; now: number; user: null | { id: string; email: string; confirmed: boolean; factors: string[] }; plays?: boolean; aal?: string; codeAt?: number };
export const listOf = (v: string | undefined) => (v || '').split(',').map((e) => e.trim().toLowerCase()).filter((e) => e.includes('@'));
export function deskDoor(x: In): Door {
  const list = listOf(x.emails);
  if (!list.length) return { step: 'closed' };
  if (!x.user) return { step: 'signin' };
  if (!x.user.confirmed || !list.includes(x.user.email.toLowerCase())) return { step: 'refused', why: 'This account cannot open the desk.' };
  if (x.plays !== false) return { step: 'refused', why: 'This account has a company in the game. The desk needs an email that never plays, so nobody can send events that help their own company.' };
  const user = { id: x.user.id, email: x.user.email };
  if (!x.user.factors.length) return { step: 'setup', user };
  if (x.aal !== 'aal2' || !x.codeAt || x.now - x.codeAt > CODE_LASTS) return { step: 'code', user, factor: x.user.factors[0] };
  return { step: 'open', user, factor: x.user.factors[0] };
}
