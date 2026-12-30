// Where a player goes after signing in. Only pages and starting stories the game knows, never an outside address.
// A start picked on the home page (/play?start=student) has to survive the trip through /login and, for Google,
// the round trip to another site, where only a short-lived cookie comes back with the player.
import { ORIGIN_KEYS } from './engine/origins.ts';

/** A starting story that may be picked from a link, or '' (a second-time founder is earned, not linked to). */
export const startOf = (v: string | null | undefined) => (v && v !== 'serial' && ORIGIN_KEYS.includes(v) ? v : '');
const play = (start: string) => (start ? `/play?start=${start}` : '/play');

const COOKIE = 'after_login';
/** The after_login cookie's value for a destination: "home", "india", "play" or "play-student". */
export const loginCookie = (path: string) => {
  const start = startOf(new URLSearchParams(path.split('?')[1] || '').get('start'));
  return `${COOKIE}=${path === '/' ? 'home' : path === '/india' ? 'india' : start ? `play-${start}` : 'play'}; path=/; max-age=900; samesite=lax`;
};
/** The destination remembered in a Cookie header; /play when there is none or it is not one of ours. */
export function pathFromCookie(cookies: string | null | undefined): string {
  const v = new RegExp(`(?:^|;\\s*)${COOKIE}=([a-z-]+)(?:;|$)`).exec(cookies || '')?.[1] || '';
  return v === 'home' ? '/' : v === 'india' ? '/india' : play(v.startsWith('play-') ? startOf(v.slice(5)) : '');
}
/** The destination for the sign-in page: from its own address, or the cookie when a failed sign-in (?e=) lost it. */
export function afterLogin(search: string, cookies = ''): string {
  const q = new URLSearchParams(search);
  if (q.get('next') === '/india') return '/india';
  const start = startOf(q.get('start'));
  return !start && q.has('e') ? pathFromCookie(cookies) : play(start);
}
