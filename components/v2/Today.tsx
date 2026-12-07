import type { Ctl } from './Game';
import { money, waitText, pct } from './format';
import { Icon, Avatar } from './icons';
import { Scene as StoryArt, moodOf } from './art';
import { TeamBar, Advisor } from './Extras';
import { AdButton } from './Ads';
import { Campus } from './Campus';
import type { TownSpot } from './campus-model';

const ACT_NAMES: Record<string, [string, string]> = {
  neg: ['Negotiate', 'A vendor, a candidate or a customer wants a number.'],
  sprint: ['Plan the sprint', 'Pick what the team builds next, within capacity.'],
  draft: ['Shortlist candidates', 'Five applicants, two final-round slots.'],
  explore: ['Get out of the office', 'Three places in town worth a morning.'],
  call: ['Take a call', 'Someone important wants five minutes.'],
};

export function Today({ ctl }: { ctl: Ctl }) {
  const s = ctl.v.state;
  if (s.pending) return <><TeamBar ctl={ctl} /><Story ctl={ctl} /></>;
  if (s.last) return <Outcome ctl={ctl} />;
  return (
    <>
      <TeamBar ctl={ctl} />
      <Campus v={ctl.v} onTap={(t) => openSpot(ctl, t)} />
      <div className="today">
        <div className="col">
          <Coach ctl={ctl} />
          <Grow ctl={ctl} />
          <Reads ctl={ctl} />
          <Futures ctl={ctl} />
        </div>
        <div className="col">
          <Month ctl={ctl} />
          <Wait ctl={ctl} />
          <Advisor slot={ctl.slot} />
        </div>
      </div>
    </>
  );
}

const KIND: Record<string, [string, string]> = {
  money: ['Money', 'cash'], people: ['People', 'team'], rival: ['Rival', 'bolt'], security: ['Security', 'warn'], outage: ['Outage', 'warn'],
  media: ['Press', 'share'], reg: ['Rules', 'money'], support: ['Customers', 'people'], product: ['Product', 'product'], life: ['Life', 'you'],
};
function Story({ ctl }: { ctl: Ctl }) {
  const p = ctl.v.state.pending, cast = ctl.v.cast as Record<string, { n: string; r: string; c: string }>;
  const k = KIND[p.kind] ?? ['Story', 'today'];
  return (
    <article className="story" aria-labelledby="st" key={p.id + p.mi}>
      <StoryArt kind={p.kind} />
      <span className={'tag ' + p.kind}><Icon n={k[1]} size={14} />{p.arc ? `${p.arc[0]}, part ${p.arc[1]} of ${p.arc[2]}` : k[0]}</span>
      <h2 id="st">{p.title}</h2>
      {p.lines?.length > 0 && (
        <ol className="talk">
          {p.lines.map(([w, t]: [string, string], i: number) => {
            const who = cast[w] ?? { n: w, r: '', c: '#8079a3' }, me = w === 'you';
            return (
              <li key={i} className={me ? 'me' : ''}>
                <Avatar id={w} name={who.n} color={who.c} size={48} me={me} mood={moodOf(t)} />
                <div className="bubble"><b>{who.n}{!me && who.r && <small>{who.r}</small>}</b><q>{t}</q></div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="body">{p.text}</p>
      {p.why && <p className="why"><Icon n="bulb" size={16} />{p.why}</p>}
      <ul className="choices">
        {p.choices.map((c: { label: string; risky: boolean }, i: number) => (
          <li key={i}>
            <button disabled={ctl.busy} onClick={() => ctl.act({ type: 'decide', i })}>
              <span>{c.label}</span>{c.risky && <em><Icon n="bolt" size={12} />Gamble</em>}
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}

function Outcome({ ctl }: { ctl: Ctl }) {
  const l = ctl.v.state.last;
  return (
    <article className={'story outcome' + (l.ok ? '' : ' bad')} key={'o' + l.mi + l.title}>
      <span className="tag">{l.ok ? 'What happened' : 'It went wrong'}</span>
      <div className="react"><Avatar id="you" name="You" color="#ffb52e" size={56} mood={l.ok ? 'happy' : 'worried'} /></div>
      <h2>{l.title}</h2>
      <p className="chose">You chose: {l.choice}</p>
      {l.text && <p className="result">{l.text}</p>}
      {l.learn && <aside className="learn"><i><Icon n="bulb" size={20} /></i><div><b>What founders learn</b><p>{l.learn}</p></div></aside>}
      <button className="primary" disabled={ctl.busy} onClick={() => ctl.act({ type: 'seen' })}>Continue</button>
    </article>
  );
}

/** The coach: Zoya walks a new founder through the first months, then speaks up only when something needs doing. */
export function coachStep(ctl: Ctl): { id: string; text: string; btn?: { label: string; a: { type: string } }; go?: 'money' | 'company' } | null {
  const { v } = ctl, s = v.state, f = v.funding, seen = (k: string) => { try { return localStorage.getItem('runway-coach-' + k) === '1'; } catch { return false; } };
  if (s.mi === 0 && !seen('hello')) return { id: 'hello', text: `Welcome, ${s.founder.name}. Up top is your money: cash, and how many months it lasts. Each month you play, the company moves on. Tap the gold button to start building.` };
  if (!s.launched && v.product.quality < v.product.mvp) return { id: 'build', text: `You are building the first version: ${v.product.quality} of ${v.product.mvp}. Every month gets you closer. Spend as little as you can until real people use it.` };
  if (!s.registered) return { id: 'reg', text: 'It is good enough to show people. Register the company first: you need it to hire, raise money and sign contracts.', btn: { label: 'Register the company (₹15,000)', a: { type: 'register' } } };
  if (!s.launched) return { id: 'launch', text: 'Launch. You will be a little embarrassed by it. Real customers teach faster than another month of polish.', btn: { label: 'Launch', a: { type: 'launch' } } };
  if (f.offers.length) return { id: 'offers', text: `You have ${f.offers.length} term sheet${f.offers.length > 1 ? 's' : ''}. They expire. Read what each one costs you before you sign.`, go: 'money' };
  if (f.acq) return { id: 'acq', text: `${cap(f.acq.who)} wants to buy ${s.founder.co}. Look at what you would actually take home.`, go: 'money' };
  if (v.numbers.runway < 9 && !f.raising && f.next && !f.offers.length && v.numbers.arr < f.next.floor) return { id: 'cut', text: `About ${Math.floor(v.numbers.runway)} months of cash left, and revenue is too small for investors yet. Cut costs now so the money lasts until it grows.`, go: 'company' };
  if (v.numbers.runway < 9 && !f.raising && f.next && !f.offers.length) return { id: 'raise', text: `About ${Math.floor(v.numbers.runway)} months of cash left. Raising takes two to four months, so start pitching now, or cut costs until the money lasts.`, go: 'money' };
  if (s.market.marketing === 0) return { id: 'mkt', text: 'Only word of mouth brings customers right now. Set a marketing budget under Company, small at first.', go: 'company' };
  if (!v.months.ok && !v.months.free && !seen('wait')) return { id: 'wait', text: 'Months now come every three hours. While you wait, do one of these. Each brings the next month sooner and teaches the game how you work.' };
  return null;
}
function Coach({ ctl }: { ctl: Ctl }) {
  const c = coachStep(ctl);
  if (!c) return null;
  const done = () => { try { localStorage.setItem('runway-coach-' + c.id, '1'); } catch { /* private mode */ } ctl.refresh(); };
  return (
    <section className="coach" aria-live="polite">
      <Avatar id="zoya" name="Zoya Sheikh" color="#e0832b" size={52} mood={c.id === 'offers' || c.id === 'acq' || c.id === 'launch' ? 'happy' : 'calm'} />
      <div>
        <b>Zoya</b>
        <p>{c.text}</p>
        <div className="pair">
          {c.btn && <button className="primary" disabled={ctl.busy} onClick={() => ctl.act(c.btn!.a)}>{c.btn.label}</button>}
          {c.go && <button onClick={() => ctl.go(c.go!)}>Open {c.go === 'money' ? 'Money' : 'Company'}</button>}
          {(c.id === 'hello' || c.id === 'wait') && <button className="link" onClick={done}>Got it</button>}
        </div>
      </div>
    </section>
  );
}

function Month({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, m = v.months, b = s.books[s.books.length - 1];
  return (
    <section className="month">
      <h2><Icon n="money" size={22} />{s.mi === 0 ? 'Day one' : 'Last month'}</h2>
      {b ? (
        <table className="books">
          <tbody>
            <tr><th>Money in</th><td className="cr">{money(b.revenue)}</td></tr>
            <tr><th>Money out</th><td className="dr">{money(b.cogs + b.payroll + b.marketing + b.rent + b.tax + b.other)}</td></tr>
            <tr className="sum"><th>{b.net >= 0 ? 'Profit' : 'Loss'}</th><td className={b.net >= 0 ? 'cr' : 'dr'}>{money(b.net)}</td></tr>
          </tbody>
        </table>
      ) : <p className="body">{s.founder.name}, it is your first day. Savings in the bank, an idea in your head.</p>}
      {m.ok ? (
        <button className={'primary next' + (coachStep(ctl)?.id === 'hello' || coachStep(ctl)?.id === 'build' ? ' pulse' : '')} disabled={ctl.busy} onClick={() => { try { localStorage.setItem('runway-coach-hello', '1'); } catch { /* private */ } ctl.act({ type: 'month' }); }}><Icon n="play" size={22} />Play the next month</button>
      ) : (
        <button className="next wait" disabled><Ring left={Math.max(0, m.inMs - (ctl.now - ctl.at))} />Next month in {waitText(m.inMs - (ctl.now - ctl.at))}</button>
      )}
      {!m.free && <p className="fine">{m.left >= 1 ? `${Math.floor(m.left)} month${m.left >= 2 ? 's' : ''} ready. ` : ''}A new month every three hours, up to {m.max} saved.</p>}
      {m.free && s.mi < 5 && <p className="fine">Play as many months as you like. Each one, the company moves on.</p>}
    </section>
  );
}

// Tapping a building in the town opens the screen that runs it, scrolled to the right part.
const SPOT_GO: Record<TownSpot, ['company' | 'team' | 'money', string] | null> = {
  office: ['team', ''], ads: ['company', 'sec-marketing'], servers: ['company', 'sec-product'], bank: ['money', ''], rival: null,
};
export function openSpot(ctl: Ctl, t: TownSpot) {
  const g = SPOT_GO[t];
  if (!g) return;
  ctl.go(g[0]);
  if (g[1]) setTimeout(() => document.getElementById(g[1])?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 320);
}

// The four ways to grow, each with where you stand now and a jump to the screen that changes it.
function Grow({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, f = v.funding;
  if (!s.launched) return null;
  const rows: { n: string; t: string; now: string; how: string; go: 'company' | 'team' | 'money' }[] = [
    { n: 'revenue', t: 'Get customers', now: s.market.marketing > 0 ? `${money(s.market.marketing)} a month on marketing` : 'No marketing yet', how: 'Set a marketing budget', go: 'company' },
    { n: 'team', t: 'Hire people', now: `${v.numbers.headcount} on the team`, how: 'Engineers build, growth sells, support keeps customers', go: 'team' },
    { n: 'product', t: 'Improve the product', now: `Quality ${v.product.quality}`, how: 'A better product keeps customers longer', go: 'company' },
    { n: 'rocket', t: 'Raise money', now: f.raising ? `Pitching for ${f.raising.round}` : f.next ? (f.next.floor > 0 ? `${f.next.name} investors want about ${money(f.next.floor)} a year in revenue` : `${f.next.name} investors back companies this early`) : 'No rounds left', how: 'More cash, more time', go: 'money' },
  ];
  return (
    <section className="grow">
      <h2><Icon n="up" size={22} />Grow {s.founder.co}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.t}>
            <button onClick={() => ctl.go(r.go)}>
              <i><Icon n={r.n} size={20} /></i>
              <span><b>{r.t}</b><small>{r.now}</small></span>
              <em>{r.how}</em>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Wait({ ctl }: { ctl: Ctl }) {
  const a = ctl.v.activities;
  if (ctl.v.months.ok && ctl.v.months.free) return null;
  return (
    <section className="wait">
      <h2><Icon n="clock" size={22} />While you wait</h2>
      <p className="fine">Each one brings the next month sooner. New ones every three hours.</p>
      <ul className="tiles">
        {(Object.keys(ACT_NAMES) as (keyof typeof ACT_NAMES)[]).map((k) => {
          const left = a.left.includes(k as never);
          return (
            <li key={k}>
              <button className={'t-' + k} disabled={!left || ctl.busy} onClick={() => ctl.act({ type: 'play.start', k })}>
                <i><Icon n={k} size={22} /></i><b>{ACT_NAMES[k][0]}</b><span>{left ? ACT_NAMES[k][1] : 'Done. Back in a few hours.'}</span><em>{left ? `${(a.minutes as Record<string, number>)[k]} min sooner` : 'Done'}</em>
              </button>
            </li>
          );
        })}
      </ul>
      {a.last && <p className="lastplay">{a.last.text}</p>}
      <AdButton ctl={ctl} />
    </section>
  );
}

/** A countdown ring for the next month (three hours around). */
function Ring({ left }: { left: number }) {
  const total = 3 * 3600e3, r = 14, c = 2 * Math.PI * r, k = Math.max(0, Math.min(1, 1 - left / total));
  return <svg className="ring" viewBox="0 0 34 34" aria-hidden="true"><circle className="bg" cx="17" cy="17" r={r} /><circle className="fg" cx="17" cy="17" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - k)} /></svg>;
}

/** What the game sees in your company right now: the same read that decides what happens next. */
function Reads({ ctl }: { ctl: Ctl }) {
  const b = ctl.v.brain, n = ctl.v.numbers;
  if (!ctl.v.state.launched) return null;
  return (
    <section className="reads">
      <h2><Icon n="bulb" size={22} />What the game sees</h2>
      {b.pressures.length === 0 && b.strengths.length === 0 && <p className="body">Nothing pressing. Growth last month: {pct(n.growth, 1)}.</p>}
      <ul>
        {b.pressures.map((p) => <li key={p.id} className="bad"><Icon n="warn" size={18} />{cap(p.why)}</li>)}
        {b.strengths.map((p) => <li key={p.id} className="good"><Icon n="up" size={18} />{cap(p.why)}</li>)}
      </ul>
      <p className="fine">Pressures make related trouble more likely. Strengths open doors.</p>
    </section>
  );
}

/** The brain's look ahead: the company played forward many times with nothing changed. */
function Futures({ ctl }: { ctl: Ctl }) {
  const f = ctl.v.forecast, s = ctl.v.state;
  if (!f) return null;
  const ok = Math.round(f.alive * f.futures), next = ctl.v.funding.next;
  return (
    <section className="futures">
      <h2><Icon n="runway" size={22} />The next {f.months} months</h2>
      <p className="body">The game played your company forward {f.futures} times with nothing changed. {ok === f.futures ? 'Every future still has cash.' : ok === 0 ? 'In every future, the cash runs out.' : `In ${ok} of ${f.futures}, there is still cash at the end.`}</p>
      <div className="dots" role="img" aria-label={`${ok} of ${f.futures} futures still have cash`}>
        {Array.from({ length: f.futures }).map((_, i) => <i key={i} className={i < ok ? 'ok' : 'gone'} />)}
      </div>
      <dl className="facts">
        <div><dt>Likely revenue then</dt><dd>{money(f.revenue[1])}/mo</dd></div>
        <div><dt>Likely cash then</dt><dd className={f.cash[1] < 0 ? 'dr' : ''}>{money(Math.max(0, f.cash[1]))}</dd></div>
      </dl>
      {f.brokeMonth != null && <p className="fine">Where it runs out, it usually happens around {gameDateOf(s, f.brokeMonth)}.</p>}
      {next && next.arr > 0 && <p className="fine">{f.roundReady ? `At this pace, revenue reaches what ${next.name.toLowerCase()} investors look for in about ${f.roundReady} months.` : `At this pace, revenue does not reach what ${next.name.toLowerCase()} investors look for within a year.`}</p>}
    </section>
  );
}
const gameDateOf = (s: any, mi: number) => { const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], m = s.start.month + mi - 1; return `${M[((m % 12) + 12) % 12]} ${s.start.year + Math.floor(m / 12)}`; };

export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
