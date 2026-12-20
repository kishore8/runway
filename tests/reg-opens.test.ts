// A filing's page says what the filing opens in this company's own story.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../lib/engine/core.ts';

const T0 = 1_800_000_000_000;
const company = (sector: string, city = 'Bengaluru') => { const { state } = E.newGame({ name: 'A', co: 'B', city, sector, year: 2026, seed: 7, now: T0 }); E.bindView(state); return state; };

test('GST opens real decisions for a company that sells goods', () => {
  company('skincare');
  const opens = E.regOpens('gst');
  assert.ok(opens.length > 0 && opens.length <= 4, 'a short list');
  assert.ok(opens.every((x) => typeof x === 'string' && x.length > 3));
  assert.ok(!opens.some((x) => /GST notice/.test(x)), 'the notice that follows registration is not sold as a benefit');
  assert.ok(opens.some((x) => x.includes(': ')), 'it names the option a card keeps locked until then');
});

test('the list is short and well formed for every sector and filing', () => {
  for (const sector of ['skincare', 'saas', 'food', 'coffee']) {
    company(sector);
    for (const id of ['gst', 'incorp', 'dpiit', 'tm']) { const o = E.regOpens(id); assert.ok(o.length <= 4); assert.equal(new Set(o).size, o.length, 'no repeats'); for (const line of o) assert.ok(line.trim().length > 3, `${sector}/${id}: ${line}`); }
  }
});

test('DPIIT recognition names the government seed fund that asks for it', () => {
  company('saas');
  assert.ok(E.regOpens('dpiit').some((x) => /Seed Fund/i.test(x)));
});

test('a filing nothing waits on opens nothing, and an unknown one is harmless', () => {
  company('saas');
  assert.deepEqual(E.regOpens('no-such-filing'), []);
  assert.ok(Array.isArray(E.regOpens('dsc')));
});

test('a city scheme shows only to a company in that city', () => {
  company('saas', 'Bengaluru'); const blr = E.regOpens('incorp');
  company('saas', 'Chennai'); const che = E.regOpens('incorp');
  assert.ok(blr.some((x) => /Karnataka/.test(x)) && !blr.some((x) => /StartupTN/.test(x)));
  assert.ok(che.some((x) => /StartupTN/.test(x)) && !che.some((x) => /Karnataka/.test(x)));
});
