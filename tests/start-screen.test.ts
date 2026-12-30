// The way into the game is one screen (the home page), and /play never asks the set-up questions again.
// Three things went wrong before this was pinned down: /play drew the old three-step set-up while the saved company
// was loading (and kept it if the load failed), "Start a new game" went through that old set-up under a cover, and
// guest play came before Google sign-in. The browser code cannot run here, so most of this reads the source with the
// spaces taken out (like load-failed.test.ts), which keeps it independent of how the files are laid out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { db, post, json } from './stubs/routes.ts';

const read = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const tight = (s: string) => s.replace(/\s+/g, '');
const ui = tight(read('lib/client/game-ui.ts'));
const between = (src: string, a: string, b: string) => {
  const i = src.indexOf(a), j = src.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, `found ${a} … ${b}`);
  return src.slice(i, j);
};

test('/play covers the old set-up until the company has loaded, and sends a player without one to the start screen', () => {
  const render = between(ui, 'functionrender(){', 'if(countryWait())return;');
  assert.match(render, /constnoCompany=SLOT==='main'&&S\.phase==='intro'&&!KEEP_INTRO;cover\(noCompany\|\|LAUNCHING\);/, 'the cover goes up before anything else is drawn');
  assert.match(render, /noCompany&&LOADED==='main'&&!HOME_SETUP\.launch\)\{SENT_HOME=true;location\.replace\('\/'\)/, 'no company and nothing handed over: back to the start screen');
  const cover = between(ui, 'functioncover(on:boolean){', 'functionrender(){');
  assert.ok(cover.includes('Stilltryingtoreachyourcompany') && cover.includes('location.reload()'), 'a load that never finishes says so and offers a way out');
});

test('a company handed over from the start screen is started directly, never through the old set-up', () => {
  const launch = between(ui, 'functionhomeLaunch(){', 'asyncfunctionstartGame(');
  for (const old of ["$('#nm')", "$('#co')", "$('#ct')", 'A.reset()', 'startGame(', 'inSync()']) assert.ok(!launch.includes(old), `homeLaunch no longer touches ${old}`);
  // never before the server has answered for this player: a failed read is not "no company" (load-failed.test.ts)
  assert.match(launch, /if\(!S\|\|inflight\|\|LOADED!==SLOT\|\|!profileReady\)returnlater\(\);/);
  assert.ok(launch.indexOf('LOADED!==SLOT') < launch.indexOf("api('/api/game',body"), 'the load check comes before the new company is sent');
  // an account that already has a company keeps it unless the player came from "Start a new game"
  assert.match(launch, /if\(S\.phase!=='intro'&&!again\)\{[^}]*LAUNCHING=false;/);
  // a company that cannot be started goes back to the start screen with the answers and the reason
  assert.ok(launch.includes("returnbackToStart(why||"), 'failure returns to the start screen');
  const back = between(ui, 'functionbackToStart(why:string){', 'functionhomeLaunch(){');
  assert.ok(back.includes('sessionStorage.setItem(START_DRAFT') && back.includes("location.replace(HOME_SETUP.again?'/?again=1':'/')"));
  assert.ok(ui.includes("constSTART_DRAFT='rw-start-draft'") && read('app/home-experience.tsx').includes("const DRAFT_KEY = 'rw-start-draft'"), 'both sides use the same key');
});

test('the start screen is one screen: Google first, guest second, and the way back for a returning player', () => {
  const page = read('app/page.tsx');
  assert.ok(!/rw-title|title-play|href="#start"/.test(page), 'no separate title screen in front of the set-up');
  const home = read('app/home-experience.tsx');
  // the buttons themselves, not the notes above them
  const g = home.indexOf("'Continue with Google'}"), guest = home.indexOf("'Play as a guest'}"), ok = home.indexOf('className="st-ok"');
  assert.ok(ok > 0 && ok < g && g < guest, 'consent, then Google, then guest');
  assert.match(home.slice(home.lastIndexOf('<button', g), g), /st-primary/, 'Google is the filled button');
  assert.match(home.slice(home.lastIndexOf('<button', guest), guest), /st-quiet/, 'guest is the outline under it');
  assert.ok(home.includes('Continue {mine?.name') && home.includes('Start a new company'), 'a returning player continues, or starts a new company');
  // what each story leaves in the bank comes from the game's own table, not a second copy of the numbers
  assert.ok(home.includes("originFor(story, 'in').start.cash"));
});

test('every story offered on the start screen is one the game knows', async () => {
  const { ORIGIN_KEYS } = await import('../lib/engine/origins.ts');
  const ids = [...read('app/home-experience.tsx').matchAll(/\{ id: '([a-z]+)', name:/g)].map((m) => m[1]);
  assert.deepEqual([...ids].sort(), [...ORIGIN_KEYS].sort());
});

test('every story has its paper, every business a name to deal, and a dealt company fits the sign', async () => {
  const { PAPERS, dealt } = await import('../lib/start-paper.ts');
  const { ORIGIN_KEYS } = await import('../lib/engine/origins.ts');
  const { groups, markets } = await import('../lib/founding.ts');
  assert.deepEqual(Object.keys(PAPERS).sort(), [...ORIGIN_KEYS].sort());
  const css = read('app/home-experience.css');
  for (const k of ORIGIN_KEYS) assert.ok(css.includes(`.sc-${k},.fp-${k}{--paper:`), `${k} has its own sheet`);
  const home = read('app/home-experience.tsx'), marks = home.slice(home.indexOf('const MARK'), home.indexOf('const BUSINESSES'));
  for (const k of ORIGIN_KEYS) assert.ok(marks.includes(`  ${k}: '`), `${k} has its own mark`);
  const ids = groups.flatMap((g) => g.ideas.map((i) => i[0] as string)), seen = new Set<string>();
  let last = { sector: ids[0], city: Object.keys(markets)[0], story: 'laidoff' };
  for (let i = 0; i < 1500; i++) {
    const d = dealt(last.sector, last.city, last.story, [...ORIGIN_KEYS]);
    assert.ok(d.sector !== last.sector && d.city !== last.city && d.story !== last.story, 'a surprise changes everything');
    assert.ok(ids.includes(d.sector) && markets[d.city] && d.company.length <= 24 && !d.company.endsWith(' Works'), d.company);
    seen.add(d.sector);
    last = d;
  }
  assert.equal(seen.size, ids.length, 'any business can be dealt');
});

test('a signed-out visit to /play, and a sign-in that fails, both land on the start screen', () => {
  const mw = tight(read('middleware.ts'));
  assert.ok(mw.includes("url.pathname=req.nextUrl.pathname.startsWith('/play')?'/':'/login';"));
  const cb = read('app/auth/callback/route.ts');
  assert.ok(cb.includes("'/?e=link'") && cb.includes("'/?e=expired'") && !cb.includes('/login?e='));
  assert.ok(between(ui, 'asyncfunctionapi(', 'if(r.status===409)').includes("if(r.status===401){location.href='/';returnnull;}"));
});

test('/api/me names the company to go back to, and only when there is one', async () => {
  const { GET } = await import('../app/api/me/route.ts');
  const game = await import('../app/api/game/route.ts');
  db.reset();
  let me = (await json(await GET(new Request('https://runwaygame.app/api/me')))).body;
  assert.equal(me.active, false);
  assert.equal(me.company, null);
  assert.equal((await game.POST(post({ name: 'Asha', co: 'Kite Labs', city: 'Pune', sector: 'saas', year: 2026 }))).status, 200);
  me = (await json(await GET(new Request('https://runwaygame.app/api/me')))).body;
  assert.equal(me.active, true);
  assert.deepEqual(me.company, { name: 'Kite Labs' });
  assert.equal(me.summary, undefined);
  const saved = JSON.stringify(db.rows('games')[0].state);
  const preview = (await json(await GET(new Request('https://runwaygame.app/api/me?screen=home')))).body;
  assert.equal(preview.summary.city, 'Pune');
  assert.equal(preview.summary.year, 1);
  assert.equal(JSON.stringify(db.rows('games')[0].state), saved);
});

test('a new company only replaces the main save confirmed on the start screen', async () => {
  const { GET } = await import('../app/api/me/route.ts');
  const game = await import('../app/api/game/route.ts');
  db.reset();
  const start = (co: string, expectedCompany: string | null) =>
    game.POST(post({ name: 'Asha', co, city: 'Pune', sector: 'saas', year: 2026, expectedCompany }));
  assert.equal((await start('First', null)).status, 200);
  const first = (await json(await GET(new Request('https://runwaygame.app/api/me')))).body.companyId;
  assert.ok(first);
  assert.equal((await start('Unconfirmed', null)).status, 412);
  assert.equal((await start('Second', first)).status, 200);
  assert.equal((await start('Stale tab', first)).status, 412);
  assert.equal((await json(await GET(new Request('https://runwaygame.app/api/me')))).body.company.name, 'Second');
});

test('the handoff is tab-scoped and both restart paths carry confirmation into the game', () => {
  const home = tight(read('app/home-experience.tsx'));
  assert.ok(home.includes('sessionStorage.setItem(HOME_KEY,') && ui.includes('sessionStorage.getItem(HOME_KEY)'));
  assert.ok(home.includes('again:replacing||') && home.includes('expectedCompany:replacing?mine?.id:null'));
  assert.ok(ui.includes('expectedCompany:HOME_SETUP.expectedCompany'));
  assert.ok(ui.includes("if(fromHome||HOME_SETUP.launch){localStorage.setItem('runway-slot','main')"));
});

test('a save changed between the read and the retire operation survives', async t => {
  const user = (globalThis as any).__testUser;
  (globalThis as any).__testUser = { id: 'restart-race' };
  t.after(() => { (globalThis as any).__testUser = user; db.reset(); });
  const game = await import('../app/api/game/route.ts');
  db.reset();
  const setup = { name: 'Asha', co: 'First', city: 'Pune', sector: 'saas', year: 2026 };
  await game.POST(post(setup));
  const expectedCompany = db.rows('games')[0].id;
  db.before = q => {
    if (q.table === 'games' && q.op === 'update' && q.body.status === 'ended') {
      db.rows('games')[0].id = 'another-save';
      db.before = null;
    }
  };
  const response = await game.POST(post({ ...setup, co: 'Stale', expectedCompany }));
  assert.equal(response.status, 503);
  assert.deepEqual(db.rows('games').map(r => [r.id, r.status]), [['another-save', 'active']]);
});
