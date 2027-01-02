// The audit: plays whole games and checks, at every step, that the money adds up, that the numbers shown agree with
// each other, and that what messages claim is true of the company at that moment. Prints what it finds, by kind.
//   node --experimental-strip-types --import ./tests/setup.ts tests/audit.ts [games]
import { play } from './sim.ts';
import * as E from '../lib/engine/core.ts';

const X = E as any, N = Number(process.argv[2] || 18);
const found: Record<string, { n: number; eg: string[] }> = {};
const hit = (k: string, eg: string) => { const f = found[k] || (found[k] = { n: 0, eg: [] }); f.n++; if (f.eg.length < 3 && !f.eg.includes(eg)) f.eg.push(eg.slice(0, 260)); };
const T = <V>(f: () => V, d: V): V => { try { const v = f(); return v == null ? d : v; } catch { return d; } };
const BADTXT = /NaN|undefined|Infinity|\[object|\{\{|\bnull\b|₹-|\$-|£-| -0\b|\b0 months? of|\(\)|  +[a-z]/;
const seenTxt = new Set<string>();

const seenMsg = new Set<string>();
let prevRw = 99, evN = 0, evNoWhy = 0;
function texts(s: any, first = false): [string, string][] {
  const out: [string, string][] = [], p = s.pending;
  if (p) { const e = p.e || p; out.push(['popup', [e.title, e.text, ...(e.c || p.choices || []).map((c: any) => `${c.l} ${c.t || ''}`), ...(e.lines || p.lines || []).map((l: any) => l[1]), p.r && p.r.t, p.r && p.r.luck].filter(Boolean).join(' | ')]); }
  // only messages that arrived this step: an old message was true when it was written
  for (const m of s.inbox || []) { const id = `${s.seed}|${m.id ?? m.title}`; if (seenMsg.has(id)) continue; seenMsg.add(id); if (!first) out.push(['inbox', [m.title, m.text, ...(m.c || []).map((c: any) => `${c.l} ${c.t || ''}`)].filter(Boolean).join(' | ')]); }
  // the early phase: the month's card, why it came, its choices and what they lead to; then the month's result
  if (s.phase === 'garage') { const c = T(() => X.cardById(s.card), null) as any;
    if (c && !s.out) out.push(['card', [c.title, c.text, s.cardWhy, ...(c.c || []).map((x: any) => `${x.l} ${x.t || ''} ${(x.win && x.win.t) || ''} ${(x.lose && x.lose.t) || ''}`)].filter(Boolean).join(' | ')]);
    if (s.out) out.push(['result', [s.out.t, s.out.luck, ...((s.out.rep && s.out.rep.pen) || [])].filter(Boolean).join(' | ')]); }
  for (const l of (s.log || []).slice(-8)) out.push(['feed', String((l && (l.m || l.t)) || l)]);
  for (const a of T(() => X.adviceInfo() || [], [])) out.push(['advice', `${a.who || ''}: ${a.t || ''} ${a.why || ''} ${a.al || ''}`]);
  const b = T(() => X.brainInfo(), null) as any; if (b) for (const x of [...(b.pressures || []), ...(b.strengths || [])]) out.push(['brain', `${x.why} ${x.next || ''}`]);
  return out;
}

function check(s: any, tag: string) {
  const hq = s.phase === 'hq', where = `${tag} m${s.mi}`;
  // 1. numbers are numbers
  for (const k of ['cash', 'users', 'hype', 'morale', 'own', 'peak']) if (!Number.isFinite(s[k])) hit('a number is not a number', `${where}: ${k}=${s[k]}`);
  if (s.morale < 0 || s.morale > 100 || s.hype < 0 || s.hype > 100) hit('morale or hype outside 0-100', `${where}: morale ${s.morale} hype ${s.hype}`);
  if (s.own < 0 || s.own > 100) hit('ownership outside 0-100%', `${where}: own ${s.own}`);
  if (s.users < 0) hit('negative customers', `${where}: ${s.users}`);
  const mrr = T(() => X.mrr(), 0), arr = T(() => X.arr(), 0), rw = T(() => X.runwayM(), 99), burn = T(() => X.burn(), 0);
  if (Math.abs(arr - mrr * 12) > 12) hit('ARR is not 12 x monthly revenue', `${where}: arr ${arr} mrr ${mrr}`);
  if (hq) { const c = T(() => X.cap(), Infinity); if (s.users > c * 1.02 + 50) hit('more customers than capacity', `${where}: ${Math.round(s.users)} of ${c}`); }
  // 2. runway agrees with cash and burn
  const ri = T(() => X.runwayInfo(), null) as any, net = T(() => X._test.netBurn(s), burn - mrr) as number;
  if (ri && ri.k === 'burn' && net > 1000 && s.cash > 0) { const want = s.cash / net; if (want < 30 && Math.abs(want - ri.m) > Math.max(1.5, want * .35)) hit('runway differs from cash / net burn', `${where}: shown ${Math.round(ri.m * 10) / 10} months, cash ${Math.round(s.cash)} / net burn ${Math.round(net)} = ${Math.round(want * 10) / 10}`); }
  if (ri && ri.k === 'profit' && net > mrr * .05 + 20000) hit('"default alive" while burning cash', `${where}: net burn ${Math.round(net)} a month, revenue ${Math.round(mrr)}`);
  // 3. the books: months join up, and the unexplained part of a month's cash movement is small
  const ms = (s.fin && s.fin.months) || [];
  for (let i = Math.max(1, ms.length - 2); i < ms.length; i++) {
    const a = ms[i - 1], b = ms[i], key = `${tag}|${b.m}`; if (seenTxt.has(key)) continue; seenTxt.add(key);
    if (Math.abs(b.start - a.end) > Math.max(5, Math.abs(a.end) * .001)) hit('a month does not start where the last one ended', `${where} ${b.m}: starts ${b.start}, previous ended ${a.end}`);
    if (Math.abs(b.start + b.ebitda + b.other + (b.fund || 0) - (b.debt || 0) - (b.tax || 0) - b.end) > Math.max(5, Math.abs(b.end) * .001)) hit('opening cash + profit + other + funding - loan repayments - tax is not the closing cash', `${where} ${b.m}: ${b.start} + ${b.ebitda} + ${b.other} + ${b.fund || 0} - ${b.debt || 0} = ${b.start + b.ebitda + b.other + (b.fund || 0) - (b.debt || 0)} vs ${b.end}`);
    if (Math.abs(b.rev - b.sal - b.ops - b.ebitda) > 5) hit('revenue - costs is not the operating profit shown', `${where} ${b.m}`);
    const early = (b.items && b.items.early) || 0; if (Math.abs(early) > Math.max(20000, b.rev * .03)) hit('cash moved with no ledger line (unexplained)', `${where} ${b.m}: ${Math.round(early)} of ${Math.round(b.rev)} revenue`);
    if (hq && Math.abs((b.mk || 0) + (b.inf || 0) + (b.off || 0) + (b.adm || 0) - b.ops) > Math.max(5, b.ops * .005)) hit('cost breakdown does not add up to operating costs', `${where} ${b.m}`);
    if (b.pr) { const pr = Object.values(b.pr).reduce((x: any, y: any) => x + y, 0) as number; if (pr > b.sal * 1.02 + 5) hit('salaries by role exceed the salary total', `${where} ${b.m}: roles ${pr} total ${b.sal}`); }
    if (!Number.isInteger(Math.round(b.users)) || b.users < 0) hit('customers in a month record are broken', `${where} ${b.m}: ${b.users}`);
  }
  // 4. growth figures shown
  const mo = T(() => X.mom(), null) as any, yo = T(() => X.yoy(), null) as any, h = s.hist || [];
  if (mo != null && h.length >= 3 && h[h.length - 2] > 1000) { const want = h[h.length - 1] / h[h.length - 2] - 1; if (Math.abs(want - mo) > .02 + Math.abs(want) * .2) hit('month-on-month growth differs from the revenue history', `${where}: shown ${Math.round(mo * 1000) / 10}%, history says ${Math.round(want * 1000) / 10}%`); }
  // 5. what the screen says
  for (const [kind, t] of texts(s)) {
    if (!t || seenTxt.has(t)) continue; seenTxt.add(t);
    const bad = t.match(BADTXT); if (bad) hit(`broken text in ${kind}`, `${where}: "…${t.slice(Math.max(0, (bad.index || 0) - 60), (bad.index || 0) + 60)}…"`);
    let m: RegExpMatchArray | null;
    if (!tag.startsWith('in/') && kind !== 'feed' && /₹|\blakhs?\b|\bcrores?\b/.test(t)) hit('Indian money wording in another country', `${where} ${kind}: "…${t.slice(Math.max(0, t.search(/₹|lakh|crore/) - 50), t.search(/₹|lakh|crore/) + 40)}…"`);
    if ((m = t.match(/Revenue (grew|fell) (\d+)% last month/))) { const said = (m[1] === 'grew' ? 1 : -1) * +m[2] / 100; if (mo != null && Math.abs(said - mo) > .03 + Math.abs(mo) * .25) hit('a message quotes a growth figure that is not true now', `${where} ${kind}: says ${m[0]}, growth is ${Math.round(mo * 1000) / 10}%: "${t.slice(0, 120)}"`); }
    if ((m = t.match(/[Ss]upport covers only (\d+)%/))) { const cov = T(() => X.supCov(), 1) as number; if (Math.abs(cov * 100 - +m[1]) > 6) hit('a message quotes support cover that is not true now', `${where} ${kind}: says ${m[1]}%, it is ${Math.round(cov * 100)}%`); }
    if (kind !== 'feed' && !/at least \d+ months/.test(t) && (m = t.match(/about (\d+) months? of (cash|runway)/))) { const near = (x: number) => x >= 90 || Math.abs(x - +m![1]) <= Math.max(2, x * .35); if (!near(rw) && !near(prevRw) && !/after the hire/.test(t)) hit('a message quotes a runway that is not true now', `${where} ${kind}: says ${m[1]} months, runway is ${Math.round(rw * 10) / 10}: "${t.slice(0, 140)}"`); }
    if ((m = t.match(/You own (\d+)%/))) { if (Math.abs(s.own - +m[1]) > 1) hit('a message quotes the wrong ownership', `${where} ${kind}: says ${m[1]}%, you own ${s.own}%`); }
    if (kind !== 'feed' && /your (CFO|finance head|finance lead)/i.test(t) && hq && !((s.staff || {}).cfo || (s.staff || {}).fin)) hit('a message mentions a finance lead you do not have', `${where} ${kind}: "${t.slice(0, 140)}"`);
    if (kind !== 'feed' && /your lawyer/i.test(t) && hq && !((s.staff || {}).law) && !/hire|need|no lawyer|without/i.test(t)) hit('a message mentions a lawyer you do not have', `${where} ${kind}: "${t.slice(0, 140)}"`);
    if (kind !== 'feed' && s.rival && /your rival\b/i.test(t) === false && /\brival [A-Z]/.test(t) && !t.includes(s.rival.n)) hit('a message names a rival that is not yours', `${where} ${kind}: "${t.slice(0, 140)}"`);
    if (kind === 'popup' || kind === 'inbox') { // a cost quoted that is far beyond what the company could ever pay
      const big = [...t.matchAll(/₹([\d.]+)(Cr|L)\b/g)].map((x) => +x[1] * (x[2] === 'Cr' ? 1e7 : 1e5)).filter(Boolean);
      const scale = Math.max(Math.abs(s.cash), mrr * 24, 5e5); if (/[Pp]ay |fee of|costs? /.test(t) && big.some((v) => v > scale * 3)) hit('a choice asks for far more money than the company has ever had', `${where} ${kind}: cash ${Math.round(s.cash)} revenue ${Math.round(mrr)}/mo: "${t.slice(0, 170)}"`);
    }
    // early phase: text must fit a company that may have no team, no investors and few customers
    if (!hq && (kind === 'card' || kind === 'popup' || kind === 'result')) {
      const solo = !(s.team > 0), noInv = !s.fr && s.own >= (s.flags && s.flags.priya === 'cofounder' ? 59.5 : 99.5);
      if (solo && (m = t.match(/\b[Yy]our (sales |support |whole )?team\b|\b[Ss]alaries are due\b|\b[Yy]our (star )?intern\b|\b[Yy]our engineers\b/))) hit('early phase: text mentions a team you do not have', `${where} ${kind}: "${m[0]}" in "${t.slice(0, 110)}"`);
      if (noInv && (m = t.match(/\b[Yy]our investors\b|\b[Tt]he board\b|\bboard meeting\b/)) && !/board meeting every quarter|Take the/.test(t)) hit('early phase: text mentions investors or a board you do not have', `${where} ${kind}: "${m[0]}" in "${t.slice(0, 110)}"`);
      if (mrr > 50000 && /\bno revenue\b/i.test(t)) hit('early phase: text says "no revenue" while the company has revenue', `${where} ${kind}: revenue ${Math.round(mrr)}/mo: "${t.slice(0, 110)}"`);
    }
  }
  // 5a. who is in the room: a co-founder you turned down is not named in your meetings (stories about her at the rival keep her)
  { const p = s.pending, e = p && (p.k === 'event' ? p.e : p.k === 'scene' ? p : null), L = (e && e.lines) || [], nm = s.cast && String(s.cast.priya || '').split(' ')[0];
    if (e && nm && s.flags && s.flags.priya && s.flags.priya !== 'cofounder' && L.some((l: any) => l && l[0] === 'priya') && !L.some((l: any) => l && l[0] === 'kabir') && !/rival/i.test(String((e.arc && e.arc.name) || ''))) {
      const txt = [e.title, e.text, ...(e.c || e.choices || []).map((c: any) => `${c.l} ${c.t || ''} ${(c.win && c.win.t) || ''} ${(c.lose && c.lose.t) || ''}`), ...L.filter((l: any) => l[0] !== 'priya').map((l: any) => l[1])].join(' | ');
      if (new RegExp('\\b' + nm + '\\b').test(txt)) hit('a scene names the co-founder you turned down as if she worked with you', `${where}: ${e.title}: "${txt.slice(Math.max(0, txt.indexOf(nm) - 40), txt.indexOf(nm) + 50)}"`); } }
  // 5c. choices: the amount in a label is the amount it costs; a card cannot take more customers than there are; costs fit the company's size
  { const p = s.pending, ev = p && p.k === 'event' ? p.e : null, card = s.phase === 'garage' && !s.out ? T(() => X.cardById(s.card), null) as any : null, src = ev || card, key = src && `ch|${tag}|${src.title}|${s.mi}`;
    if (src && !seenTxt.has(key)) { seenTxt.add(key);
      for (const c of src.c || []) { const fxs = [c.fx, c.win && c.win.fx, c.lose && c.lose.fx].filter(Boolean);
        if (tag.startsWith('in/')) { const am = [...String(c.l || '').matchAll(/₹\s?([\d,]+(?:\.\d+)?)\s?(crore|Cr|lakh|L|k|K)?(?![A-Za-z])/g)]; if (am.length === 1 && c.fx && c.fx.cash && !/a month|a year|each|per /.test(c.l)) { const v = +am[0][1].replace(/,/g, '') * (({ crore: 1e7, Cr: 1e7, lakh: 1e5, L: 1e5, k: 1e3, K: 1e3 } as any)[am[0][2]] || 1); if (Math.abs(Math.abs(c.fx.cash) - v) > v * .25) hit('the amount in a choice is not what the choice costs', `${where}: ${src.title} -> "${c.l}" moves cash by ${c.fx.cash}`); } }
        for (const f of fxs) { if (f.users < 0 && -f.users > Math.max(s.users, 1) * (hq ? 1 : .8) && !hq) hit('early phase: a choice takes more customers than the company has', `${where}: ${src.title} -> ${c.l} (${f.users} of ${Math.round(s.users)})`);
          if (hq && ev && !ev.fix && f.cash && Math.abs(f.cash) < mrr * .0004) hit('a cost or gain too small to matter at this size', `${where}: ${ev.title} -> ${c.l} (${f.cash} against ${Math.round(mrr)} a month)`);
          if (card && f.cash < 0 && -f.cash > Math.max(s.cash, 0) + 1000) cardShort++; } } } }
  prevRw = rw;
  // 5b. every decision pop-up says where it came from, never asks for more cash than there is without saying so, and never mentions investors you do not have
  const pe = s.pending && s.pending.k === 'event' ? s.pending.e : null;
  if (pe && !seenTxt.has('ev|' + tag + pe.title)) { seenTxt.add('ev|' + tag + pe.title); evN++; if (!pe.why && !/let you down|time to renew|because|You signed|Your rival|Creditors/.test(`${pe.title} ${pe.text}`)) { evNoWhy++; if (evNoWhy <= 400) hit('a decision pop-up does not say why it happened', `${where}: ${pe.title}`); }
    if (s.own >= 100 && !s.fr && /\b(your investors|the board|board member)\b/i.test(`${pe.title} ${pe.text}`)) hit('a pop-up mentions investors or a board you do not have', `${where}: ${pe.title}: ${String(pe.text).slice(0, 100)}`);
    for (const c of pe.c || []) if (c.fx && c.fx.cash < 0 && -c.fx.cash > Math.max(s.cash, 0) * 1.5 + 50000) hit('a choice costs far more cash than the company has', `${where}: ${pe.title} -> ${c.l} (${c.fx.cash}, cash ${Math.round(s.cash)})`); }
  // 6. advice can actually be followed
  for (const a of T(() => X.adviceInfo() || [], [])) if (a.act && a.act.type === 'hire' && hq) { const cost = T(() => X.hireCost ? X.hireCost(a.act.r) : 0, 0) as number; if (cost > s.cash) hit('the team suggests a hire you cannot afford', `${where}: ${a.t} (costs ${cost}, cash ${Math.round(s.cash)})`); }
  // 7. the brain's "most likely next" adds up
  const bi = T(() => X.brainInfo(), null) as any; if (bi && bi.next && Array.isArray(bi.next)) { const sum = bi.next.reduce((x: number, y: any) => x + (y.p || 0), 0); if (sum > 1.02) hit('chances of what comes next add to more than 100%', `${where}: ${Math.round(sum * 100)}%`); }
  // 8. scale: the payroll list adds up, and a customer never pays more than twice the list price (times the player's own price setting)
  if (hq) { const P = T(() => X.payrollInfo(), null) as any; if (P && Math.abs(P.rows.reduce((x: number, y: any) => x + y.amt, 0) + P.staff.amt + P.ai - P.total) > 2) hit('the payroll list does not add up to the payroll', `${where}: total ${P.total}`); }
  if (hq && steps % 12 === 0) { const p = T(() => X._test.scale(JSON.parse(JSON.stringify(s))), null) as any; // last: this looks at a copy
    if (p && p.users > 100) { scaleMax = Math.max(scaleMax, p.per / (p.list * p.price)); if (p.per > p.list * p.price * 2.02) hit('a customer pays more than twice the list price', `${where}: ₹${Math.round(p.per)} a month against a list price of ₹${Math.round(p.list * p.price)}`);
      if (s.mi > (lastScale[tag]?.mi ?? -1)) lastScale[tag] = { mi: s.mi, users: Math.round(p.users), per: Math.round(p.per), x: Math.round(p.per / (p.list * p.price) * 100) / 100, arr: p.mrr * 12, people: p.heads + p.staff }; } }
}
let scaleMax = 0, cardShort = 0; const lastScale: Record<string, any> = {};

const secs = ['qcom', 'upi', 'saas', 'edtech', 'food', 'razor', 'chips', 'skincare', 'coffee', 'shoes', 'health', 'ev'], styles = ['diligent', 'risky', 'lazy'] as const, ctry = ['in', 'in', 'us', 'in', 'uk', 'ng'];
let games = 0, steps = 0;
for (let n = 0; n < N; n++) {
  const c = ctry[n % ctry.length], st = styles[n % 3]; let sec = secs[n % secs.length], city = 'Bengaluru';
  try { X.setCountry(c); if (c !== 'in') { const L = X.SECTORS as any[]; sec = L[n % L.length].id; city = (X.CITIES || X.cityList?.() || [])[0]?.n || city; } } catch { /* keep India */ }
  const tag = `${c}/${sec}/${st}#${n}`;
  try { const r: any = play(3000 + n, st, sec, city, 2026, c, undefined, { onStep: (s: any) => { steps++; try { check(s, tag); } catch (e: any) { hit('the audit itself failed on a state', `${tag}: ${e.message}`); } } } as any); games++; if (r.errors) hit('the game refused something the bot tried', `${tag}: ${(r.log || []).join(' ; ')}`); }
  catch (e: any) { hit('a game crashed', `${tag}: ${e.message}`); }
}
X.setCountry('in');
console.log(`audit: ${games} games, ${steps} steps, ${evN} decision pop-ups, ${evN - evNoWhy} of them say why they happened`);
console.log(`early phase: ${cardShort} card choices cost more than the cash in the bank (the card now warns before you pick one)`);
console.log(`scale: the most any customer paid was ${Math.round(scaleMax * 100) / 100}x the list price. Biggest companies at their last check:`);
for (const [k, v] of Object.entries(lastScale).sort((a, b) => b[1].arr - a[1].arr).slice(0, 6)) console.log(`   ${k}: month ${v.mi}, ARR ${Math.round(v.arr / 1e7)} crore-units, ${v.users.toLocaleString('en-IN')} customers at ${v.per} a month (${v.x}x list), ${v.people.toLocaleString('en-IN')} people`);
const rows = Object.entries(found).sort((a, b) => b[1].n - a[1].n);
if (!rows.length) console.log('nothing found');
for (const [k, v] of rows) { console.log(`\n[${v.n}] ${k}`); for (const e of v.eg) console.log('   ' + e); }
