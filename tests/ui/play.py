# Plays a whole game in the UI harness like a person would, and reports UI/UX problems on every screen it reaches.
#   python3 tests/ui/play.py http://localhost:8765 OUTDIR [steps] [width] [seed] [saved-state.json]
# Checks after every tap: page errors, console errors, broken text (undefined/NaN/null/[object), anything wider than
# the screen, unlabeled or tiny buttons, and modal buttons hidden under the bottom tab bar. Saves one screenshot per
# new screen (by its heading) so a person can review the look.
import asyncio, json, os, random, re, sys
from playwright.async_api import async_playwright

BASE, OUT = sys.argv[1], sys.argv[2]
STEPS = int(sys.argv[3]) if len(sys.argv) > 3 else 250
WIDTH = int(sys.argv[4]) if len(sys.argv) > 4 else 390
SEED = int(sys.argv[5]) if len(sys.argv) > 5 else 1
STATE = sys.argv[6] if len(sys.argv) > 6 else ''
random.seed(SEED)
os.makedirs(OUT, exist_ok=True)

CHECK = r"""() => {
 const iss = [], W = innerWidth, H = innerHeight;
 const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (e.closest('details:not([open])') && !e.closest('summary')) return false; return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
 const desc = e => (e.tagName + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (e.innerText || '').trim().slice(0, 40).replace(/\s+/g, ' ') + '"');
 const t = document.body.innerText;
 const bad = t.match(/.{0,40}\b(undefined|NaN|\[object Object\]|Infinity|null)\b.{0,30}/g);
 if (bad) iss.push('TEXT ' + bad.slice(0, 2).join(' | ').replace(/\s+/g, ' '));
 if (document.documentElement.scrollWidth > W + 2) iss.push('PAGE scrolls sideways: ' + document.documentElement.scrollWidth + 'px');
 const scroller = e => { let p = e.parentElement; while (p && p !== document.body) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) return true; p = p.parentElement; } return false; };
 let n = 0;
 for (const e of document.querySelectorAll('#app *, #sheet *, .sheet *, .modal *')) {
   if (n > 3) break; if (!vis(e)) continue; const r = e.getBoundingClientRect();
   if (r.right > W + 2 && r.left < W && !scroller(e) && e.children.length === 0) { iss.push('OVERFLOW ' + desc(e) + ' right=' + Math.round(r.right)); n++; }
 }
 const tab = document.querySelector('#tabbar'); const tr = tab && vis(tab) ? tab.getBoundingClientRect() : null;
 for (const b of document.querySelectorAll('button, [data-act]')) {
   if (!vis(b)) continue; const r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue;
   const label = (b.innerText || '').trim() || b.getAttribute('aria-label') || b.title;
   if (!label) iss.push('NOLABEL ' + desc(b) + ' act=' + (b.dataset.act || ''));
   if ((r.height < 30 || r.width < 30) && !b.closest('#tabbar') && b.tagName === 'BUTTON') iss.push('SMALL ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + desc(b));
   if (tr && !b.closest('#tabbar') && b.closest('#sheet, .sheet, .modal') && r.top < tr.top && r.bottom > tr.top + 4 && r.bottom < tr.bottom + 200) {
     const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(H - 1, r.bottom - 3));
     let sc = b.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
     const more = sc && sc !== document.body ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2 : false;
     if (hit && hit.closest('#tabbar') && !more) iss.push('UNDER-TABBAR (cannot scroll clear) ' + desc(b));
   }
 }
 return [...new Set(iss)];
}"""

SCREEN = r"""() => { const m = document.querySelector('#sheet h2, .sheet h2, .modal h2, #sheet h3, .modal h3');
  const tour = document.querySelector('.tour-card h3');
  return (tour ? 'tour:' + tour.innerText : m && m.offsetParent ? m.innerText : 'main:' + (document.body.className || '')).slice(0, 60); }"""

ACTS = r"""() => { const top = document.querySelector('#modal.on') || null; return [...(top || document).querySelectorAll('[data-act]')].filter(e => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && getComputedStyle(e).visibility !== 'hidden'; })
  .map(e => ({ a: e.dataset.act, v: e.dataset.v || '', t: (e.innerText || '').trim().slice(0, 30), modal: !!(top || e.closest('#sheet, .sheet')), tab: !!e.closest('#tabbar') })) }"""

SKIP = {'mute', 'career', 'demo', 'logout', 'signin', 'login', 'share', 'copy', 'rdCopy', 'reset', 'newCompany', 'newGame', 'restart', 'quit', 'del', 'delete', 'sellCo', 'retire', 'askRetire', 'ad', 'adWatch', 'buyGems', 'shop', 'skin'}
STORY = ['ev', 'scene', 'sc', 'choose', 'pick', 'msg', 'reply', 'skAns', 'rdPick']
PROGRESS = ['dismiss', 'next', 'go', 'evNext', 'ok', 'cont', 'done', 'close', 'back']
GROW = ['hire1', 'hireC', 'adv', 'advGo', 'build', 'upgrade', 'collect', 'collectAll', 'launchGo', 'expand', 'raise', 'pitch', 'pAns', 'termAccept', 'accept']

issues, shots, seen_screens = {}, 0, set()
log = open(os.path.join(OUT, 'log.txt'), 'w')

def note(kind, msg, screen, step):
    key = re.sub(r'\d+', '#', msg)[:160]
    if key in issues: issues[key]['n'] += 1; return False
    issues[key] = {'msg': msg, 'screen': screen, 'step': step, 'n': 1}; return True

async def main():
    global shots
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': WIDTH, 'height': 844 if WIDTH < 700 else 900}, is_mobile=WIDTH < 700, has_touch=WIDTH < 700)
        pg = await ctx.new_page()
        state = {'screen': 'start', 'step': 0}
        pg.on('pageerror', lambda e: note('err', 'PAGEERROR ' + str(e)[:200], state['screen'], state['step']))
        pg.on('console', lambda m: m.type == 'error' and '404' not in m.text and note('err', 'CONSOLE ' + m.text[:200], state['screen'], state['step']))
        await pg.goto(BASE + '/index.html?intro=1' + (f'&state={STATE}' if STATE else ''));  # intro=1: keep the in-game set-up await pg.wait_for_timeout(1500)

        async def check(tag):
            nonlocal_screen = await pg.evaluate(SCREEN); state['screen'] = nonlocal_screen
            for m in await pg.evaluate(CHECK):
                if note('ui', m, nonlocal_screen, state['step']):
                    log.write(f"[{state['step']}] {nonlocal_screen} :: {m}\n"); log.flush()
                    await shot('issue')
            key = re.sub(r'\d+|₹[\d.,]+[A-Za-z]*', '#', nonlocal_screen)
            if key not in seen_screens:
                seen_screens.add(key); await shot('screen')

        async def shot(kind):
            global shots
            if shots >= 70: return
            shots += 1; name = f"{shots:02d}-{kind}-{re.sub(r'[^a-z0-9]+', '-', state['screen'].lower())[:40]}.png"
            await pg.screenshot(path=os.path.join(OUT, name), full_page=False)

        async def tap(a, v=''):
            sel = f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v else '')
            # tap what is on top: inside an open modal if there is one, like a finger would
            els = await pg.query_selector_all('#modal.on ' + sel) or await pg.query_selector_all(sel)
            for e in els:
                if await e.is_visible():
                    try: await e.click(timeout=1500); return True
                    except Exception: pass
            return False

        # the intro: country, idea, then who you are
        for _ in range(12):
            acts = await pg.evaluate(ACTS); names = [x['a'] for x in acts]
            await check('intro')
            if 'inStep' not in names and 'start' not in names and 'go' not in names: break
            for inp in await pg.query_selector_all('input[type=text], input:not([type])'):
                if await inp.is_visible() and not await inp.input_value(): await inp.fill(random.choice(['Asha', 'Kiran', 'Jhatpat', 'BotCo']))
            opts = [x for x in acts if x['a'] in ('sect', 'sector', 'idea', 'pickSector', 'arch', 'who', 'bg', 'origin', 'pickWho')]
            if opts: await tap(opts[0]['a'], random.choice(opts)['v'] if len(opts) > 1 else opts[0]['v'])
            nx = [x for x in acts if x['a'] == 'inStep' and x['v'] == 'next'] or [x for x in acts if x['a'] in ('start', 'go', 'begin')]
            if nx: await tap(nx[0]['a'], nx[0]['v'])
            else: break
            await pg.wait_for_timeout(700)

        tour_seen = 0
        for step in range(STEPS):
            state['step'] = step
            await pg.wait_for_timeout(350)
            await check('play')
            if await pg.query_selector('#tour'):
                btn = '[data-tour=next]' if tour_seen < 10 else '[data-tour=skip]'; tour_seen += 1
                try: await pg.click(btn, timeout=1500)
                except Exception: pass
                continue
            acts = await pg.evaluate(ACTS)
            acts = [x for x in acts if x['a'] not in SKIP]
            modal = [x for x in acts if x['modal']]
            pick = None
            if modal:
                st = [x for x in modal if x['a'] in STORY]
                gr = [x for x in modal if x['a'] in GROW]
                pr = [x for x in modal if x['a'] in PROGRESS]
                if st: pick = random.choice(st)
                elif gr and random.random() < .5: pick = random.choice(gr)
                elif pr: pick = pr[0]
                else: pick = random.choice(modal)
            else:
                # every so often, look round every tab and the More menu
                if step % 12 == 5:
                    for tab in ['inbox', 'depts', 'fin']:
                        if await tap(tab): await pg.wait_for_timeout(500); await check('tab-' + tab); await pg.keyboard.press('Escape'); await tap('close'); await pg.wait_for_timeout(250)
                    more = await pg.query_selector('#tabbar > :last-child')
                    if more:
                        await more.click(); await pg.wait_for_timeout(500); await check('more')
                        items = [x for x in await pg.evaluate(ACTS) if x['modal'] and x['a'] not in SKIP and x['a'] != 'close']
                        for it in random.sample(items, min(4, len(items))):
                            if await tap(it['a'], it['v']): await pg.wait_for_timeout(600); await check('more-' + it['a']); await tap('close'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
                            more = await pg.query_selector('#tabbar > :last-child')
                            if more: await more.click(); await pg.wait_for_timeout(350)
                        await tap('close'); await pg.keyboard.press('Escape')
                    continue
                main = [x for x in acts if not x['tab']]
                gr = [x for x in main if x['a'] in GROW]
                nxt = [x for x in main if x['a'] in ('next', 'nextMonth', 'adv1')]
                if gr and random.random() < .35: pick = random.choice(gr)
                elif nxt: pick = nxt[0]
                elif main: pick = random.choice(main)
            if not pick: continue
            log.write(f"[{step}] tap {pick['a']}|{pick['v']} '{pick['t']}' on {state['screen']}\n")
            await tap(pick['a'], pick['v'])
            over = await pg.evaluate("() => document.body.innerText.includes('Start a new company') && !document.querySelector('#tabbar')")
            if over: await check('over'); break
        await check('end')
        json.dump(list(issues.values()), open(os.path.join(OUT, 'issues.json'), 'w'), indent=1)
        print(f'steps {state["step"]} screens {len(seen_screens)} shots {shots} issues {len(issues)}')
        for k, v in sorted(issues.items(), key=lambda kv: -kv[1]['n']): print(f"{v['n']:>3}x [{v['screen']}] {v['msg'][:220]}")
        await b.close()
asyncio.run(main())
