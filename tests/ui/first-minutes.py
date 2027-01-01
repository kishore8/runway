# The first minutes on four phones: every option of every early decision must be on screen without scrolling.
# These cards draw their own options, so lib/client/decide-fit.ts does not look after them.
#   tests/ui/build.sh /tmp/ui && node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/ui/make-new-state.ts /tmp/ui
#   (cd /tmp/ui && python3 -m http.server 8765 &) ; python3 tests/ui/first-minutes.py http://127.0.0.1:8765 [picture folder]
# Fails (exit 1) and names the option when one is cut off.
import asyncio, sys
from playwright.async_api import async_playwright
BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2] if len(sys.argv) > 2 else ''
# a tall phone, the same phone with the browser's own bars showing, and two common Android sizes
SIZES = ((390, 844), (390, 664), (360, 640), (412, 732))
LOOK = """()=>{const m=document.querySelector('#modal.on'),root=m||document,t=document.querySelector('#tabbar'),lim=t&&getComputedStyle(t).display!=='none'?t.getBoundingClientRect().top:innerHeight;
 return [...root.querySelectorAll('[data-act=area],[data-act=sitePreview],[data-act=workplace],[data-act=firstOrder],[data-act=choose],[data-act=bidPreview],[data-act=next]')].map(e=>[e.dataset.act,(e.innerText||'').split('\\n')[0],e.getBoundingClientRect()]).filter(x=>x[2].width&&x[2].bottom>lim).map(x=>x[0]+' "'+x[1]+'" ends '+Math.round(x[2].bottom-lim)+'px under the edge')}"""
TAP = """()=>{const m=document.querySelector('#modal.on')||document,f=s=>[...m.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width);
 for(const s of ['.skip-celeb','#celeb.on button','[data-act=dismiss]','[data-act=close]','[data-act=area]','[data-act=workplace]','[data-act=doors]','[data-act=firstOrder]','[data-act=choose]','[data-act=next]','[data-act=sitePreview]','[data-act=bidPreview]']){const e=f(s);if(e){e.click();return s}}return ''}"""
async def main():
    bad = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h in SIZES:
            c = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True)
            pg = await c.new_page()
            await pg.goto(f'{BASE}/index.html?state=s_new.json', wait_until='commit')
            await pg.wait_for_timeout(2500)
            for step in range(12):
                bad += [f'{w}x{h} step {step}: {x}' for x in await pg.evaluate(LOOK)]
                if OUT: await pg.screenshot(path=f'{OUT}/first-{w}x{h}-{step:02d}.png')
                if not await pg.evaluate(TAP): break
                await pg.wait_for_timeout(1800)
            await c.close()
        await b.close()
    print('\n'.join(bad) or 'every option of the first minutes is on screen on all four phones')
    sys.exit(1 if bad else 0)
asyncio.run(main())
