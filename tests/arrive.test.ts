import test from 'node:test';
import assert from 'node:assert/strict';
import { arrivePose, glideEase, ARRIVE_SECONDS } from '../lib/client/arrive.ts';

const rest = { yaw: 0.56, pitch: 0.7, dist: 24 };

test('the arrival starts further out, lower and to one side, and ends exactly at rest', () => {
  const start = arrivePose(rest, 0);
  assert.ok(start.dist > rest.dist * 1.3 && start.dist < rest.dist * 1.6);
  assert.ok(start.pitch < rest.pitch && start.pitch >= 0.34);
  assert.ok(start.yaw < rest.yaw - 0.3);
  assert.deepEqual(arrivePose(rest, ARRIVE_SECONDS), rest);
  assert.deepEqual(arrivePose(rest, ARRIVE_SECONDS + 5), rest);
});

test('the camera only ever moves towards its resting place', () => {
  let last = arrivePose(rest, 0);
  for (let s = 0.05; s <= ARRIVE_SECONDS + 0.1; s += 0.05) {
    const p = arrivePose(rest, s);
    assert.ok(p.dist <= last.dist + 1e-9 && p.dist >= rest.dist - 1e-9);
    assert.ok(p.pitch >= last.pitch - 1e-9 && p.pitch <= rest.pitch + 1e-9);
    assert.ok(p.yaw >= last.yaw - 1e-9 && p.yaw <= rest.yaw + 1e-9);
    last = p;
  }
});

test('it starts and stops gently: no jump in the first or the last frame', () => {
  const frame = 1 / 60;
  const a = arrivePose(rest, 0),
    b = arrivePose(rest, frame),
    y = arrivePose(rest, ARRIVE_SECONDS - frame);
  assert.ok(Math.abs(b.dist - a.dist) < 0.01, 'the first frame barely moves');
  assert.ok(Math.abs(y.dist - rest.dist) < 0.01, 'the last frame barely moves');
  assert.equal(glideEase(0), 0);
  assert.equal(glideEase(1), 1);
  assert.equal(glideEase(-3), 0);
  assert.equal(glideEase(9), 1);
});

test('a camera that already rests low is not pushed along the ground', () => {
  const low = { yaw: 0.56, pitch: 0.4, dist: 14 };
  const start = arrivePose(low, 0);
  assert.ok(start.pitch >= 0.34, `starts at ${start.pitch}`);
  assert.equal(arrivePose({ ...low, pitch: 0.3 }, 0).pitch, 0.3, 'already below the floor: left where it is');
});
