// A start picked on the home page survives sign-in, as a guest or through Google, and nothing else can be smuggled in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { afterLogin, loginCookie, pathFromCookie } from '../lib/after-login.ts';

const sent = (path: string) => 'theme=dark; ' + loginCookie(path).split(';')[0] + '; other=1';

test('the picked start comes back after sign-in', () => {
  assert.equal(afterLogin('?start=student'), '/play?start=student');
  assert.equal(pathFromCookie(sent('/play?start=student')), '/play?start=student');
  assert.equal(pathFromCookie(sent('/')), '/');
  assert.equal(pathFromCookie(sent('/play')), '/play');
  assert.equal(pathFromCookie(sent('/india')), '/india');
  assert.equal(afterLogin('?next=/india'), '/india');
});

test('a failed sign-in keeps the start; a fresh visit does not pick up an old one', () => {
  assert.equal(afterLogin('?e=link', sent('/play?start=heir')), '/play?start=heir');
  assert.equal(afterLogin('?e=expired', sent('/india')), '/india');
  assert.equal(afterLogin('', sent('/play?start=heir')), '/play');
});

test('unknown starts and outside addresses go to the plain game', () => {
  for (const q of ['?start=serial', '?start=nope', '?start=//evil.com', '?next=https://evil.com']) assert.equal(afterLogin(q), '/play');
  for (const c of ['', null, 'after_login=play-nope', 'after_login=//evil.com', 'after_login=play-serial', 'xafter_login=india']) assert.equal(pathFromCookie(c), '/play');
});
