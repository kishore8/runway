# Rendered-screen audit: open every screen reachable from each saved game, on a phone and a desktop, and check what is
# actually drawn: (1) numbers on screen equal the engine's numbers, (2) nothing runs off the screen or is cut off,
# (3) no broken text, (4) no browser errors. Usage:
#   python3 tests/ui/render.py http://localhost:8765 s_garage.json,s_hq.json,s_late.json
import sys, asyncio, json, re, os
from playwright.async_api import async_playwright
base = sys.argv[1]; states = sys.argv[2].split(',')
SKIP = re.compile(r'restart|reset|delete|leave|sell|accept|retire|quit|signout|logout|offerDo|buy|equip|^ad$|share|copy|close|wrshare|rdCopy|newGame|start$|launchGo|exitAccept|guest|google|pay|claim|skStart|skAns|rdGo|rdPick|send|install|^ev$|choose|^next$|hire$|build$|upgrade|chainSign|chainBackup|aiCut|aiTools|levers|prepGo|collect|raise|pitch|deptFix|sideTog|world|goCity|travel', re.I)
BAD = re.compile(r'\bundefined\b|\bNaN\b|\[object |\bnull\b|Infinity|₹-|\$-|£-|\b0 months? of|-0\b(?!\.)')
ACTS = """(sc)=>{const r=document.querySelector(sc);if(!r)return[];const seen=new Set(),out=[];for(const el of r.querySelectorAll('[data-act]')){if(el.disabled||el.offsetParent===null)continue;const k=el.dataset.act+'|'+(el.dataset.v||'');if(seen.has(k))continue;seen.add(k);out.push(k)}return out}"""
# what the engine says, formatted the way the screen formats it
TRUTH = """()=>{const h=window.__h,E=h.E,s=h.s;if(!s)return null;E.bindView(s);const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};const hq=s.phase==='hq';
 const ri=T(()=>E.runwayInfo(),null);
 return{phase:s.phase,cash:E.money(Math.round(s.cash)),cashN:s.cash,arr:T(()=>E.money(E.arr()),''),arrN:T(()=>E.arr(),0),users:E.fmt(Math.round(s.users)),usersN:s.users,mrr:T(()=>E.money(E.mrr()),''),
  people:hq?T(()=>E.payrollInfo().people,0):null,payroll:hq?T(()=>E.money(E.payroll()),''):null,cap:hq?T(()=>E.cap(),0):0,own:s.own,runway:ri?(ri.k==='profit'?'profit':Math.round(ri.m*10)/10):null}}"""
# what is drawn: top bar chips, and layout problems inside the visible screen or sheet
SEEN = """()=>{const W=innerWidth,H=innerHeight,out={chips:{},over:[],clip:[],doc:document.documentElement.scrollWidth-W};
 for(const c of document.querySelectorAll('.chip.res[data-key]')){if(c.offsetParent===null)continue;const v=c.querySelector('.v');if(v)out.chips[c.dataset.key]=v.innerText.replace(/\\s+/g,'')}
 const vis=(el)=>{const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return null;const st=getComputedStyle(el);if(st.visibility==='hidden'||st.display==='none'||+st.opacity===0)return null;return r};
 const scrollsX=(el)=>{for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1)return true;if(/(hidden|clip)/.test(s.overflowX)&&p!==document.body&&p!==document.documentElement)return 'clip'}return false};
 const lab=(el)=>(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\\s+/).slice(0,2).join('.'):el.tagName.toLowerCase())+' "'+(el.innerText||'').trim().slice(0,40).replace(/\\n/g,' ')+'"';
 const root=document.querySelector('#sheet.open, .sheet.open, .modal.open')||document.body;
 for(const el of root.querySelectorAll('button,.btn,.chip,b,h2,h3,p,span,td,th,li,small,label')){const r=vis(el);if(!r||r.bottom<0||r.top>H)continue;
  if((r.right>W+3||r.left<-3)&&!scrollsX(el)){if(out.over.length<6)out.over.push(lab(el)+' ['+Math.round(r.left)+'..'+Math.round(r.right)+' of '+W+']')}
  if(el.children.length===0&&el.scrollWidth>el.clientWidth+2&&el.clientWidth>0){const st=getComputedStyle(el);if(/(hidden|clip)/.test(st.overflowX)&&st.textOverflow!=='ellipsis'&&st.whiteSpace==='nowrap'){if(out.clip.length<6)out.clip.push(lab(el))}}}
 return out}"""
def norm(t): return re.sub(r'\s+', '', t or '').replace('−', '-')
async def click(pg, k):
    a, v = k.split('|', 1)
    sel = f'[data-act="{a}"]' + (f'[data-v="{v}"]' if v else ':not([data-v])')
    try: await pg.click(sel, timeout=2000); return True
    except Exception:
        try: await pg.click(f'[data-act="{a}"]', timeout=1000); return True
        except Exception: return False
async def look(pg, st, w, path, report, errs):
    if errs: report.append((st, w, path, 'browser error', list(dict.fromkeys(errs))[:3])); errs.clear()
    t = await pg.evaluate("()=>document.body.innerText")
    bt = sorted(set(m.group(0) for m in BAD.finditer(t)))
    if bt: report.append((st, w, path, 'broken text', bt))
    s = await pg.evaluate(SEEN)
    if s['doc'] > 3: report.append((st, w, path, 'page is wider than the screen', [f"by {s['doc']}px"]))
    if s['over']: report.append((st, w, path, 'runs off the screen', s['over']))
    if s['clip']: report.append((st, w, path, 'text cut off', s['clip']))
    return s, t
async def run(p, st, w, h, report, stats):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' and '404' not in m.text and 'ERR_' not in m.text else None)
    url = f'{base}/index.html?state={st}'
    await pg.goto(url); await pg.wait_for_timeout(2200)
    if os.environ.get('SELFTEST'):  # break three things on purpose: the checks below must report all of them
        await pg.evaluate("()=>{const c=document.querySelector('.chip.res[data-key] .v');if(c)c.textContent='₹1';const b=document.createElement('button');b.className='btn';b.textContent='A button that is far too wide for this screen and should be reported';b.style.cssText='position:fixed;top:120px;left:60%;width:900px;z-index:9';document.body.appendChild(b);const p=document.createElement('p');p.textContent='growth is NaN% and undefined';p.style.cssText='position:fixed;top:200px;left:10px;z-index:9';document.body.appendChild(p)}")
    s, t = await look(pg, st, w, 'load', report, errs); stats['screens'] += 1
    tr = await pg.evaluate(TRUTH)
    if tr:
        # the top bar: every number shown must be the engine's number
        want = {'Cash': tr['cash'], 'ARR': tr['arr']}
        for k, v in want.items():
            if k in s['chips']:
                stats['numbers'] += 1
                if norm(s['chips'][k]) != norm(v): report.append((st, w, 'top bar', 'number differs from the game', [f"{k}: screen {s['chips'][k]} / game {v}"]))
        if not s['chips'] and tr['phase'] == 'hq': report.append((st, w, 'top bar', 'no numbers found in the top bar', []))
        # Finances: cash, ARR, customers, payroll total and headcount
        if tr['phase'] in ('hq', 'garage'):
            await pg.evaluate("()=>{const b=document.createElement('button');b.setAttribute('data-act','fin');document.querySelector('#app').appendChild(b);b.click();b.remove()}")
            await pg.wait_for_timeout(900)
            _, ft = await look(pg, st, w, 'fin', report, errs); stats['screens'] += 1
            tr2 = await pg.evaluate(TRUTH); flat = norm(ft)
            for k, v in [('cash in bank', tr2['cash']), ('ARR', tr2['arr'])] + ([('customers', tr2['users'])] if tr2['phase'] == 'hq' else []):
                if not v: continue
                stats['numbers'] += 1
                if norm(v) not in flat: report.append((st, w, 'fin', 'number differs from the game', [f"{k}: game says {v}, not on the Finances overview"]))
            if tr2['phase'] == 'hq':
                if await click(pg, 'finTab|pl'):
                    await pg.wait_for_timeout(600); _, pt = await look(pg, st, w, 'fin > pl', report, errs); stats['screens'] += 1; flat = norm(pt)
                    stats['numbers'] += 2
                    if norm(tr2['payroll']) not in flat: report.append((st, w, 'fin > pl', 'number differs from the game', [f"payroll: game says {tr2['payroll']}"]))
                    if tr2['people'] and norm(f"Totalfor{tr2['people']:,}") not in flat: report.append((st, w, 'fin > pl', 'number differs from the game', [f"headcount: game says {tr2['people']}"]))
                for tab in ['money', 'plan', 'cap']:
                    if await click(pg, f'finTab|{tab}'): await pg.wait_for_timeout(500); await look(pg, st, w, f'fin > {tab}', report, errs); stats['screens'] += 1
    # every other screen and the tabs inside it: layout, text and errors
    if os.environ.get('SELFTEST') or os.environ.get('ONLY_NUMBERS'): await b.close(); return
    await pg.goto(url); await pg.wait_for_timeout(1500); errs.clear()
    top = [k for k in await pg.evaluate(ACTS, 'body') if not SKIP.search(k.split('|')[0])]
    for k in top[:40]:
        await pg.goto(url); await pg.wait_for_timeout(1100); errs.clear()
        if not await click(pg, k): continue
        await pg.wait_for_timeout(550); await look(pg, st, w, k, report, errs); stats['screens'] += 1
        inner = [x for x in await pg.evaluate(ACTS, '#sheet') if not SKIP.search(x.split('|')[0]) and x != k][:10]
        for k2 in inner:
            if await click(pg, k2): await pg.wait_for_timeout(380); await look(pg, st, w, k + ' > ' + k2, report, errs); stats['screens'] += 1
    await b.close()
async def main():
    report = []; stats = {'screens': 0, 'numbers': 0}
    async with async_playwright() as p:
        for st in states:
            for (w, h) in [(390, 844), (1280, 800)]:
                try: await run(p, st, w, h, report, stats)
                except Exception as e: report.append((st, w, 'run', 'the check itself failed', [str(e)[:200]]))
    print(f"rendered-screen audit: {stats['screens']} screens drawn, {stats['numbers']} numbers compared with the game")
    kinds = {}
    for st, w, path, kind, eg in report: kinds.setdefault(kind, {}).setdefault((path.split(' > ')[0] if kind != 'number differs from the game' else path, tuple(eg[:2])), []).append(f'{st}@{w}')
    if not report: print('nothing found')
    for kind, items in kinds.items():
        print(f'\n[{sum(len(v) for v in items.values())}] {kind}')
        for (path, eg), where in list(items.items())[:14]: print(f"   {path} ({', '.join(sorted(set(where))[:4])}): {'; '.join(eg)}")
asyncio.run(main())
