# UI sweep: open every screen and tab reachable from each saved game, on phone and desktop, and report
# browser errors and visible broken text ("undefined", "NaN", "null", "[object"). Usage:
#   python3 tests/ui/sweep.py http://localhost:8765 s_hq.json,s_over.json
import sys, asyncio, json, re
from playwright.async_api import async_playwright
base = sys.argv[1]; states = sys.argv[2].split(',')
SKIP = re.compile(r'restart|reset|delete|leave|sell|accept|retire|quit|signout|logout|offerDo|buy|equip|^ad$|share|copy|close|wrshare|rdCopy|newGame|start$|launchGo|exitAccept|guest|google|pay|claim|skStart|skAns|rdGo|rdPick|send|install', re.I)
BAD = re.compile(r'\bundefined\b|\bNaN\b|\[object |\bnull\b')
async def acts(pg, scope='body'):
    return await pg.evaluate("""(sc)=>{const r=document.querySelector(sc);if(!r)return[];const seen=new Set(),out=[];for(const el of r.querySelectorAll('[data-act]')){if(el.disabled||el.offsetParent===null)continue;const k=el.dataset.act+'|'+(el.dataset.v||'');if(seen.has(k))continue;seen.add(k);out.push(k)}return out}""", scope)
async def click(pg, k):
    a, v = k.split('|', 1)
    sel = f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v else ':not([data-v])')
    try: await pg.click(sel, timeout=2000); return True
    except Exception: 
        try: await pg.click(f'[data-act="{a}"]', timeout=1000); return True
        except Exception: return False
async def badtext(pg):
    t = await pg.evaluate("()=>document.body.innerText")
    return sorted(set(m.group(0) for m in BAD.finditer(t)))
async def run(p, st, w, h, report):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' and '404' not in m.text else None)
    url = f'{base}/index.html?state={st}'
    await pg.goto(url); await pg.wait_for_timeout(1800)
    top = [k for k in await acts(pg) if not SKIP.search(k.split('|')[0])]
    def note(path):
        nonlocal errs
        if errs: report.append((st, w, path, list(dict.fromkeys(errs))[:4])); errs = []
    note('load')
    bt = await badtext(pg)
    if bt: report.append((st, w, 'load', ['TEXT ' + ', '.join(bt)]))
    for k in top[:45]:
        await pg.goto(url); await pg.wait_for_timeout(1200); errs = []
        if not await click(pg, k): continue
        await pg.wait_for_timeout(500); note(k)
        bt = await badtext(pg)
        if bt: report.append((st, w, k, ['TEXT ' + ', '.join(bt)]))
        inner = [x for x in await acts(pg, '#sheet') if not SKIP.search(x.split('|')[0]) and x != k][:12]
        for k2 in inner:
            if await click(pg, k2):
                await pg.wait_for_timeout(350); note(k + ' > ' + k2)
                bt = await badtext(pg)
                if bt: report.append((st, w, k + ' > ' + k2, ['TEXT ' + ', '.join(bt)]))
    await b.close()
async def main():
    report = []
    async with async_playwright() as p:
        for st in states:
            for (w, h) in [(390, 844), (1280, 800)]:
                await run(p, st, w, h, report)
    seen = set()
    for r in report:
        key = (r[2], tuple(r[3]))
        if key in seen: continue
        seen.add(key); print(f'{r[0]} @{r[1]} :: {r[2]} :: {r[3]}')
    print('DONE', len(report))
asyncio.run(main())
