#!/usr/bin/env node
/*
 * Moves one section of lib/engine/core.ts into a file of its own under lib/engine/systems/.
 *
 *   node scripts/move-section.mjs "rivals that fight back" rivals
 *
 * The first argument is the start of the section's banner title (npm run map lists them); the second is the new file's
 * name. The script works out what the section reads from the rest of core.ts and exports those names there, imports
 * them in the new file, and has core.ts import back whatever it still calls. Shared state comes from state.ts.
 *
 * It only moves text. Afterwards:
 *   1. npm run format:big, and format the new file the same way
 *   2. load the engine once (any test does); a section that runs code while loading can fail here: move it back
 *   3. npm run sim before and after must print the same games
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
const [want, outName] = process.argv.slice(2);
if (!want || !outName) { console.error('usage: node scripts/move-section.mjs "<start of the section title>" <new-file-name>'); process.exit(1); }
const file = 'lib/engine/core.ts', outFile = `lib/engine/systems/${outName}.ts`, src = fs.readFileSync(file, 'utf8');
const program = ts.createProgram([file], { noResolve: true, noLib: true, target: ts.ScriptTarget.ESNext }, ts.createCompilerHost({}));
const sf = program.getSourceFile(file), ck = program.getTypeChecker();
const lines = src.split('\n'); const cuts = []; let off = 0; const lineStart = lines.map((l) => { const o = off; off += l.length + 1; return o; });
lines.forEach((l, i) => { const m = /^\/\* [-=]{3,} ?(.*)/.exec(l); if (m) cuts.push({ line: i, title: m[1].replace(/[-=*/\s]+$/, '').trim() }); });
const k = cuts.findIndex((c) => c.title.startsWith(want)); if (k < 0) throw new Error('no section ' + want);
const from = lineStart[cuts[k].line], to = k + 1 < cuts.length ? lineStart[cuts[k + 1].line] : src.length;
const inside = (n) => n.getStart() >= from && n.getEnd() <= to;
const top = new Map();
const listed = new Set(); // names exported through an `export { a, b }` list
for (const st of sf.statements) if (ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause)) st.exportClause.elements.forEach((e) => listed.add((e.propertyName || e.name).text));
for (const st of sf.statements) {
  const exported0 = !!(st.modifiers || []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  let exported = exported0;
  const add = (n, kind, extra = {}) => { const sym = ck.getSymbolAtLocation(n); if (sym) top.set(sym, { name: n.text, kind, st, exported: exported0 || listed.has(n.text), viaList: !exported0 && listed.has(n.text), in: inside(st), ...extra }); };
  if (ts.isFunctionDeclaration(st) && st.name) add(st.name, 'fn');
  else if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach((d) => { const walk = (n) => { if (ts.isIdentifier(n)) add(n, 'const'); else n.elements.forEach((e) => e.name && walk(e.name)); }; walk(d.name); });
  else if ((ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isClassDeclaration(st) || ts.isEnumDeclaration(st)) && st.name) add(st.name, 'type');
  else if (ts.isImportDeclaration(st) && st.importClause) { const c = st.importClause, mod = st.moduleSpecifier.text, typeOnly = !!c.isTypeOnly;
    if (c.name) add(c.name, 'import', { mod, how: 'default', typeOnly });
    if (c.namedBindings) { if (ts.isNamespaceImport(c.namedBindings)) add(c.namedBindings.name, 'import', { mod, how: 'ns', typeOnly }); else c.namedBindings.elements.forEach((e) => add(e.name, 'import', { mod, how: 'named', orig: (e.propertyName || e.name).text, typeOnly: typeOnly || !!e.isTypeOnly })); } }
}
const needs = new Map(), imps = new Map(), usedOutside = new Set();
const visit = (n) => {
  if (ts.isIdentifier(n)) { const p = n.parent;
    const prop = (ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n) || (ts.isMethodDeclaration(p) && p.name === n) || (ts.isPropertySignature(p) && p.name === n) || (ts.isBindingElement(p) && p.propertyName === n);
    if (!prop) { let sym = ck.getSymbolAtLocation(n); if (sym && ts.isShorthandPropertyAssignment(p)) sym = ck.getShorthandAssignmentValueSymbol(p) || sym; const d = sym && top.get(sym);
      if (d) { const here = n.getStart() >= from && n.getEnd() <= to; if (here && d.kind === 'import') imps.set(d.name, d); else if (here && !d.in) needs.set(d.name, d); else if (!here && d.in) usedOutside.add(d.name); } } }
  ts.forEachChild(n, visit);
};
visit(sf);
// imports that sit inside the section stay in core.ts (others may use them); the new file gets its own copies
const edits = []; const stayImports = [];
for (const st of sf.statements) if (inside(st) && ts.isImportDeclaration(st)) stayImports.push(src.slice(st.getStart(), st.getEnd()));
let body = src.slice(from, to);
const bodyEdits = [];
for (const st of sf.statements) {
  if (!inside(st)) continue;
  if (ts.isImportDeclaration(st)) { bodyEdits.push({ pos: st.getStart() - from, end: st.getEnd() - from, text: '' }); continue; }
  const exported = !!(st.modifiers || []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  const names = ts.isVariableStatement(st) ? st.declarationList.declarations.flatMap((d) => { const o = []; const w = (n) => (ts.isIdentifier(n) ? o.push(n.text) : n.elements.forEach((e) => e.name && w(e.name))); w(d.name); return o; }) : st.name ? [st.name.text] : [];
  if (!exported && names.some((n) => usedOutside.has(n) || listed.has(n))) bodyEdits.push({ pos: st.getStart() - from, end: st.getStart() - from, text: 'export ' });
}
bodyEdits.sort((a, b) => b.pos - a.pos); for (const e of bodyEdits) body = body.slice(0, e.pos) + e.text + body.slice(e.end);
// names core.ts exported from this section keep being exported from core.ts
const reexport = [], importBack = [];
const listMoved = [];
for (const d of top.values()) if (d.in && d.kind !== 'import') { if (d.viaList) listMoved.push(d.name); else if (d.exported) reexport.push(d.name); if (usedOutside.has(d.name) || d.viaList) importBack.push(d.name); }
if (listMoved.length) console.log('NOTE: stays in core export list (imported back):', listMoved.join(', '));
// make what the section needs from core.ts exported there
const toExport = new Set();
for (const d of needs.values()) if (!d.exported) toExport.add(d.st);
for (const st of toExport) edits.push({ pos: st.getStart(), end: st.getStart(), text: 'export ' });
const rel = (mod) => { if (!mod.startsWith('.')) return mod; const abs = path.posix.normalize(path.posix.join('lib/engine', mod)); let r = path.posix.relative('lib/engine/systems', abs); return r.startsWith('.') ? r : './' + r; };
const byMod = new Map();
for (const d of imps.values()) { const key = rel(d.mod); if (!byMod.has(key)) byMod.set(key, []); byMod.get(key).push(d); }
const importLines = [];
for (const [mod, ds] of byMod) {
  for (const d of ds.filter((x) => x.how === 'ns')) importLines.push(`import ${d.typeOnly ? 'type ' : ''}* as ${d.name} from '${mod}';`);
  for (const d of ds.filter((x) => x.how === 'default')) importLines.push(`import ${d.name} from '${mod}';`);
  const named = ds.filter((x) => x.how === 'named'); if (named.length) importLines.push(`import { ${named.map((d) => (d.typeOnly ? 'type ' : '') + (d.orig !== d.name ? d.orig + ' as ' + d.name : d.name)).join(', ')} } from '${mod}';`);
}
const needNames = [...needs.values()];
const coreLine = needNames.length ? `import { ${needNames.map((d) => (d.kind === 'type' ? 'type ' : '') + d.name).sort().join(', ')} } from '../core.ts';` : '';
const header = `/*\n * ${cuts[k].title}\n *\n * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the\n * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.\n */\n`;
fs.mkdirSync('lib/engine/systems', { recursive: true });
fs.writeFileSync(outFile, header + importLines.join('\n') + '\n' + coreLine + '\n\n' + body.replace(/^\/\* [-=]{3,}[^\n]*\n/, (first) => (first.includes('*/') ? '' : '/*\n')));
const pointer = `/* ---------- ${cuts[k].title}: now in systems/${outName}.ts ---------- */\n` + stayImports.join('\n') + (stayImports.length ? '\n' : '') + (importBack.length ? `import { ${importBack.sort().join(', ')} } from './systems/${outName}.ts';\n` : '') + (reexport.length ? `export { ${reexport.sort().join(', ')} } from './systems/${outName}.ts';\n` : '');
edits.push({ pos: from, end: to, text: pointer });
edits.sort((a, b) => b.pos - a.pos || b.end - a.end);
let out = src; for (const e of edits) out = out.slice(0, e.pos) + e.text + out.slice(e.end);
fs.writeFileSync(file, out);
console.log(`${cuts[k].title} -> ${outFile}: ${Math.round((to - from) / 1024)} KB; needs ${needNames.length} from core (${toExport.size} newly exported), ${imps.size} other imports, core imports back ${importBack.length}, re-exports ${reexport.length}`);
