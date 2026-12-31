/*
 * What is always true of a saved game.
 *
 * Rules that hold after every move and every tick, whatever the player did: every number is a real number, nobody is
 * on the books twice, the cap table adds up, the calendar never runs backwards. `broken` returns the rules a game
 * breaks, in words; an empty list means none. It reads the game and changes nothing.
 *
 * What this is for: run it through whole games (tests/invariants.test.ts replays tapes and checks every month), so a
 * change that corrupts a save is caught where it happens and not when a player's company will not load.
 * A rule belongs here only if it is true for every company in every phase. Balance is not a rule.
 */
const real = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const within = (v: unknown, lo: number, hi: number) => real(v) && (v as number) >= lo && (v as number) <= hi;
const twice = (ids: unknown[]) => ids.filter((x, i) => x != null && ids.indexOf(x) !== i);

/** Every place in the game holding a number that is not a real number (NaN or an infinity), up to `limit`. */
export function unreal(v: unknown, path = '', out: string[] = [], limit = 5): string[] {
  if (out.length >= limit) return out;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) out.push(path || '(the game)');
  } else if (v && typeof v === 'object') {
    for (const k of Object.keys(v as object)) unreal((v as any)[k], path ? path + '.' + k : k, out, limit);
  }
  return out;
}

export const PHASES = ['setup', 'pre', 'garage', 'hq', 'over'];

/** The rules this game breaks, in words. */
export function broken(s: any): string[] {
  const bad: string[] = [];
  if (!s || typeof s !== 'object') return ['there is no game'];
  for (const p of unreal(s)) bad.push(`${p} is not a real number`);
  for (const k of ['cash', 'users', 'morale', 'hype']) if (k in s && !real(s[k])) bad.push(`${k} is ${s[k]}`);
  if (real(s.users) && s.users < 0) bad.push(`users is below zero (${s.users})`);
  if ('morale' in s && !within(s.morale, 0, 100)) bad.push(`morale is outside 0 to 100 (${s.morale})`);
  if ('hype' in s && !within(s.hype, 0, 100)) bad.push(`hype is outside 0 to 100 (${s.hype})`);
  if ('mi' in s && !(Number.isInteger(s.mi) && s.mi >= 0)) bad.push(`the month is ${s.mi}`);
  if (s.phase === 'over' ? !s.end : !!s.end)
    bad.push(
      s.phase === 'over' ? 'the game is over with no ending' : `an ending (${s.end}) on a game that is not over`,
    );
  for (const [role, n] of Object.entries(s.staff || {}))
    if (!(Number.isInteger(n) && (n as number) >= 0)) bad.push(`staff.${role} is ${n}`);
  for (const id of twice((s.ppl || []).map((p: any) => p?.id))) bad.push(`the person ${id} is on the books twice`);
  for (const id of twice((s.inbox || []).map((m: any) => m?.id))) bad.push(`the message ${id} is in the inbox twice`);
  for (const i of twice((s.b || []).map((b: any) => b?.i))) bad.push(`two buildings stand on plot ${i}`);
  for (const b of s.b || [])
    if (!(Number.isInteger(b?.lvl) && b.lvl >= 0)) bad.push(`a building on plot ${b?.i} is at level ${b?.lvl}`);
  if (Array.isArray(s.cap) && s.cap.length) {
    const sum = s.cap.reduce((a: number, x: any) => a + (x?.p || 0), 0);
    if (Math.abs(sum - 100) > 1) bad.push(`the cap table adds up to ${Math.round(sum * 100) / 100}%`);
    for (const x of s.cap) if (!within(x?.p, -0.01, 100.01)) bad.push(`${x?.n || 'a holder'} owns ${x?.p}%`);
  }
  if ('own' in s && !within(s.own, 0, 100)) bad.push(`the founders own ${s.own}%`);
  for (const a of s.accts || []) {
    if (!within(a?.sat, 0, 100)) bad.push(`${a?.n}: satisfaction is ${a?.sat}`);
    if (!(real(a?.share) && a.share > 0)) bad.push(`${a?.n}: share of revenue is ${a?.share}`);
  }
  for (const id of twice((s.accts || []).map((a: any) => a?.id))) bad.push(`the account ${id} is listed twice`);
  for (const w of s.owed || [])
    if (!(Number.isInteger(w?.at) && typeof w?.k === 'string'))
      bad.push(`something owed has no month or no name: ${JSON.stringify(w)}`);
  return bad;
}

/** The rules broken between one moment of a game and a later one. */
export function brokenBetween(before: any, after: any): string[] {
  const bad: string[] = [];
  if (!before || !after) return bad;
  if (real(before.mi) && real(after.mi) && after.mi < before.mi)
    bad.push(`the month went back from ${before.mi} to ${after.mi}`);
  if (real(before.ts) && real(after.ts) && after.ts < before.ts) bad.push('the clock went back');
  if (before.phase === 'over' && after.phase !== 'over') bad.push('a finished game started again');
  return bad;
}
