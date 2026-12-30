// The decision audit: every action a player can take, and whether chance has a hand in how it turns out.
//
// The brief asks for every decision surface to be checked for three things: a choice that rolls for success, one that
// ignores a prior commitment, and one that advertises a preferred answer. This script does the part a machine can do
// for the first: it reads the engine's source, finds every entry in the table of player actions (ACTIONS in
// lib/engine/core.ts), follows the functions each one calls, and reports any path that reaches a source of chance
// (rng, rnd, dice, wPick, Math.random, and hh, the hash of the game's seed that stands in for a die). It also lists every option label in the game's cards that contains a word
// which leans (safe, risky, best ...), for the third.
//
// A path is a lead, not a verdict. Chance that picks a name or the order of a list decides nothing for the player;
// chance that decides whether the tap worked does. Each lead has been read and classified by hand in
// docs/decision-audit.md, and tests/decision-audit.test.ts fails when this script finds a lead that the document does
// not account for: a new roll cannot arrive unnoticed.
//
// Run: npm run audit:decisions          the table
//      npm run audit:decisions -- json  the same as JSON
import { readFileSync, readdirSync, statSync } from 'node:fs';

const ROOT = new URL('../lib/engine/', import.meta.url);
function files(dir: URL): URL[] {
  return readdirSync(dir).flatMap((f) => {
    const u = new URL(f + (statSync(new URL(f, dir)).isDirectory() ? '/' : ''), dir);
    return u.pathname.endsWith('/') ? files(u) : f.endsWith('.ts') ? [u] : [];
  });
}
type Fn = { name: string; file: string; line: number; body: string };
/** Top-level functions and arrow constants: from the line that declares them to the line before the next top-level statement. */
export function functions(): Map<string, Fn> {
  const out = new Map<string, Fn>();
  for (const u of files(ROOT)) {
    const file = u.pathname.split('/lib/engine/')[1], lines = readFileSync(u, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const m = /^(?:export )?(?:async )?function\*? ([A-Za-z_$][\w$]*)\s*[(<]/.exec(lines[i]) || /^(?:export )?(?:const|let) ([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async )?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/.exec(lines[i]);
      if (!m) continue;
      // it runs until the next line that starts a new statement at the margin: indented lines, blank lines and closers belong to it
      let j = i + 1;
      while (j < lines.length && (lines[j] === '' || /^[\s})\]]/.test(lines[j]))) j++;
      j--;
      // the same name in two files: keep core.ts's, where the actions live
      if (!out.has(m[1]) || file === 'core.ts') out.set(m[1], { name: m[1], file, line: i + 1, body: lines.slice(i, j + 1).join('\n') });
      i = j;
    }
  }
  return out;
}
/** Where chance comes from in the engine. */
export const CHANCE = /\brng\(\)|\brnd\(|\bdice\(|\bwPick\(|\bhh\(|\bhash\(|Math\.random\(/;
/**
 * Functions that move the world on, or only tell the player something. An action reaching chance through one of these
 * has not rolled for its own result: the month would have turned, or the message been written, whatever was tapped.
 */
export const WORLD = new Set(['advanceNow', 'advance', 'tick', 'becomeMonth', 'monthEnd', 'endMonth', 'finish', 'log', 'toast', 'inboxAdd', 'celebrate', 'addAlbum', 'recordPage', 'stat', 'setM', 'bind', 'bindView', 'clone', 'apply', 'OUT', 'IN', 'money', 'fmt', 'clamp', 'int', 'nextEvent', 'drawEvent', 'liveAdd', 'RIV', 'personName', 'newPerson', 'pickName']);
// a call is `name(`, or `(name__ as any)(` where the engine wraps a function in its own stream of dice
const calls = (body: string, known: Map<string, Fn>) => [...new Set([...body.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(|\(([A-Za-z_$][\w$]*) as any\)\(/g)].map((m) => m[1] || m[2]).filter((n) => known.has(n)))];

export type Lead = { action: string; path: string[]; at: string; code: string };
/**
 * Every action, and every place where chance is drawn that it can reach within `depth` calls. One lead for each such
 * place, with the shortest chain of calls that gets there.
 */
export function audit(depth = 6): { actions: string[]; leads: Lead[] } {
  const F = functions();
  const core = readFileSync(new URL('core.ts', ROOT), 'utf8');
  const table = /\nconst ACTIONS = \{\n([\s\S]*?)\n\};/.exec(core);
  if (!table) throw Error('the table of actions was not found in core.ts');
  const entries: { name: string; body: string }[] = [];
  for (const line of table[1].split('\n')) {
    const m = /^  ([A-Za-z_$][\w$]*)\s*(:|,|$)/.exec(line);
    if (m) entries.push({ name: m[1], body: m[2] === ':' ? line : `${m[1]}(` });
    else if (entries.length) entries[entries.length - 1].body += '\n' + line;
  }
  const DRAW = ['rng', 'rnd', 'dice', 'wPick', 'hh', 'hash'];
  const leads: Lead[] = [];
  for (const e of entries) {
    // breadth first, so the chain reported for each place is the shortest
    const seen = new Set<string>(), sites = new Set<string>(), queue: { body: string; path: string[]; at: string }[] = [{ body: e.body, path: [], at: 'core.ts (ACTIONS)' }];
    while (queue.length) {
      const q = queue.shift()!;
      for (const hit of q.body.split('\n').filter((l) => CHANCE.test(l) && !/^\s*(\/\/|\/\*|\*)/.test(l))) {
        const code = hit.trim().slice(0, 140), key = q.at + '|' + code;
        if (!sites.has(key)) { sites.add(key); leads.push({ action: e.name, path: q.path, at: q.at, code }); }
      }
      if (q.path.length >= depth) continue;
      for (const n of calls(q.body, F)) {
        if (seen.has(n) || WORLD.has(n) || DRAW.includes(n)) continue;
        seen.add(n);
        const f = F.get(n)!;
        queue.push({ body: f.body, path: [...q.path, n], at: `${f.file}:${f.line}` });
      }
    }
  }
  return { actions: entries.map((e) => e.name), leads };
}

/** Option labels in the engine's cards that carry a word which says how the option will go. */
export const LEANS = /\b(safe|safest|safer|risky|riskier|smart|wise|wisest|best|recommended|obvious|sensible|foolish|reckless|the right thing|sure thing|no-brainer|guaranteed|a win|not a win|winning|win target)\b/i;
export function leaning(): { file: string; line: number; label: string }[] {
  const out: { file: string; line: number; label: string }[] = [];
  for (const u of files(ROOT)) {
    const file = u.pathname.split('/lib/engine/')[1];
    readFileSync(u, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/\bl:\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) if (LEANS.test(m[2])) out.push({ file, line: i + 1, label: m[2] });
    });
  }
  return out;
}

/**
 * Options whose label signs or promises something that outlasts the tap (a promise, a guarantee, an exclusive, a
 * contract for years), with whether the option carries anything the engine keeps afterwards (a delayed consequence,
 * a flag, a term, a promise record). A label with nothing kept is a commitment made in words only: the game cannot
 * hold the founder to it, and no later card can know about it.
 */
export const SIGNS = /\b(exclusive|guarantee[ds]?|promise[ds]?|commit(?:s|ted)?|lock(?:ed)? (?:in|your)|longer contract|for (?:two|three|four|five|\d+) years|\d-year|three-year|two-year)\b/i;
const KEEPS = /\b(owe|later|flag|promise|term|set|arc|lk|lock|acct|next|pr|until|loan|bridge|stake|mind|chain|guide|bp|shock|mkt|dodge|stance)\s*:/;
export function signed(): { file: string; line: number; label: string; kept: boolean }[] {
  const out: { file: string; line: number; label: string; kept: boolean }[] = [];
  for (const u of files(ROOT)) {
    const file = u.pathname.split('/lib/engine/')[1], src = readFileSync(u, 'utf8');
    const hits = [...src.matchAll(/\bl:\s*(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => ({ i: m.index!, label: m[2], len: m[0].length }));
    hits.forEach((h, k) => {
      if (!SIGNS.test(h.label)) return;
      // the rest of the option: up to the next option's label, or a few lines on
      const rest = src.slice(h.i + h.len, Math.min(k + 1 < hits.length ? hits[k + 1].i : src.length, h.i + 900));
      out.push({ file, line: src.slice(0, h.i).split('\n').length, label: h.label, kept: KEEPS.test(rest) });
    });
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('decision-audit.ts')) {
  const a = audit(), l = leaning();
  if (process.argv[2] === 'json') console.log(JSON.stringify({ ...a, leaning: l }, null, 1));
  else {
    console.log(`player actions: ${a.actions.length}`);
    // by the place where chance is drawn, with every action that can get there
    const sites = new Map<string, Lead[]>();
    for (const x of a.leads) sites.set(x.at + '  ' + x.code, [...(sites.get(x.at + '  ' + x.code) || []), x]);
    console.log(`places where chance is drawn that a player's action can reach: ${sites.size}, from ${new Set(a.leads.map((x) => x.action)).size} actions\n`);
    for (const [site, l] of sites) console.log(`${site}\n    ${l.map((x) => x.action + (x.path.length ? ' (' + x.path.join(' > ') + ')' : '')).join('; ').slice(0, 300)}`);
    const sg = signed();
    console.log(`\noption labels that sign or promise something: ${sg.length}, of which ${sg.filter((x) => !x.kept).length} carry nothing the engine keeps`);
    for (const x of sg) console.log(`${x.kept ? 'kept   ' : 'words  '} ${(x.file + ':' + x.line).padEnd(34)} ${x.label}`);
    console.log(`\noption labels with a leaning word: ${l.length}`);
    for (const x of l) console.log(`${(x.file + ':' + x.line).padEnd(28)} ${x.label}`);
  }
}
