import sys, asyncio, json
from playwright.async_api import async_playwright
url = sys.argv[1]; out = sys.argv[2]; w = int(sys.argv[3]) if len(sys.argv) > 3 else 375; h = int(sys.argv[4]) if len(sys.argv) > 4 else 812
steps = json.loads(sys.argv[5]) if len(sys.argv) > 5 else []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=w < 700, has_touch=w < 700)
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        await pg.goto(url); await pg.wait_for_timeout(2500)
        for i, s in enumerate(steps):
            if s.get('click'):
                try: await pg.click(s['click'], timeout=3000)
                except Exception as e: errs.append('CLICK FAIL ' + s['click'] + ': ' + str(e)[:120])
            if s.get('eval'): print('EVAL', json.dumps(await pg.evaluate(s['eval']))[:1500])
            await pg.wait_for_timeout(s.get('wait', 700))
            if s.get('shot'): await pg.screenshot(path=out.replace('.png', f'_{s["shot"]}.png'))
        await pg.screenshot(path=out)
        print('ERRORS', errs[:15])
        await b.close()
asyncio.run(main())
