// On a phone there is one door to the company, and a waiting decision does not lock the player out of their own numbers.
// The browser code cannot run here, so this reads the source with the spaces taken out (like start-screen.test.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ui = read('lib/client/game-ui.ts').replace(/\s+/g, '');
const css = read('app/ui-system.css');

test('the Company tab opens how it is going and the departments; the Overview strip is gone on phones', () => {
  assert.ok(ui.includes("elseif(M.k==='depts')h=companyHTML();"));
  /* one row of tabs: Overview (how it is going) first, then the sheet's pages; Departments carries the count that need you */
  assert.ok(ui.includes("phone?tab('coTab','now','Overview'):''"), 'Overview is the first tab on a phone');
  assert.ok(ui.includes("tab('coPage',x.k,phone?x.short:x.label,x.k==='depts'?weak:0)"), 'then a tab for each page');
  assert.ok(ui.includes("coPage:(v:any)=>{COTAB='depts';COPAGE=String(v);renderModal();"), 'a page tab opens that page');
  assert.ok(ui.includes("sideTog:()=>{if(PHONE()){COTAB='now';returnA.depts();}"), 'old links to the panel open the page');
  assert.match(css, /\.sidetog,\.peek\{display:none!important\}/);
});

test('Inbox, Company and Finances open over a decision, with a way back to it', () => {
  assert.ok(ui.includes("constLOOKABLE=newSet(['inbox','depts','fin','team'])"));
  assert.ok(ui.includes("inbox:(id?:string)=>{lookFirst();LM={k:'inbox',focusId:id};"), 'inbox preserves the requested message');
  assert.ok(ui.includes('fin:()=>{lookFirst();'), 'fin');
  assert.ok(ui.includes('depts:(page?:string)=>{lookFirst();'), 'depts, on the page it was asked for');
  assert.ok(ui.includes('if(looking)h=backToDecision()+h;'));
  /* a decision that arrives by itself waits behind the page that is open; one your own move brought up does not */
  assert.ok(ui.includes("!CHECKING&&!OWNMOVE&&!!LM&&SHOWN===LM&&LOOKABLE.has(LM.k)&&S?.pending?.k==='event'"));
  assert.ok(ui.includes('OWNMOVE=!QOK.has(a.type);') && ui.includes('finally{OWNMOVE=false;'));
  const close = ui.slice(ui.indexOf('close:()=>{constP=S&&S.pending;'), ui.indexOf('close:()=>{constP=S&&S.pending;') + 260);
  assert.ok(close.indexOf('CHECKING=false;LM=null;renderModal();return;') > 0, 'closing the page goes back to the decision, and never dismisses it');
});

test('the phone camera rests on what is built, inside the part of the screen that is clear', () => {
  assert.ok(ui.includes('consthomeView=') && ui.includes('W.visH=b2-t2;'));
});
