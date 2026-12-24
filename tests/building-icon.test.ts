// The list icon of a building is drawn from the same parts as its 3D model (lib/client/building-icon.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildingIcon, draw, parts, mix } from '../lib/client/building-icon.ts';

const KINDS = ['hq', 'lab', 'sales', 'mkt', 'farm', 'cafe', 'shield', 'ai', 'wh', 'hub', 'acad', 'gym', 'studio'];
const ARCHS = ['software', 'fintech', 'food', 'brand', 'hardware', 'marketplace', 'property', 'health', 'edu'];
const SECTORS = ['', 'upi', 'saas', 'health', 'ev', 'solar', 'coffee', 'skincare', 'agri', 'prop', 'food', 'chips', 'shoes', 'razor', 'logistics', 'edtech', 'qcom'];

test('every kind of building, in every business family and at every level, draws a clean picture', () => {
  let n = 0, biggest = 0;
  for (const t of KINDS)
    for (const arch of ARCHS)
      for (const sector of t === 'farm' || t === 'wh' ? SECTORS : [''])
        for (const lvl of [1, 2, 4, 7, 12]) {
          const svg = buildingIcon({ t, lvl, a: '#4f8ff7', dk: 0x2f63c7, arch, sector, goods: lvl % 2 === 0, brand: '#ff5a8a' });
          assert.ok(svg.length > 200, `${t} ${arch} ${sector} L${lvl} drew something`);
          assert.ok(!/NaN|undefined|Infinity/.test(svg), `${t} ${arch} ${sector} L${lvl} has no broken numbers`);
          for (const m of svg.matchAll(/d="M([^"]+)"/g))
            for (const v of m[1].split(/[ LMZA]+/).filter(Boolean).map(Number)) assert.ok(v > -40 && v < 140, `${t} ${arch} ${sector} L${lvl} stays in its box (${v})`);
          biggest = Math.max(biggest, svg.length);
          n++;
        }
  assert.ok(n > 500);
  assert.ok(biggest < 12000, `no icon is heavy (${biggest} characters)`);
});

test('the icon carries what makes the 3D building recognisable', () => {
  const pay = buildingIcon({ t: 'farm', lvl: 1, a: '#888', dk: '#666', arch: 'fintech', sector: 'upi' });
  assert.match(pay, />PAY</, 'the payments building says PAY');
  const purple = [...pay.matchAll(/fill="#([0-9a-f]{6})"/g)].some((m) => {
    const [r, g, b] = [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16));
    return b > 150 && r > 110 && g < r - 25 && g < b - 60;
  });
  assert.ok(purple, 'and has its purple roof');
  assert.notEqual(pay, buildingIcon({ t: 'farm', lvl: 1, a: '#888', dk: '#666', arch: 'software', sector: 'saas' }), 'another business gets its own building');
  const legal = buildingIcon({ t: 'shield', lvl: 2, a: '#3fbf8f', dk: '#23906a', sign: (_t, d) => (d === 'LEGAL' ? 'COMPLIANCE' : d) });
  assert.match(legal, />COMPLIANCE</, 'the sign uses the word this business uses');
  const hq1 = buildingIcon({ t: 'hq', lvl: 1, a: '#e8504a', dk: '#b8322e' }),
    hq6 = buildingIcon({ t: 'hq', lvl: 6, a: '#e8504a', dk: '#b8322e' });
  assert.notEqual(hq1, hq6, 'a higher level is a taller building');
  assert.equal(buildingIcon({ t: 'hq', lvl: 6, a: '#e8504a', dk: '#b8322e' }), hq6, 'the same building is drawn the same');
});

test('a thin thing lying on a big thing is painted after it', () => {
  // the sign of the AI lab sits low on a tall block: by the middle of each face it would be painted first and vanish
  const g = parts({ t: 'ai', lvl: 6, a: '#8a6cf0', dk: '#5b3fc4' }), svg = draw(g);
  const sign = svg.indexOf('>AI LAB<'),
    walls = [...svg.matchAll(/<path/g)].map((m) => m.index!);
  assert.ok(sign > 0, 'the sign is drawn');
  assert.ok(walls.filter((k) => k < sign).length > walls.length / 2, 'and it comes after most of the building, not before it');
});

test('colours mix the way the 3D engine mixes them (in linear light)', () => {
  assert.equal(mix('#000000', '#ffffff', 0), '#000000');
  assert.equal(mix('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#bcbcbc');
  assert.equal(mix(0xff0000, '#00f', 0.5), '#bc00bc');
});
