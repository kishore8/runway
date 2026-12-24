// On a phone nothing a player has to read or tap is off the edge of the screen, under a notice, or too small to hit.
// The browser code cannot run here, so this reads the source (like phone-company.test.ts). The measurements themselves
// were taken in the UI harness (tests/ui): see the numbers in each rule's comment.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ui = read('lib/client/game-ui.ts').replace(/\s+/g, '');
const css = (p: string) => read(p).replace(/\s+/g, '');

test('term sheets: one or two fit a phone, so Sign is never off the edge', () => {
  const c = css('app/globals.css');
  assert.ok(c.includes('#sheet.terms:not(:has(theadth:nth-child(4))){min-width:0;table-layout:fixed}'));
  assert.ok(c.includes('#sheet.termstd.btn{width:100%;white-space:normal}'));
});

test('who owns the company: words from the left, and on a phone the terms go under the name', () => {
  assert.ok(ui.includes('<divclass="scroll"><tableclass="plwideown">'), 'the cap table marks its table');
  assert.ok(ui.includes(`'<divclass="fn-tablefn-own"><tableclass="own">'`), 'the Owners tab keeps the mark');
  assert.ok(css('app/monsoon.css').includes('#sheet.finance.fn-own:is(th,td){text-align:left;white-space:normal}'));
  const c = css('app/globals.css');
  assert.ok(c.includes('#sheettable.owntr{display:grid;grid-template-columns:minmax(0,1fr)auto}'));
  assert.ok(c.includes('#sheettable.owntd:nth-child(3){grid-column:1/-1;'));
});

test('the year in review: every answer is on screen, and its two sides are marked like other decisions', () => {
  assert.ok(css('app/ui-system.css').includes('#sheet[data-room=yearend].ww-opts{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}'));
  assert.ok(css('app/phone-hud.css').includes('#sheet[data-room=yearend].ww-opt{padding:8px12px;gap:2px}'));
  assert.ok(ui.includes(`<spanclass="\${t==='For'?'pv-up':'pv-dn'}"><bclass="pv-side">\${t}</b>`), 'For and Against carry their side');
  assert.ok(css('app/decide.css').includes('#sheet.ww-optsmall.pv-up>.pv-side{color:#7fdc9c}'));
});

test('a result notice does not lie on the answers of a decision on a phone', () => {
  assert.ok(
    css('app/phone-hud.css').includes(
      'body.sheet-open:has(#modal.on#sheet:is(.decide,.ww-opts)).note{top:calc(8px+env(safe-area-inset-top))!important;bottom:auto!important}',
    ),
  );
});

test('small controls have a 44px tap area', () => {
  assert.ok(css('app/decide.css').includes('.decide.cut.dc-story.dc-more::after{content:"";position:absolute;inset:-12px-12px-6px}'));
  assert.ok(css('app/ui-system.css').includes('.seecity::after{content:"";position:absolute;inset:-5px}'));
  assert.ok(css('app/ui-system.css').includes('#sheet.partner-infosummary{padding:11px0;line-height:1.7}'));
  assert.ok(css('app/monsoon.css').includes('.rw-film-topbutton{padding:8px12px;font-size:12px;min-height:44px}'));
  assert.ok(css('app/globals.css').includes('#sheet.hq-reportsummary{padding:10px0;'));
  assert.ok(css('app/home-experience.css').includes('.st-deal::after{content:"";position:absolute;inset:-6px-8px}'));
});

test('standing orders: the rule in force is ticked, and each rule keeps its own buttons', () => {
  const c = css('app/ui-system.css');
  assert.ok(c.includes('#sheet.finance.fn-actions+.fn-note{margin-top:20px}'));
  assert.ok(c.includes('#sheet.finance.fn-actions.btn[aria-pressed=true]::before{content:"✓";'));
});
