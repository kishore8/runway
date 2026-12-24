import test from 'node:test';
import assert from 'node:assert/strict';
import { deskFrame } from '../lib/client/desk-frame.ts';

const SP = 2.6;
const block = (plots: number, h = 3) => ({ x: 1, z: -1, w: plots * SP, d: plots * SP, h });

test('a young campus is framed closer than all of the land, and never closer than the garage allows', () => {
  const wide = 32.7;
  const f = deskFrame(block(2), wide, 16 / 9, SP);
  assert.ok(f.dist < wide * 0.8, `closer than the land (${f.dist})`);
  assert.ok(f.dist >= 18);
  assert.equal(f.k, 1, 'centred on the buildings');
  assert.equal(
    deskFrame(block(0.5, 1), wide, 16 / 9, SP).dist,
    18,
    'one small building does not pull the camera into it',
  );
});

test('the camera pulls back as the campus grows, and stops at the whole of the land', () => {
  const wide = 40;
  let last = 0;
  for (let plots = 1; plots <= 9; plots++) {
    const f = deskFrame(block(plots), wide, 16 / 9, SP);
    assert.ok(f.dist >= last, 'never moves closer as the campus grows');
    assert.ok(f.dist <= wide, 'never further than the old framing');
    assert.ok(f.k >= 0 && f.k <= 1);
    last = f.dist;
  }
  const full = deskFrame(block(9), wide, 16 / 9, SP);
  assert.equal(full.dist, wide);
  assert.equal(full.k, 0, 'a full campus is centred on the land, as before');
});

test('the target slides, it does not jump, as the close framing meets the wide one', () => {
  const wide = 40;
  let last = 1;
  for (let plots = 1; plots <= 9; plots += 0.25) {
    const k = deskFrame(block(plots), wide, 16 / 9, SP).k;
    assert.ok(k <= last + 1e-9 && last - k < 0.35, `k falls smoothly (${last} to ${k})`);
    last = k;
  }
});

test('a tall head office and a narrow window both push the camera back', () => {
  const wide = 60;
  assert.ok(deskFrame(block(3, 12), wide, 16 / 9, SP).dist > deskFrame(block(3, 3), wide, 16 / 9, SP).dist);
  assert.ok(deskFrame(block(3), wide, 0.9, SP).dist > deskFrame(block(3), wide, 16 / 9, SP).dist);
});
