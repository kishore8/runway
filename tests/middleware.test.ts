// Public pages skip the Supabase Auth round trip in the middleware, but never trust a client-sent user header,
// and nothing that needs a signed-in player is on the public list. (next/server cannot load in these tests,
// so this reads the source, like action-shape.test.ts.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the middleware skips auth only on public paths, and still strips forged user headers there', () => {
  const src = fs.readFileSync(new URL('../middleware.ts', import.meta.url), 'utf8');
  const list = src.match(/const PUBLIC = new Set\((\[[^\]]*\])\)/);
  assert.ok(list, 'PUBLIC list found');
  const pub: string[] = JSON.parse(list![1].replace(/'/g, '"'));
  for (const p of pub) {
    assert.ok(!/^\/(play|account|admin|join|team|auth|login)/.test(p), `${p} needs a user`);
    const route = new URL(`../app${p === '/' ? '' : p}/route.ts`, import.meta.url), page = new URL(`../app${p === '/' ? '' : p}/page.tsx`, import.meta.url);
    const code = fs.existsSync(route) ? fs.readFileSync(route, 'utf8') : fs.existsSync(page) ? fs.readFileSync(page, 'utf8') : '';
    assert.ok(!/requireUser|userClient|auth\.getUser/.test(code), `${p} reads the signed-in user, so it cannot skip the middleware's check`);
  }
  const early = src.slice(src.indexOf('PUBLIC.has('), src.indexOf('createServerClient(process'));
  assert.match(early, /h\.delete\('x-runway-uid'\)/);
  assert.match(early, /h\.delete\('x-runway-email'\)/);
  assert.ok(src.indexOf('bad origin') < src.indexOf('PUBLIC.has('), 'the cross-site write check still runs first');
});

test('a guest stays a guest across the hand-off from the middleware to a route', () => {
  const mw = fs.readFileSync(new URL('../middleware.ts', import.meta.url), 'utf8');
  const server = fs.readFileSync(new URL('../lib/supabase/server.ts', import.meta.url), 'utf8');
  assert.equal(mw.split("h.delete('x-runway-anon')").length - 1, 2, 'a client-sent copy is dropped on both paths');
  assert.match(mw, /if \(data\.user\.is_anonymous\) h\.set\('x-runway-anon', '1'\)/);
  assert.match(server, /is_anonymous: h\.get\('x-runway-anon'\) === '1'/, 'requireUser passes it on');
  for (const route of ['me', 'payments/order']) {
    const code = fs.readFileSync(new URL(`../app/api/${route}/route.ts`, import.meta.url), 'utf8');
    assert.match(code, /user\.is_anonymous/);
    assert.ok(!/\(user as any\)\.is_anonymous/.test(code), `${route} reads a typed field, not a guess`);
  }
});
