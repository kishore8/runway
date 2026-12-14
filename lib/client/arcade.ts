/*
 * Quick tap games for the time between months. Each round is under a minute, speeds up as it goes, rewards streaks,
 * and ends with a score the engine turns into a small real result for the company (see 'arcade' in core.ts).
 *
 *  bugs  Squash the bugs: bugs pop up on your app; tap them before customers see. Don't tap the new features.
 *  rush  Rush hour: requests pour in; send each to Support, Sales or Operations before it times out.
 *  deals Swipe the deals: offers arrive; take the good ones, pass on the bad ones. The rules are real and learnable.
 */
export type ArcCtx = { money: (n: number) => string; val: number; mrr: number; country: string; sector: string };
export type ArcResult = { g: string; pts: number; sc: number; hits: number; miss: number; wrong: number; best: number; notes: string[] };
type Done = (r: ArcResult) => void;

export const ARC_GAMES: Record<string, { n: string; icon: string; d: string; secs: number }> = {
  bugs: { n: 'Squash the bugs', icon: '🐞', d: 'Tap bugs before customers see them. Leave the new features alone.', secs: 30 },
  rush: { n: 'Rush hour', icon: '📦', d: 'Send every request to the right team before it times out.', secs: 40 },
  deals: { n: 'Swipe the deals', icon: '🤝', d: 'Take the good offers, pass on the bad ones. Fast.', secs: 45 },
};

const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const h = (tag: string, attrs: Record<string, any> = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) { if (k === 'cls') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html) e.innerHTML = html; return e; };
const buzz = (ms: number) => { try { (navigator as any).vibrate && (navigator as any).vibrate(ms); } catch (e) { /* no vibration */ } };
const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);

/** The frame every game shares: score, streak, time bar, and the play area. */
function frame(root: HTMLElement, g: string) {
  root.innerHTML = '';
  const top = h('div', { cls: 'arc-top' }, `<span class="arc-sc"><b>0</b> pts</span><span class="arc-cb"></span><span class="arc-t"><i></i></span>`);
  const area = h('div', { cls: `arc-area arc-${g}` });
  root.append(top, area);
  const scEl = top.querySelector('.arc-sc b') as HTMLElement, cbEl = top.querySelector('.arc-cb') as HTMLElement, tEl = top.querySelector('.arc-t i') as HTMLElement;
  let pts = 0, combo = 0;
  const api = {
    area,
    hit(base = 10) { combo++; const mult = Math.min(5, 1 + Math.floor(combo / 4)); pts += base * mult; scEl.textContent = String(pts); cbEl.textContent = mult > 1 ? `Streak ×${mult}` : ''; cbEl.classList.remove('pop'); void cbEl.offsetWidth; cbEl.classList.add('pop'); return mult; },
    miss(pen = 0) { combo = 0; pts = Math.max(0, pts - pen); scEl.textContent = String(pts); cbEl.textContent = ''; root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); buzz(40); },
    time(f: number) { tEl.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; tEl.classList.toggle('low', f < .2); },
    get pts() { return pts; },
  };
  return api;
}

function finish(root: HTMLElement, done: Done, r: Omit<ArcResult, 'best'>, bestKey: string) {
  let best = 0; try { best = +(localStorage.getItem(bestKey) || 0); if (r.pts > best) localStorage.setItem(bestKey, String(r.pts)); } catch (e) { /* storage may be off */ }
  done({ ...r, best: Math.max(best, r.pts) });
}

/* ---------- Squash the bugs ---------- */
function bugs(root: HTMLElement, done: Done) {
  const F = frame(root, 'bugs'), G = ARC_GAMES.bugs, R = rnd(Date.now() & 0xffff), cells: HTMLElement[] = [];
  for (let i = 0; i < 16; i++) { const c = h('button', { cls: 'arc-cell', type: 'button', 'aria-label': 'Empty' }); cells.push(c); F.area.append(c); }
  let hits = 0, miss = 0, wrong = 0, t0 = performance.now(), live = true;
  const timers = new Set<any>();
  const spawn = () => {
    if (!live) return;
    const el = (performance.now() - t0) / 1000, k = el / G.secs, free = cells.filter(c => !c.dataset.k);
    if (free.length) {
      const c = free[Math.floor(R() * free.length)], feat = R() < .2 + k * .1;
      c.dataset.k = feat ? 'f' : 'b'; c.textContent = feat ? '✨' : R() < .15 ? '🪲' : '🐞'; c.classList.add('on', feat ? 'feat' : 'bug'); c.setAttribute('aria-label', feat ? 'New feature: do not tap' : 'Bug: tap it');
      const life = 1200 - k * 550, id = setTimeout(() => { timers.delete(id); if (c.dataset.k === 'b') { miss++; F.miss(); c.classList.add('esc'); } clear(c); }, life); timers.add(id); (c as any)._t = id;
    }
    const id = setTimeout(spawn, Math.max(330, 850 - k * 520) * (.7 + R() * .6)); timers.add(id);
  };
  const clear = (c: HTMLElement) => { delete c.dataset.k; setTimeout(() => { if (!c.dataset.k) { c.textContent = ''; c.className = 'arc-cell'; c.setAttribute('aria-label', 'Empty'); } }, 120); };
  F.area.addEventListener('pointerdown', (e: any) => {
    const c = (e.target as HTMLElement).closest('.arc-cell') as HTMLElement; if (!c || !live || !c.dataset.k) return; e.preventDefault();
    clearTimeout((c as any)._t);
    if (c.dataset.k === 'b') { hits++; const m = F.hit(10); c.classList.add('splat'); c.textContent = m > 2 ? '💥' : '✓'; buzz(10); }
    else { wrong++; F.miss(15); c.classList.add('bad'); c.textContent = '✗'; }
    clear(c);
  });
  const tick = () => { if (!live) return; const f = 1 - (performance.now() - t0) / 1000 / G.secs; F.time(f); if (f <= 0) return end(); requestAnimationFrame(tick); };
  const end = () => { live = false; timers.forEach(clearTimeout); const n = hits + miss + wrong; finish(root, done, { g: 'bugs', pts: F.pts, sc: n ? hits / n : 0, hits, miss, wrong, notes: [`${hits} bugs squashed`, miss ? `${miss} reached customers` : 'none reached customers', wrong ? `${wrong} features squashed by mistake` : ''].filter(Boolean) }, 'arc_best_bugs'); };
  spawn(); spawn(); requestAnimationFrame(tick);
  return () => { live = false; timers.forEach(clearTimeout); };
}

/* ---------- Rush hour ---------- */
const LANES = ['Support', 'Sales', 'Operations'];
const ITEMS: [string, number][] = [
  ['Refund request', 0], ['App will not open', 0], ['Password reset', 0], ['Wrong item received', 0], ['Cannot log in', 0], ['Angry review', 0], ['Charged twice', 0],
  ['Bulk order quote', 1], ['Demo request', 1], ['Partnership enquiry', 1], ['Renewal question', 1], ['Pricing for 500 seats', 1], ['Free trial ending', 1], ['Upgrade request', 1],
  ['New order to ship', 2], ['Address change', 2], ['Item out of stock', 2], ['Supplier invoice', 2], ['Courier delayed', 2], ['Warehouse full', 2], ['Laptop for new hire', 2],
];
function rush(root: HTMLElement, done: Done) {
  const F = frame(root, 'rush'), G = ARC_GAMES.rush, R = rnd((Date.now() >> 3) & 0xffff);
  const q = h('div', { cls: 'arc-q' }), cur = h('div', { cls: 'arc-card' }), bar = h('i', { cls: 'arc-life' }), btns = h('div', { cls: 'arc-lanes' });
  LANES.forEach((l, i) => btns.append(h('button', { cls: 'arc-lane', type: 'button', 'data-l': String(i) }, `<b>${l}</b>`)));
  F.area.append(q, cur, btns);
  let hits = 0, miss = 0, wrong = 0, t0 = performance.now(), live = true, it: [string, number] | null = null, born = 0, life = 3000;
  const queue: [string, number][] = [];
  const draw = () => { const x = ITEMS[Math.floor(R() * ITEMS.length)]; return x; };
  const next = () => { while (queue.length < 3) queue.push(draw()); it = queue.shift()!; queue.push(draw()); born = performance.now(); const k = (born - t0) / 1000 / G.secs; life = 3200 - k * 1700;
    cur.innerHTML = `<b>${esc(it[0])}</b>`; cur.append(bar); cur.classList.remove('in'); void cur.offsetWidth; cur.classList.add('in');
    q.innerHTML = queue.slice(0, 2).map(x => `<span>${esc(x[0])}</span>`).join(''); };
  const pickLane = (i: number) => { if (!live || !it) return; const ok = it[1] === i; const b = btns.children[i] as HTMLElement; b.classList.remove('ok', 'no'); void b.offsetWidth;
    if (ok) { hits++; F.hit(10); b.classList.add('ok'); buzz(8); } else { wrong++; F.miss(5); b.classList.add('no'); cur.insertAdjacentHTML('beforeend', `<small>That was for ${LANES[it[1]]}</small>`); }
    next(); };
  btns.addEventListener('pointerdown', (e: any) => { const b = (e.target as HTMLElement).closest('.arc-lane') as HTMLElement; if (!b) return; e.preventDefault(); pickLane(+b.dataset.l!); });
  const key = (e: KeyboardEvent) => { const i = ({ ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, '1': 0, '2': 1, '3': 2 } as any)[e.key]; if (i != null) { e.preventDefault(); pickLane(i); } };
  window.addEventListener('keydown', key);
  const tick = () => { if (!live) return; const now = performance.now(), f = 1 - (now - t0) / 1000 / G.secs; F.time(f); bar.style.width = `${Math.max(0, 1 - (now - born) / life) * 100}%`;
    if (now - born > life) { miss++; F.miss(); next(); }
    if (f <= 0) return end(); requestAnimationFrame(tick); };
  const end = () => { live = false; window.removeEventListener('keydown', key); const n = hits + miss + wrong; finish(root, done, { g: 'rush', pts: F.pts, sc: n ? hits / n : 0, hits, miss, wrong, notes: [`${hits} requests handled`, miss ? `${miss} waited too long` : 'nobody waited too long', wrong ? `${wrong} sent to the wrong team` : ''].filter(Boolean) }, 'arc_best_rush'); };
  next(); requestAnimationFrame(tick);
  return () => { live = false; window.removeEventListener('keydown', key); };
}

/* ---------- Swipe the deals ---------- */
type Deal = { icon: string; t: string; good: boolean; why: string };
export function dealGen(R: () => number, c: ArcCtx): Deal {
  const M = c.money, val = Math.max(c.val || 0, (c.mrr || 0) * 12 * 4, 2e7), loanOK = c.country === 'in' ? 14 : 9, k = Math.floor(R() * 5);
  if (k === 0) { const pct = 5 + Math.floor(R() * 8) * 5, fair = val * pct / 100, amt = Math.round(fair * (.45 + R() * 1.1) / 1e5) * 1e5, imp = amt / (pct / 100), good = imp >= val * .85;
    return { icon: '💼', t: `An investor offers ${M(amt)} for ${pct}% of your company.`, good, why: `That values you at ${M(imp)}. You are worth about ${M(val)}.` }; }
  if (k === 1) { const d = 5 + Math.floor(R() * 9) * 5, y = 1 + Math.floor(R() * 3), good = d <= 15 || (d <= 25 && y >= 2);
    return { icon: '🧾', t: `A big customer wants ${d}% off to sign for ${y} year${y > 1 ? 's' : ''}.`, good, why: good ? `${d}% off for ${y} year${y > 1 ? 's' : ''} of sure revenue is a fair trade.` : `${d}% off is too much for ${y === 1 ? 'only one year' : `${y} years`}. Keep discounts near 15%, or 25% for multi-year deals.` }; }
  if (k === 2) { const cut = 3 + Math.floor(R() * 12) * 2, lock = 1 + Math.floor(R() * 5), good = cut >= 10 && lock <= 2;
    return { icon: '🏭', t: `A supplier cuts your costs ${cut}% if you sign for ${lock} year${lock > 1 ? 's' : ''}.`, good, why: good ? 'A real saving without locking you in for long.' : cut < 10 ? `A ${cut}% saving is not worth the switch.` : `${lock} years is too long to be locked in.` }; }
  if (k === 3) { const r = c.country === 'in' ? 9 + Math.floor(R() * 12) : 5 + Math.floor(R() * 10), good = r <= loanOK;
    return { icon: '🏦', t: `A lender offers a working-capital loan at ${r}% a year.`, good, why: good ? `${r}% is a normal rate.` : `${r}% is expensive. Fair rates are about ${loanOK}% or less.` }; }
  const x = Math.round((.8 + R() * 1) * 10) / 10, good = x <= 1.3;
  return { icon: '🧑‍💻', t: `A senior engineer with eight years' experience asks for ${x}× market pay.`, good, why: good ? 'Strong people are worth a little more than market.' : `${x}× market pay will upset everyone else's pay. Up to about 1.3× is fine.` };
}
function deals(root: HTMLElement, done: Done, c: ArcCtx) {
  const F = frame(root, 'deals'), G = ARC_GAMES.deals, R = rnd((Date.now() >> 5) & 0xffff);
  const card = h('div', { cls: 'arc-deal' }), fb = h('p', { cls: 'arc-fb' }), row = h('div', { cls: 'arc-yn' });
  row.append(h('button', { cls: 'arc-no', type: 'button', 'data-v': '0' }, '✗ Pass'), h('button', { cls: 'arc-yes', type: 'button', 'data-v': '1' }, '✓ Take it'));
  F.area.append(card, fb, row);
  let hits = 0, miss = 0, wrong = 0, t0 = performance.now(), live = true, d: Deal | null = null, born = 0, lock = 0;
  const notes: string[] = [];
  const life = () => 6000 - Math.min(1, (performance.now() - t0) / 1000 / G.secs) * 2500;
  const next = () => { d = dealGen(R, c); born = performance.now(); card.style.transform = ''; card.className = 'arc-deal in'; card.innerHTML = `<span class="arc-di">${d.icon}</span><b>${esc(d.t)}</b><i class="arc-life"></i>`; };
  const answer = (take: boolean | null) => { if (!live || !d || performance.now() < lock) return; const ok = take === d.good;
    if (take === null) { miss++; F.miss(); fb.textContent = `Too slow. ${d.why}`; fb.className = 'arc-fb no'; }
    else if (ok) { hits++; F.hit(take ? 12 : 10); fb.textContent = d.good ? `Good deal. ${d.why}` : `Right to pass. ${d.why}`; fb.className = 'arc-fb ok'; buzz(8); }
    else { wrong++; F.miss(8); fb.textContent = `${take ? 'Bad deal' : 'That one was good'}. ${d.why}`; fb.className = 'arc-fb no'; if (notes.length < 3) notes.push(d.why); }
    card.classList.add(take ? 'out-r' : 'out-l'); lock = performance.now() + 250; setTimeout(() => { if (live) next(); }, 250); };
  row.addEventListener('pointerdown', (e: any) => { const b = (e.target as HTMLElement).closest('button') as HTMLElement; if (!b) return; e.preventDefault(); answer(b.dataset.v === '1'); });
  let sx: number | null = null;
  card.addEventListener('pointerdown', (e: any) => { sx = e.clientX; card.setPointerCapture?.(e.pointerId); });
  card.addEventListener('pointermove', (e: any) => { if (sx == null) return; const dx = e.clientX - sx; card.style.transform = `translateX(${dx}px) rotate(${dx / 20}deg)`; });
  card.addEventListener('pointerup', (e: any) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 70) answer(dx > 0); else card.style.transform = ''; });
  const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') { e.preventDefault(); answer(true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); answer(false); } };
  window.addEventListener('keydown', key);
  const tick = () => { if (!live) return; const now = performance.now(), f = 1 - (now - t0) / 1000 / G.secs; F.time(f); const lb = card.querySelector('.arc-life') as HTMLElement, L = life(); if (lb) lb.style.width = `${Math.max(0, 1 - (now - born) / L) * 100}%`;
    if (now - born > L && now >= lock) answer(null);
    if (f <= 0) return end(); requestAnimationFrame(tick); };
  const end = () => { live = false; window.removeEventListener('keydown', key); const n = hits + miss + wrong; finish(root, done, { g: 'deals', pts: F.pts, sc: n ? hits / n : 0, hits, miss, wrong, notes: [`${hits} of ${n} deals judged right`, ...notes] }, 'arc_best_deals'); };
  next(); requestAnimationFrame(tick);
  return () => { live = false; window.removeEventListener('keydown', key); };
}

/** Start a round in root. Returns a function that stops it (when the player closes the screen). */
export function arcStart(g: string, root: HTMLElement, ctx: ArcCtx, done: Done): () => void {
  if (g === 'bugs') return bugs(root, done);
  if (g === 'rush') return rush(root, done);
  return deals(root, done, ctx);
}
export function arcBest(g: string) { try { return +(localStorage.getItem('arc_best_' + g) || 0); } catch (e) { return 0; } }
