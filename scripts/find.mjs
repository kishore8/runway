#!/usr/bin/env node
/*
 * Find your way around the code, above all the two big files (the engine and the screen), whose lines are too long
 * for an ordinary search to be readable. Needs nothing installed.
 *
 *   npm run map                       the sections of the two big files: where each starts and how big it is
 *   npm run find -- hireCost          every place a name is used: file:line, section, nearest function, a short excerpt
 *   npm run find -- hireCost --def    only the places that define it
 *   npm run find -- "All desks"       text with spaces is searched as written
 *
 * More: --any (match inside longer names), -i (ignore case), --all (no cap on results), --in lib/engine (one folder).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BIG = ['lib/engine/core.ts', 'lib/client/game-ui.ts'];
const DIRS = ['app', 'lib', 'tests', 'scripts', 'supabase'];
const EXT = new Set(['.ts', '.tsx', '.css', '.sql', '.mjs']);
const SKIP = new Set(['node_modules', '.next', '.git']);

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** A section starts at a banner comment: a line that opens with a comment and a row of dashes or equals signs. */
export function sections(text) {
  const lines = text.split('\n'), out = [];
  lines.forEach((l, i) => {
    const m = /^\/\* [-=]{3,} ?(.*)/.exec(l);
    if (m) out.push({ line: i + 1, title: m[1].replace(/[-=*/\s]+$/, '').trim() || '(untitled)' });
  });
  if (!out.length || out[0].line > 1) out.unshift({ line: 1, title: '(top of file: imports, tables, helpers)' });
  out.forEach((s, k) => {
    s.end = k + 1 < out.length ? out[k + 1].line - 1 : lines.length;
    s.bytes = lines.slice(s.line - 1, s.end).reduce((n, l) => n + l.length + 1, 0);
  });
  return out;
}

function sectionAt(secs, line) {
  let found = secs[0];
  for (const s of secs) { if (s.line <= line) found = s; else break; }
  return found;
}

const NAMED = /(?:function\*?\s+([\w$]+)|([\w$]+)\s*[:=]\s*(?:async\s*)?(?:\([^()]*\)|[\w$]+)\s*(?::\s*[\w$<>[\]|. ]+)?=>)/g;
const OPENS = /^(?:export\s+)?(?:async\s+)?(?:function\*?\s+([\w$]+)|(?:const|let|var)\s+([\w$]+)\s*[:=])/;

/** The function a position sits in, as near as a text search can tell: the last one named before it on the line,
 *  else the one that opens the nearest earlier line starting at the margin. */
function nearestFn(lines, li, col) {
  let name = '', m;
  const before = lines[li].slice(0, col);
  NAMED.lastIndex = 0;
  while ((m = NAMED.exec(before))) name = m[1] || m[2];
  if (name) return name;
  for (let k = li; k >= 0 && k > li - 400; k--) {
    const o = OPENS.exec(lines[k]);
    if (o) return o[1] || o[2];
  }
  return '';
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function isDef(line, col, term) {
  const before = line.slice(0, col), after = line.slice(col + term.length);
  if (/(?:function\*?|const|let|var|class|type|interface|enum)\s+$/.test(before)) return true;
  if (/(?:^|[,{(\s])$/.test(before) && /^\s*[:=]\s*(?:async\s*)?(?:\([^()]*\)|[\w$]+)\s*(?::\s*[\w$<>[\]|. ]+)?=>/.test(after)) return true;
  if (/^\s*$/.test(before) && /^\s*:/.test(after)) return true;
  return false;
}

function walk(rel, files) {
  let entries = [];
  try { entries = fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const p = rel + '/' + e.name;
    if (e.isDirectory()) walk(p, files);
    else if (EXT.has(path.extname(e.name))) files.push(p);
  }
}

export function find(term, o = {}) {
  const ident = /^[\w$]+$/.test(term);
  const src = ident && !o.any ? `(?<![\\w$])${esc(term)}(?![\\w$])` : esc(term);
  const files = [];
  (o.in ? [o.in.replace(/\/+$/, '')] : DIRS).forEach((d) => walk(d, files));
  const hits = [];
  for (const f of files) {
    const text = read(f);
    if (!(o.i ? text.toLowerCase().includes(term.toLowerCase()) : text.includes(term))) continue;
    const lines = text.split('\n'), secs = BIG.includes(f) ? sections(text) : null;
    lines.forEach((line, li) => {
      const re = new RegExp(src, o.i ? 'gi' : 'g');
      let m, perLine = 0;
      while ((m = re.exec(line)) && perLine < 4) {
        perLine++;
        const def = isDef(line, m.index, m[0]);
        if (o.def && !def) continue;
        const a = Math.max(0, m.index - 70), b = Math.min(line.length, m.index + m[0].length + 90);
        hits.push({
          file: f, line: li + 1, def, fn: nearestFn(lines, li, m.index),
          section: secs ? sectionAt(secs, li + 1).title : '',
          text: (a > 0 ? '…' : '') + line.slice(a, b).replace(/\s+/g, ' ').trim() + (b < line.length ? '…' : ''),
        });
      }
    });
  }
  const rank = (h) => (h.def ? 0 : 1) * 10 + (BIG.includes(h.file) ? 0 : h.file.startsWith('tests/') ? 2 : 1);
  return hits.sort((x, y) => rank(x) - rank(y) || x.file.localeCompare(y.file) || x.line - y.line);
}

function printMap() {
  for (const f of BIG) {
    const text = read(f), secs = sections(text);
    console.log(`\n${f}  ·  ${text.split('\n').length - (text.endsWith('\n') ? 1 : 0)} lines, ${Math.round(text.length / 1024)} KB, ${secs.length} sections`);
    for (const s of secs) console.log(`  ${String(s.line).padStart(5)}  ${String(Math.round(s.bytes / 1024)).padStart(3)} KB  ${s.title}`);
  }
  console.log('\nOpen a section by its line number. To find a name: npm run find -- <name>   (add --def for where it is defined)');
}

function main(argv) {
  const flags = new Set(), words = [];
  let folder = '';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--in') folder = argv[++i] || '';
    else if (argv[i].startsWith('-')) flags.add(argv[i]);
    else words.push(argv[i]);
  }
  const term = words.join(' ');
  if (!term) return printMap();
  const hits = find(term, { def: flags.has('--def'), any: flags.has('--any'), i: flags.has('-i'), in: folder });
  if (!hits.length) return console.log(`Nothing found for "${term}".${flags.has('--def') ? ' Try without --def.' : flags.has('--any') ? '' : ' Try --any to match inside longer names, or -i to ignore case.'}`);
  const cap = flags.has('--all') ? hits.length : 40, nFiles = new Set(hits.map((h) => h.file)).size;
  for (const h of hits.slice(0, cap)) {
    console.log(`${h.def ? 'def ' : '    '}${h.file}:${h.line}${h.fn ? '  in ' + h.fn : ''}${h.section ? '  [' + h.section + ']' : ''}`);
    console.log(`      ${h.text}`);
  }
  console.log(`\n${hits.length} place${hits.length === 1 ? '' : 's'} in ${nFiles} file${nFiles === 1 ? '' : 's'}${hits.length > cap ? `, showing the first ${cap} (definitions first). Add --all for the rest, or --in <folder> to narrow.` : '.'}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
