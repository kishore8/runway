# End-to-end screen test, step 2: for every saved company (tests/ui/make-e2e-states.ts), open every screen, tab, menu and
# action the page offers, in a real browser, and check what is drawn:
#   numbers on screen equal the game's numbers; nothing runs off the screen or is cut off by its container;
#   no broken text; no browser errors; and, after an action that changes the game, the screen still agrees with it.
# Prints what it found by kind, and which of the game's actions were never reached in any saved company.
#   python3 tests/ui/e2e.py http://localhost:8765 WIDTH e_g_card.json,e_hq_early.json,... [path/to/game-ui.ts]
import sys, asyncio, json, re, os, time
from playwright.async_api import async_playwright
base = sys.argv[1]; W = int(sys.argv[2]); states = sys.argv[3].split(','); src = sys.argv[4] if len(sys.argv) > 4 else ''
H = 844 if W < 700 else 800
# never clicked: leaves the page, opens the system share sheet, or needs an account
NEVER = re.compile(r'^(share|wrshare|caseShare|teamShare|shareImgGo|rdCopy|lg_share|saveGoogle|gsLater|signout|ad|watchAdAsk|buyPack|claim|buySkin|buyWc|reset|askReset|newCompany|demo|slotGo|teamJoin|teamLeave|lg_joincode|lg_create|lg_join|lg_leave|lg_leave_yes|offerSend|pledge|demoEnter|feedReact|mute|speed|zoom|rot|view|coach|tourGo|frontPage)$')
BAD = re.compile(r'\bundefined\b|\bNaN\b|\[object |\bnull\b|Infinity|₹-|\$-|£-|\b0 months? of|\{\{')
ACTS = """(sc)=>{const r=document.querySelector(sc);if(!r)return[];const seen=new Set(),out=[],per={};for(const el of r.querySelectorAll('[data-act]')){if(el.disabled||el.offsetParent===null)continue;if(el.closest('details:not([open])')&&!el.closest('summary'))continue;const a=el.dataset.act;per[a]=(per[a]||0)+1;if(per[a]>2)continue;const k=a+'|'+(el.dataset.v||'');if(seen.has(k))continue;seen.add(k);out.push(k)}return out}"""
ALLACTS = """()=>[...new Set([...document.querySelectorAll('[data-act]')].map(e=>e.dataset.act))]"""
SIG = """()=>{const s=window.__h&&window.__h.s;if(!s)return '';return JSON.stringify([Math.round(s.cash/1000),Math.round(s.users),s.mi,s.month,s.phase,s.pending&&s.pending.k,s.staff,(s.b||[]).map(b=>b.t+b.lvl+(b.up?'u':'')).join(),(s.pend||[]).length,s.fr?[(s.fr.sheets||[]).length,(s.fr.inv||[]).map(x=>x.st).join()]:0,(s.divs||[]).length,(s.loans||[]).length,s.lev,Object.keys(s.chain||{}).map(k=>k+(s.chain[k].o)).join(),s.own,Math.round(s.hype),Math.round(s.morale),s.out?1:0,s.card,(s.inbox||[]).filter(m=>!m.res).length,s.exit?(s.exit.offers||[]).map(o=>o.st).join():0,s.agents,s.aiTools,s.prep&&s.prep.k,(s.cities||[]).length,Object.keys(s.abroad||{}).join(),s.goal,s.listed?1:0])}"""
TRUTH = """()=>{const h=window.__h,E=h.E,s=h.s;if(!s)return null;E.bindView(s);const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};const hq=s.phase==='hq';const G=hq&&(s.divs||[]).length?T(()=>E.groupInfo(s),null):null;
 return{phase:s.phase,pending:!!s.pending,cash:E.money(Math.round(s.cash)),arr:T(()=>E.money(E.arr()),''),users:E.fmt(Math.round(s.users)),people:hq?T(()=>E.payrollInfo().people,0):null,payroll:hq?T(()=>E.money(E.payroll()),''):null,own:s.own,
  group:G?E.money(G.total)+'/mo':null,units:G?G.units.map(u=>u.name):[]}}"""
SEEN = """()=>{const W=innerWidth,H=innerHeight,out={chips:{},over:[],clip:[],cut:[],doc:document.documentElement.scrollWidth-W};
 for(const c of document.querySelectorAll('.chip.res[data-key]')){if(c.offsetParent===null)continue;const v=c.querySelector('.v');if(v)out.chips[c.dataset.key]=v.innerText.replace(/\\s+/g,'')}
 const vis=(el)=>{const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return null;const st=getComputedStyle(el);if(st.visibility==='hidden'||st.display==='none'||+st.opacity===0)return null;return r};
 const lab=(el)=>(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\\s+/).slice(0,2).join('.'):el.tagName.toLowerCase())+' "'+(el.innerText||'').trim().slice(0,40).replace(/\\n/g,' ')+'"';
 // an ancestor that hides overflow without letting you scroll to it, and whose edge the element crosses
 const cutBy=(el,r)=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);const sx=/(auto|scroll)/.test(s.overflowX),hx=/(hidden|clip)/.test(s.overflowX);if(sx)return p.scrollWidth>p.clientWidth+1&&p.id==='bar-none'?p:null;if(hx){const q=p.getBoundingClientRect();if(r.right>q.right+3||r.left<q.left-3)return p}}return null};
 const scrollsX=(el)=>{for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+1)return true}return false};
 const root=document.querySelector('#sheet.open, .sheet.open, .modal.open')||document.body;
 for(const el of root.querySelectorAll('button,.btn,.chip,b,h2,h3,p,span,td,th,li,small,label')){const r=vis(el);if(!r||r.bottom<0||r.top>H)continue;if(el.closest('.ticker,.marquee,.lpx-board,#tour,[aria-hidden=true]'))continue;
  if((r.right>W+3||r.left<-3)&&!scrollsX(el)){if(out.over.length<5)out.over.push(lab(el)+' ['+Math.round(r.left)+'..'+Math.round(r.right)+' of '+W+']');continue}
  if(el.children.length===0&&(el.innerText||'').trim()){const c=cutBy(el,r);if(c&&!scrollsX(el)){if(out.cut.length<5)out.cut.push(lab(el)+' inside '+lab(c).slice(0,40))}
   if(el.scrollWidth>el.clientWidth+2&&el.clientWidth>0){const st=getComputedStyle(el);if(/(hidden|clip)/.test(st.overflowX)&&st.textOverflow!=='ellipsis'&&st.whiteSpace==='nowrap'){if(out.clip.length<5)out.clip.push(lab(el))}}}}
 // a scrolling stats row that hides chips is a cut too
 const rr=document.querySelector('#bar .resrow');if(rr&&rr.offsetParent&&innerWidth>640&&rr.scrollWidth>rr.clientWidth+2)out.cut.push('top bar stats row is '+(rr.scrollWidth-rr.clientWidth)+'px wider than its space');
 return out}"""
CLOSE = """()=>{const x=document.querySelector('#sheet .xclose, .sheet .xclose, [data-act=close]');if(x&&x.offsetParent!==null){x.click();return true}return false}"""
OPEN = """()=>!!document.querySelector('#sheet.open, .sheet.open, .modal.open')"""
def lab(x):  # a readable name for a step in a path
    m = re.search(r"k:'(\w+)'|spots\(\)\.(\w+)|A\.(\w+)", x) if x.startswith('js:') else None
    return ('open ' + next(g for g in m.groups() if g)) if m else x.split('|')[0]
def norm(t): return re.sub(r'\s+', '', t or '').replace('−', '-')
UNIT = {'Cr': 1e7, 'L': 1e5, 'k': 1e3, 'K': 1e3, 'M': 1e6, 'B': 1e9, '': 1}
def amounts(t): return [float(m.group(1).replace(',', '')) * UNIT.get(m.group(2) or '', 1) for m in re.finditer(r'(\d[\d,]*(?:\.\d+)?)\s?(Cr|L|k|K|M|B)?(?![A-Za-z])', t or '')]
# the campus clock keeps running while the page is read, so a figure may be a second newer than the one on screen
def close(a, b): return abs(a - b) <= max(abs(b) * .03, 1.5)
def has(text, want): w = amounts(want); return bool(w) and any(close(x, w[0]) for x in amounts(text))
CORE = ['fin', 'depts', 'inbox', 'team', 'bldList', 'group', 'empire', 'chain', 'captable', 'playbook', 'compete', 'career', 'missions', 'badges', 'gloss', 'ops', 'roadmap', 'forecast']
# screens with no button on the 2D page in some saves (opened from the city, the HUD or a notice); each is opened directly
OPENS = ['ask', 'badges', 'blist', 'brand', 'captable', 'career', 'chain', 'cityp', 'compete', 'day', 'depts', 'empire', 'featGuide', 'group', 'inbox', 'league', 'leagues', 'missions', 'months', 'ops', 'playbook', 'raise', 'roadmap', 'shop', 'team', 'world', 'wrapped', 'retire']
# switched off with the monthly limit (wpOn() is false in core.ts): these can no longer appear, so they are listed apart
RETIRED = set('dayAns dayGo negStart negOffer negAccept negWalk negSlide spGo spTog drGo drTog exGo skStart skAns playGo dlm dlmGo monthsHelp'.split())
CAP = 2  # an action already pressed in this many saved companies is not pressed again (the core screens always are)
report = []; seen_acts = set(); clicked = {}; changed = {}; stats = {'screens': 0, 'numbers': 0, 'actions': 0, 'changes': 0}
SEL = """(k)=>{const [a,v]=k.split('|');const L=[...document.querySelectorAll('[data-act="'+a+'"]')].filter(e=>!e.disabled&&(v?e.dataset.v===v:true));let e=L.find(x=>x.offsetParent!==null);if(!e){e=L.find(x=>x.closest('details'));if(e)e.closest('details').setAttribute('open','')}if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true}"""
async def click(pg, k):
    try: return bool(await pg.evaluate(SEL, k))
    except Exception: return False
async def inject(pg, a):
    await pg.evaluate("(a)=>{const b=document.createElement('button');b.setAttribute('data-act',a);document.querySelector('#app').appendChild(b);b.click();b.remove()}", a)
async def look(pg, st, path, errs):
    stats['screens'] += 1
    if errs: report.append((st, path, 'browser error', list(dict.fromkeys(errs))[:3])); errs.clear()
    t = await pg.evaluate("()=>document.body.innerText")
    bt = sorted(set(m.group(0) for m in BAD.finditer(t)))
    if bt: report.append((st, path, 'broken text', bt + [re.sub(r'\s+', ' ', t[max(0, t.find(bt[0]) - 50):t.find(bt[0]) + 40])]))
    s = await pg.evaluate(SEEN)
    for a in await pg.evaluate(ALLACTS): seen_acts.add(a)
    if s['doc'] > 3: report.append((st, path, 'page is wider than the screen', [f"by {s['doc']}px"]))
    if s['over']: report.append((st, path, 'runs off the screen', s['over']))
    if s['cut']: report.append((st, path, 'cut off by its container', s['cut']))
    if s['clip']: report.append((st, path, 'text cut off', s['clip']))
    return s, t
async def numbers(pg, st, path, s):
    tr = await pg.evaluate(TRUTH)
    if not tr: return None
    for k, v in {'Cash': tr['cash'], 'ARR': tr['arr']}.items():
        if k in s['chips'] and v:
            stats['numbers'] += 1
            if not has(s['chips'][k], v): report.append((st, path, 'number differs from the game', [f"top bar {k}: screen {s['chips'][k]} / game {v}"]))
    return tr
async def load(pg, url, errs):
    await pg.goto(url); await pg.wait_for_timeout(1200); errs.clear()
    await pg.evaluate("()=>{const t=document.querySelector('#tour [data-tour=skip]');if(t)t.click()}")
async def figures(pg, st, url, errs, tr):
    # customers are not on the overview: they are folded under Sales and spending
    await inject(pg, 'fin'); await pg.wait_for_timeout(650)
    _, ft = await look(pg, st, 'fin', errs)
    for k, v in [('cash in bank', tr['cash']), ('ARR', tr['arr'])]:
        if not v: continue
        stats['numbers'] += 1
        if not has(ft, v): report.append((st, 'fin', 'number differs from the game', [f"{k}: game says {v}, not on the Finances overview"]))
    if tr['phase'] != 'hq': return
    if await click(pg, 'finTab|pl'):
        await pg.wait_for_timeout(400); _, pt = await look(pg, st, 'fin > pl', errs); stats['numbers'] += 2
        if not any(abs(x - amounts(tr['payroll'])[0]) <= amounts(tr['payroll'])[0] * .12 for x in amounts(pt)): report.append((st, 'fin > pl', 'number differs from the game', [f"payroll: game says {tr['payroll']}"]))
        m = re.search(r'Total for ([\d,]+) (?:person|people)', pt)
        if tr['people'] and (not m or not close(float(m.group(1).replace(',', '')), tr['people'])): report.append((st, 'fin > pl', 'number differs from the game', [f"headcount: game says {tr['people']}, screen says {m.group(1) if m else 'nothing'}"]))
    if await click(pg, 'finTab|cap'):
        await pg.wait_for_timeout(400); _, ct = await look(pg, st, 'fin > cap', errs); stats['numbers'] += 1
        if not any(close(float(x), tr['own']) for x in re.findall(r'(\d+(?:\.\d+)?)%', ct)): report.append((st, 'fin > cap', 'number differs from the game', [f"your share: game says {tr['own']}%"]))
    if tr['group']:
        await load(pg, url, errs); await inject(pg, 'group'); await pg.wait_for_timeout(650)
        _, gt = await look(pg, st, 'group', errs); stats['numbers'] += 1 + len(tr['units'])
        if not has(gt, tr['group']): report.append((st, 'group', 'number differs from the game', [f"group revenue: game says {tr['group']}"]))
        for u in tr['units']:
            if norm(u) not in norm(gt): report.append((st, 'group', 'number differs from the game', [f"owned company {u} is not listed"]))
async def run(p, st):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': W, 'height': H}, is_mobile=W < 700, has_touch=W < 700)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' and '404' not in m.text and 'ERR_' not in m.text else None)
    pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
    # intro=1 keeps the in-game set-up screens, which the live game now leaves to the home page
    url = f'{base}/index.html?intro=1' + ('' if st == 'new' else f'&state={st}')  # 'new' is the set-up screens of a brand-new game
    await load(pg, url, errs)
    s, t = await look(pg, st, 'first screen', errs); tr = await numbers(pg, st, 'first screen', s)
    if tr and tr['phase'] in ('hq', 'garage') and not tr['pending']: await figures(pg, st, url, errs, tr)  # a pop-up waiting for an answer sits in front of Finances
    # every screen the page offers, to three levels: press it; if it changes the game, check the screen and start again from the save
    done = set(); dirty = True
    async def press(path, k):
        nonlocal dirty
        a = k.split('|')[0]; sig0 = await pg.evaluate(SIG); h0 = await pg.evaluate("()=>{const h=document.querySelector('#sheet h2, .sheet h2, .modal h2');return h?h.innerText:''}")
        if not await click(pg, k): return None
        clicked[a] = clicked.get(a, 0) + 1; stats['actions'] += 1
        await pg.wait_for_timeout(300); s2, _ = await look(pg, st, ' > '.join(path + [a]), errs)
        if await pg.evaluate(SIG) != sig0:
            dirty = True; stats['changes'] += 1; changed[a] = changed.get(a, 0) + 1
            await numbers(pg, st, ' > '.join(path + [a]) + ' (after it changed the game)', s2); return 'changed'
        h1 = await pg.evaluate("()=>{const h=document.querySelector('#sheet h2, .sheet h2, .modal h2');return h?h.innerText:''}")
        return 'screen' if h1 != h0 else 'same'
    async def goto(path):
        nonlocal dirty
        await load(pg, url, errs); dirty = False
        for k in path:
            if k.startswith('js:'):  # a screen normally reached by tapping the 3D city (see testHook in game-ui.ts)
                try:
                    if not await pg.evaluate('()=>{const h=window.__h;if(!h||!h.A)return false;' + k[3:] + ';return true}'): return False
                except Exception: return False
                await pg.wait_for_timeout(450); continue
            if not await click(pg, k): return False
            await pg.wait_for_timeout(280)
        return True
    queue = [[]]
    if tr and tr['phase'] in ('hq', 'garage'):
        if tr['phase'] == 'hq': queue += [[f'js:const i=h.spots().{w};if(i==null)return false;h.tap(i)'] for w in ('empty', 'bld', 'land')] + [['js:h.A.collectAll()'], ['js:h.A.walk()']]
        queue += [[f"js:h.open({{k:'{m}'}})"] for m in OPENS]
    while queue:
        path = queue.pop(0)
        if not await goto(path): continue
        scope = 'body' if not path else '#sheet.open, .sheet.open, .modal.open, #sheet, body'
        acts = [k for k in await pg.evaluate(ACTS.replace("if(el.closest('details:not([open])')&&!el.closest('summary'))continue;", ''), scope) if not NEVER.match(k.split('|')[0])]
        for k in acts:
            a = k.split('|')[0]
            if k in done or (a not in CORE and clicked.get(a, 0) >= CAP * (2 if '|' in k and k.split('|')[1] else 1)): continue
            done.add(k)
            if dirty and not await goto(path): break
            r = await press([lab(x) for x in path], k)
            if r == 'screen' and len(path) < 2: queue.append(path + [k]); dirty = True  # a new screen: come back for what is on it
            elif r == 'same' and not path: dirty = True
    await b.close()
async def main():
    t0 = time.time()
    async with async_playwright() as p:
        for st in states:
            try: await run(p, st)
            except Exception as e: report.append((st, 'run', 'the check itself failed', [str(e)[:200]]))
    print(f"end-to-end screens at {W}px: {len(states)} saved companies, {stats['screens']} screens drawn, {stats['actions']} buttons and tabs pressed ({stats['changes']} changed the game), {stats['numbers']} numbers compared with the game, {round(time.time() - t0)}s")
    kinds = {}
    for st, path, kind, eg in report: kinds.setdefault(kind, {}).setdefault((path, tuple(eg[:2])), []).append(st.replace('.json', '').replace('e_', ''))
    if not report: print('nothing found')
    for kind, items in kinds.items():
        print(f'\n[{sum(len(v) for v in items.values())}] {kind}')
        for (path, eg), where in list(items.items())[:18]: print(f"   {path} ({', '.join(sorted(set(where))[:4])}): {'; '.join(eg)}")
    if src and os.path.exists(src + '.acts'):
        allc = [a for a in open(src + '.acts').read().split() if a not in RETIRED]
        print(f"(left out: {len(RETIRED)} actions of the retired between-months screen)")
        print(f"\ncoverage: {len([a for a in allc if a in clicked])} of {len(allc)} actions pressed, {len([a for a in allc if a in seen_acts or a in clicked])} reached on a screen")
        print('seen but not pressed (by design or out of reach): ' + ' '.join(sorted(a for a in allc if a in seen_acts and a not in clicked)))
        print('never on any screen in these saves: ' + ' '.join(sorted(a for a in allc if a not in seen_acts)))
    json.dump({'clicked': sorted(clicked), 'seen': sorted(seen_acts), 'changed': changed}, open(f'/tmp/e2e/cov_{W}.json', 'w'))
asyncio.run(main())
