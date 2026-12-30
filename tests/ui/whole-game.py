# Plays one company from the first screen to its ending in a real browser, and reports what a player would hit.
#   tests/ui/build.sh /tmp/ui && (cd /tmp/ui && python3 -m http.server 8765 &)
#   python3 tests/ui/whole-game.py http://127.0.0.1:8765 OUTDIR [width] [seed] [month cap] [style: careful|random] [saved.json]
# With a saved company (tests/ui/make-e2e-states.ts) it carries that company on to its ending; without, it founds one.
#
# The page is the real game UI and the real engine; the server is the harness's fake one (tests/ui/entry.ts) and, unless
# the page was built with REAL3D=1, the 3D city is a stub. The browser's clock is stepped by hand, so five years of
# play take minutes: every timer and every Date.now() in the page moves together, as they would for a player.
#
# After every tap it checks: page errors, console errors, broken text (undefined, NaN, [object, null), a page that
# scrolls sideways, and text that runs off the screen. It counts what the game puts in front of the player (each card
# the engine raises, by kind, per month of play) apart from the screens the player opens. It saves a picture of each
# new screen and of the ending.
# Prints a summary, writes OUTDIR/report.json, and exits 1 if anything broke or the game stopped before an ending or
# the month cap (a company still running at the cap is a long game, not a fault).
import asyncio, json, os, random, re, sys
from playwright.async_api import async_playwright

BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
WIDTH = int(sys.argv[3]) if len(sys.argv) > 3 else 390
SEED = int(sys.argv[4]) if len(sys.argv) > 4 else 1
CAP = int(sys.argv[5]) if len(sys.argv) > 5 else 96
STYLE = sys.argv[6] if len(sys.argv) > 6 else 'careful'
STATE = sys.argv[7] if len(sys.argv) > 7 else ''
PHONE = WIDTH < 700
random.seed(SEED)
os.makedirs(OUT, exist_ok=True)

CHECK = r"""() => {
 const iss = [], W = innerWidth;
 const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (e.closest('details:not([open])') && !e.closest('summary')) return false; return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
 const desc = e => (e.tagName + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ' "' + (e.innerText || '').trim().slice(0, 40).replace(/\s+/g, ' ') + '"');
 const bad = document.body.innerText.match(/.{0,40}\b(undefined|NaN|\[object Object\]|Infinity|null)\b.{0,30}/g);
 if (bad) iss.push('TEXT ' + bad.slice(0, 2).join(' | ').replace(/\s+/g, ' '));
 if (document.documentElement.scrollWidth > W + 2) iss.push('PAGE scrolls sideways: ' + document.documentElement.scrollWidth + 'px of ' + W);
 const scroller = e => { let p = e.parentElement; while (p && p !== document.body) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true; p = p.parentElement; } return false; };
 let n = 0;
 for (const e of document.querySelectorAll('#app *, #sheet *, .sheet *, .modal *, #modal *')) {
   if (n > 3) break; if (e.children.length || !vis(e)) continue; const r = e.getBoundingClientRect();
   if (r.right > W + 2 && r.left < W && !scroller(e)) { iss.push('OVERFLOW ' + desc(e) + ' right=' + Math.round(r.right) + ' of ' + W); n++; }
 }
 return [...new Set(iss)];
}"""
# what is on top: a pop-up's heading, or the main screen
SCREEN = r"""() => { const m = document.querySelector('#modal.on h2, #modal.on h3, #sheet h2, .sheet h2, .modal h2');
  return (m && m.offsetParent ? 'popup:' + m.innerText : 'main:' + (document.body.className || '')).replace(/\s+/g, ' ').slice(0, 70); }"""
ACTS = r"""() => { const top = document.querySelector('#modal.on') || null;
  return [...(top || document).querySelectorAll('[data-act]')].filter(e => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && getComputedStyle(e).visibility !== 'hidden'; })
  .map(e => ({ a: e.dataset.act, v: e.dataset.v || '', t: (e.innerText || '').trim().slice(0, 40), modal: !!(top || e.closest('#sheet, .sheet')), tab: !!e.closest('#tabbar') })) }"""
GAME = r"""() => { const s = window.__h && window.__h.s; if (!s) return null;
  return { phase: s.phase, mi: s.mi || 0, end: s.end || s.ending || (s.over && s.over.k) || '', users: Math.round(s.users || 0), cash: Math.round(s.cash || 0), pending: s.pending ? s.pending.k : '', fort: s.fn && s.fn.cur ? 1 : 0, merge: s.merge ? s.merge.done : -1 }; }"""

# never tapped: leaves the game, spends real money, or throws the company away
SKIP = {'mute', 'career', 'demo', 'logout', 'signin', 'login', 'share', 'copy', 'rdCopy', 'reset', 'newCompany', 'newGame', 'restart', 'quit', 'del', 'delete', 'sellCo', 'retire', 'askRetire', 'ad', 'adWatch', 'buyGems', 'shop', 'skin', 'saveGoogle', 'signout', 'askReset', 'slotGo', 'teamJoin', 'buyPack', 'buySkin', 'buyWc', 'wrshare', 'caseShare', 'teamShare', 'shareImgGo', 'lg_share', 'install'}
STORY = ['ev', 'scene', 'sc', 'choose', 'pick', 'msg', 'reply', 'skAns', 'rdPick']
# the founder's fortnight: open it, pick work, give it a day, begin, answer what it finds
FORTNIGHT = ['fortnightOpen', 'fnPick', 'fnAdd', 'fnGo', 'fnBegin', 'fnAnswer']
PROGRESS = ['dismiss', 'next', 'go', 'evNext', 'ok', 'cont', 'done', 'close', 'back']
GROW = ['hire1', 'hireC', 'adv', 'advGo', 'build', 'upgrade', 'collect', 'collectAll', 'launchGo', 'expand', 'raise', 'pitch', 'pAns', 'termAccept', 'accept', 'buyRival']

issues, popups, raised, screens, seen = {}, {}, {}, [], set()


def note(msg, screen, step, mi):
    key = re.sub(r'\d+', '#', msg)[:160]
    if key in issues: issues[key]['n'] += 1; return False
    issues[key] = {'msg': msg, 'screen': screen, 'step': step, 'month': mi, 'n': 1}; return True


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': WIDTH, 'height': 844 if PHONE else 800}, is_mobile=PHONE, has_touch=PHONE)
        pg = await ctx.new_page()
        st = {'screen': 'start', 'step': 0, 'mi': 0, 'shots': 0}
        await pg.clock.install()
        pg.on('pageerror', lambda e: note('PAGEERROR ' + str(e)[:200], st['screen'], st['step'], st['mi']))
        pg.on('console', lambda m: m.type == 'error' and '404' not in m.text and 'Failed to load resource' not in m.text and note('CONSOLE ' + m.text[:200], st['screen'], st['step'], st['mi']))
        await pg.goto(BASE + '/index.html?intro=1' + (f'&state={STATE}' if STATE else ''))
        await pg.clock.run_for(1500)

        async def shot(name):
            if st['shots'] >= 40: return
            st['shots'] += 1
            await pg.screenshot(path=os.path.join(OUT, f"{st['shots']:02d}-{re.sub(r'[^a-z0-9]+', '-', name.lower())[:44]}.png"))

        last_popup = ['']

        async def check():
            sc = await pg.evaluate(SCREEN); st['screen'] = sc
            for m in await pg.evaluate(CHECK):
                if note(m, sc, st['step'], st['mi']): await shot('issue-' + sc)
            if sc.startswith('popup:'):
                if sc != last_popup[0]: popups[sc[6:]] = popups.get(sc[6:], 0) + 1
                last_popup[0] = sc
            else: last_popup[0] = ''
            key = re.sub(r'\d+|[₹$£][\d.,]+[A-Za-z]*', '#', sc)
            if key not in seen: seen.add(key); screens.append(sc); await shot(sc)

        async def tap(a, v=''):
            sel = f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v else '')
            els = await pg.query_selector_all('#modal.on ' + sel) or await pg.query_selector_all(sel)
            for e in els:
                if await e.is_visible():
                    try:
                        await (e.tap(timeout=1500) if PHONE else e.click(timeout=1500)); return True
                    except Exception: pass
            return False

        # the first screens: who you are, what you build, where
        intro = []
        for _ in range(14):
            acts = await pg.evaluate(ACTS); names = [x['a'] for x in acts]
            await check()
            g = await pg.evaluate(GAME)
            if g and g['phase'] not in ('intro', ''): break
            for inp in await pg.query_selector_all('input[type=text], input:not([type])'):
                if await inp.is_visible() and not await inp.input_value(): await inp.fill(random.choice(['Asha', 'Kiran', 'Meera']))
            for box in await pg.query_selector_all('input[type=checkbox]'):
                if await box.is_visible() and not await box.is_checked():
                    try: await box.check(timeout=1000)
                    except Exception: pass
            # each set-up step wants a choice before its button works: a backstory, then a business, then a city
            for kind in ('origin', 'sect', 'sector', 'idea', 'pickSector', 'arch', 'who', 'bg', 'pickWho', 'city', 'pickCity', 'cofG'):
                opts = [x for x in acts if x['a'] == kind and x['v']]
                if opts: o = random.choice(opts); await tap(o['a'], o['v']); intro.append(f"{o['a']}={o['v']}"); await pg.clock.run_for(300)
            nx = [x for x in acts if x['a'] == 'inStep' and x['v'] == 'next'] or [x for x in acts if x['a'] in ('start', 'go', 'begin', 'guest', 'playGuest')]
            if not nx: nx = [x for x in acts if re.search(r'guest|start|begin|continue', x['t'], re.I) and x['a'] not in SKIP]
            if nx: await tap(nx[0]['a'], nx[0]['v'])
            await pg.clock.run_for(900)

        tour, g, stuck, last_sig, was_pending = 0, None, 0, '', ''
        trail = []
        for step in range(6000):
            st['step'] = step
            # a careful player reads before tapping; the clock moves a few seconds of play per tap
            await pg.clock.run_for(2500 if STYLE == 'careful' else 4000)
            g = await pg.evaluate(GAME)
            if not g: continue
            st['mi'] = g['mi']
            # a card the engine raised since the last tap: this is the game interrupting, not the player opening a screen
            if g['pending'] and g['pending'] != was_pending: raised[g['pending']] = raised.get(g['pending'], 0) + 1
            was_pending = g['pending']
            await check()
            if g['phase'] == 'over' or g['mi'] >= CAP: break
            sig = json.dumps([g['phase'], g['mi'], g['pending'], st['screen']])
            stuck = stuck + 1 if sig == last_sig else 0; last_sig = sig
            if await pg.query_selector('#tour'):
                tour += 1
                try: await pg.click('[data-tour=next]' if tour < 10 else '[data-tour=skip]', timeout=1500)
                except Exception: pass
                continue
            acts = [x for x in await pg.evaluate(ACTS) if x['a'] not in SKIP]
            modal = [x for x in acts if x['modal']]
            pick = None
            if modal:
                story = [x for x in modal if x['a'] in STORY]
                grow = [x for x in modal if x['a'] in GROW]
                prog = [x for x in modal if x['a'] in PROGRESS]
                fn = [x for x in modal if x['a'] in FORTNIGHT]
                if fn and random.random() < .8: pick = random.choice(fn)
                elif story: pick = story[0] if STYLE == 'careful' and stuck < 3 else random.choice(story)
                elif grow and random.random() < .5: pick = random.choice(grow)
                elif prog: pick = prog[0]
                else: pick = random.choice(modal)
            else:
                main = [x for x in acts if not x['tab']]
                grow = [x for x in main if x['a'] in GROW]
                story = [x for x in main if x['a'] in STORY]
                fn = [x for x in main if x['a'] in FORTNIGHT]
                if fn and random.random() < .5: pick = random.choice(fn)
                elif story and random.random() < .7: pick = random.choice(story)
                elif grow and random.random() < (.25 if STYLE == 'careful' else .5): pick = random.choice(grow)
                elif main and (stuck > 2 or random.random() < .3): pick = random.choice(main)
            if pick:
                trail.append(f"[{step} m{g['mi']}] {pick['a']}|{pick['v']} '{pick['t']}' on {st['screen']}")
                await tap(pick['a'], pick['v'])
            if stuck > 400: note('STUCK 400 taps with nothing changing', st['screen'], step, g['mi']); break

        await pg.clock.run_for(1500)
        await check(); await shot('ending')
        g = await pg.evaluate(GAME) or {}
        text = (await pg.evaluate('() => document.body.innerText'))[:600].replace('\n', ' | ')
        months = max(1, g.get('mi', 0))
        total = sum(popups.values())
        rep = {'width': WIDTH, 'seed': SEED, 'style': STYLE, 'from': STATE or 'a new company', 'setup': intro, 'ended': g.get('phase') == 'over', 'phase': g.get('phase'), 'month': g.get('mi'), 'ending': g.get('end'), 'steps': st['step'],
               'screens': len(screens), 'raised': sum(raised.values()), 'raised_per_month': round(sum(raised.values()) / months, 1), 'raised_by_kind': raised, 'sheets_opened': total, 'top_sheets': sorted(popups.items(), key=lambda kv: -kv[1])[:15],
               'issues': sorted(issues.values(), key=lambda v: -v['n']), 'last_screen_text': text}
        json.dump(rep, open(os.path.join(OUT, 'report.json'), 'w'), indent=1)
        open(os.path.join(OUT, 'trail.txt'), 'w').write('\n'.join(trail))
        print(f"width {WIDTH} seed {SEED} {STYLE} from {STATE or 'new'}: {'ended' if rep['ended'] else 'still running at the month cap' if (rep['month'] or 0) >= CAP else 'STOPPED EARLY'} at month {rep['month']} ({rep['ending'] or rep['phase']}) | taps {st['step']} | screens {len(screens)} | cards the game raised {rep['raised']} ({rep['raised_per_month']}/month) {raised} | issues {len(issues)}")
        for v in rep['issues'][:12]: print(f"  {v['n']:>4}x month {v['month']} [{v['screen'][:40]}] {v['msg'][:200]}")
        await b.close()
        sys.exit(0 if (rep['ended'] or (rep['month'] or 0) >= CAP) and not issues else 1)
asyncio.run(main())
