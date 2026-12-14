// The GST notice abroad names the real tax office and the right return, not "the VAT department" or UK "sales tax returns".
import test from 'node:test';
import assert from 'node:assert/strict';
import { PACKS } from '../lib/engine/countries/index.ts';
import { loc } from '../lib/engine/countries/base.ts';
const SRC = "The GST department says your GSTR-1 and GSTR-3B don't match for last year";
const WANT: Record<string, RegExp> = { us: /^The state tax department .*sales tax returns/, uk: /^HMRC .*your VAT returns/, sg: /^IRAS .*GST returns/, ae: /^The Federal Tax Authority .*your VAT returns/, ng: /^The tax authority .*your VAT returns/ };
test('tax notices abroad name the local tax office', () => {
  for (const [k, re] of Object.entries(WANT)) {
    const out = loc((PACKS as any)[k], SRC).replace(/⁠/g, '');
    assert.match(out, re, k + ': ' + out);
    assert.ok(!/VAT department|GST department/.test(out), k + ': ' + out);
  }
});
