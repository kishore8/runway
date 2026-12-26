# City shots: photographs of the real 3D city (real three.js, not the stub), so a change to it can be looked at before
# it is merged. Takes a fixed set of pictures (campus stages, cities, Day / Dusk / Night, desktop and phone), checks the
# basics, and lays them all out on one sheet. Build the page with REAL3D=1 first; tests/ui/city-shots.sh does all of it.
#   python3 tests/ui/city-shots.py http://localhost:8767 /tmp/city
# Fails when: the 3D city did not start (the page fell back to the illustration), the page threw an error, a picture
# is blank, or Day is not brighter than Dusk and Dusk than Night. It cannot tell you the city looks good: open sheet.jpg.
# The page's clock is stepped by hand (CLOCK below), so a slow machine with no graphics card draws the same frames as a
# fast one and the game never lowers its quality because frames were slow. Needs Playwright with Chrome, and Pillow.
import sys, asyncio, os, time
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageStat
base = sys.argv[1].rstrip('/'); out = sys.argv[2] if len(sys.argv) > 2 else '/tmp/city'
os.makedirs(out, exist_ok=True)
DESK, PHONE = (1280, 720), (390, 844)
LIGHT = ['day', 'dusk', 'night']  # the order of lightLabels in game-ui.ts; the choice is kept in localStorage 'runway-light'
# (name, saved game, light, screen, quarter-turns of the camera or 'city' for the view from above, also keep a picture with the game's own screens on top)
SHOTS = [('garage', 's_garage_home.json', 0, DESK, 0, False)]
SHOTS += [(f'{st}-{LIGHT[l]}', f's_{st}.json', l, DESK, 0, st == 'hq' and l == 1) for st in ('hq', 'late') for l in (0, 1, 2)]
# the tower: every kind of floor must be recognisable, by day and by night, and on a phone
SHOTS += [('tower-day', 's_tower.json', 0, DESK, 0, False), ('tower-night', 's_tower.json', 2, DESK, 0, False), ('tower-day-phone', 's_tower.json', 0, PHONE, 0, False)]
# the fight for the city: roofs, awnings and flags say who holds each district
# (on a phone, where a picture takes half a minute instead of two and a half: the job has thirty in all)
SHOTS += [('districts-day-phone', 's_districts.json', 0, PHONE, 0, False), ('districts-dusk-phone', 's_districts.json', 1, PHONE, 0, False)]
SHOTS += [('late-dusk-turned', 's_late.json', 1, DESK, 2, False)]
SHOTS += [(f'{c}-dusk', f's_city_{c}.json', 1, DESK, 0, False) for c in ('mumbai', 'hyderabad')]
SHOTS += [('hq-dusk-phone', 's_hq.json', 1, PHONE, 0, True), ('late-night-phone', 's_late.json', 2, PHONE, 0, False)]
# the whole city from above, where it has a real map: names, roofs, flags and the rival's push ('city' presses the City button)
SHOTS += [('map-day', 's_city_hyderabad.json', 0, DESK, 'city', True), ('map-night-phone', 's_districts.json', 2, PHONE, 'city', False)]
if os.environ.get('ONLY'): SHOTS = [s for s in SHOTS if s[0] in os.environ['ONLY'].split(',')]
# Every frame the page asks for gets a made-up time: 0.1s steps while `fast` lasts (the camera and the light settle in a
# dozen frames instead of a hundred), then 1/60s steps like a smooth screen.
CLOCK = """(()=>{const raf=window.requestAnimationFrame.bind(window);let n=0,last=-1,t=1000;const c=window.__clock={fast:22,frames:0};
 window.requestAnimationFrame=(cb)=>raf((rt)=>{if(rt!==last){last=rt;n++;if(c.fast>0){c.fast--;t+=100}else t+=1000/60;c.frames=n}cb(t)})})()"""
SETTLE, SMOOTH = 22, 6  # 2.2s of fast frames: longer than the camera's glide into a city (lib/client/arrive.ts)
ONLY_CITY = 'body *{visibility:hidden!important}#world canvas{visibility:visible!important}'
async def frames(pg, n):
    now = await pg.evaluate('window.__clock.frames')
    await pg.wait_for_function(f'window.__clock.frames>={now + n}', timeout=600000)
async def take(b, name, st, light, size, turns, with_ui, fails):
    w, h = size; t0 = time.time()
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, is_mobile=w < 700, has_touch=w < 700)
    await ctx.add_init_script(CLOCK + f";try{{localStorage.setItem('runway-light','{light}')}}catch(e){{}}")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' and '404' not in m.text and 'ERR_' not in m.text else None)
    await pg.goto(f'{base}/index.html?state={st}')
    await pg.wait_for_function('window.__clock&&window.__clock.frames>=1', timeout=120000)
    on = await pg.evaluate("()=>{const w=document.querySelector('#world');return !!w&&!w.classList.contains('no3d')&&!!w.querySelector('canvas')}")
    path = f'{out}/{name}.png'
    if not on:
        fails.append(f'{name}: the 3D city did not start (illustrated view instead)')
        await pg.screenshot(path=path); await ctx.close(); return None
    await frames(pg, SETTLE + SMOOTH)
    if turns == 'city':
        await pg.evaluate(f"()=>{{document.querySelector('.wctl [data-act=cityView]:not([hidden])').click();window.__clock.fast={SETTLE * 2}}}")
        await frames(pg, SETTLE * 2 + SMOOTH)
    elif turns:
        await pg.evaluate(f"()=>{{const b=document.querySelector('.wctl [data-act=rot][data-v=\"1\"]');for(let k=0;k<{turns};k++)b.click();window.__clock.fast={SETTLE}}}")
        await frames(pg, SETTLE + SMOOTH)
    if with_ui: await pg.screenshot(path=f'{out}/{name}-ui.png')
    await pg.add_style_tag(content=ONLY_CITY); await frames(pg, 2)
    await pg.screenshot(path=path)
    if errs: fails.append(f'{name}: browser error: ' + '; '.join(list(dict.fromkeys(errs))[:3]))
    await ctx.close()
    im = Image.open(path).convert('RGB'); small = im.resize((160, 90))
    colours = len(small.getcolors(160 * 90)); bright = sum(ImageStat.Stat(small).mean) / 3
    if colours < 400: fails.append(f'{name}: the picture is nearly blank ({colours} colours)')
    print(f'  {name:<20} {w}x{h}  brightness {bright:5.1f}  {colours:5d} colours  {time.time() - t0:5.1f}s', flush=True)
    return bright
def sheet(names):
    tiles = []
    for n in names:
        p = f'{out}/{n}.png'
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGB'); im.thumbnail((640, 360))
        t = Image.new('RGB', (640, 384), '#11151c'); t.paste(im, ((640 - im.width) // 2, 24))
        ImageDraw.Draw(t).text((8, 6), n, fill='#ffffff'); tiles.append(t)
    if not tiles: return
    cols = 2; rows = (len(tiles) + cols - 1) // cols
    s = Image.new('RGB', (640 * cols, 384 * rows), '#11151c')
    for i, t in enumerate(tiles): s.paste(t, (640 * (i % cols), 384 * (i // cols)))
    s.save(f'{out}/sheet.jpg', quality=85)
async def main():
    fails = []; bright = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        for name, st, light, size, turns, with_ui in SHOTS:
            try: bright[name] = await take(b, name, st, light, size, turns, with_ui, fails)
            except Exception as e: fails.append(f'{name}: {str(e)[:200]}')
        await b.close()
    for st in ('hq', 'late'):
        d, k, n = (bright.get(f'{st}-{x}') for x in LIGHT)
        if None not in (d, k, n) and not (d > k > n): fails.append(f'{st}: Day, Dusk and Night are not in order of brightness ({d:.0f}, {k:.0f}, {n:.0f})')
    sheet([s[0] for s in SHOTS])
    print(f'{len(SHOTS)} pictures in {out} (all of them on one page: {out}/sheet.jpg)')
    if fails:
        print('FAILED:'); [print('  ' + f) for f in fails]; sys.exit(1)
    print('ok: the 3D city started and drew every picture. Now open sheet.jpg and look at it.')
asyncio.run(main())
