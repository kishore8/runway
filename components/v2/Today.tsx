import type { Ctl } from './Game';
import { money, waitText, pct } from './format';
import { Icon, Avatar } from './icons';
import { TeamBar, Advisor } from './Extras';
import { AdButton } from './Ads';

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
      <NextStep ctl={ctl} />
      <Month ctl={ctl} />
      <Wait ctl={ctl} />
      <Reads ctl={ctl} />
      <Advisor slot={ctl.slot} />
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
      <span className={'tag ' + p.kind}><Icon n={k[1]} size={14} />{p.arc ? `${p.arc[0]}, part ${p.arc[1]} of ${p.arc[2]}` : k[0]}</span>
      <h2 id="st">{p.title}</h2>
      {p.lines?.length > 0 && (
        <ol className="talk">
          {p.lines.map(([w, t]: [string, string], i: number) => {
            const who = cast[w] ?? { n: w, r: '', c: '#8079a3' }, me = w === 'you';
            return (
              <li key={i} className={me ? 'me' : ''}>
                <Avatar name={who.n} color={who.c} size={48} me={me} />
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
      <h2>{l.title}</h2>
      <p className="chose">You chose: {l.choice}</p>
      {l.text && <p className="result">{l.text}</p>}
      {l.learn && <aside className="learn"><i><Icon n="bulb" size={20} /></i><div><b>What founders learn</b><p>{l.learn}</p></div></aside>}
      <button className="primary" disabled={ctl.busy} onClick={() => ctl.act({ type: 'seen' })}>Continue</button>
    </article>
  );
}

/** The one thing to do next, in the garage. Later the books speak for themselves. */
function NextStep({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, f = v.funding;
  let msg = '', btn: { label: string; a: { type: string } } | null = null;
  if (!s.launched && v.product.quality < v.product.mvp) msg = `You are building the first version: ${v.product.quality} of ${v.product.mvp}. Each month brings it closer.`;
  else if (!s.registered) { msg = 'Register the company to hire, raise money and sign contracts.'; btn = { label: 'Register the company (₹15,000)', a: { type: 'register' } }; }
  else if (!s.launched) { msg = 'The first version is ready enough. Launch it and find out.'; btn = { label: 'Launch', a: { type: 'launch' } }; }
  else if (f.offers.length) msg = `You have ${f.offers.length} term sheet${f.offers.length > 1 ? 's' : ''}. They expire; see Money.`;
  else if (f.acq) msg = `${cap(f.acq.who)} wants to buy ${s.founder.co}. See Money.`;
  else if (s.market.marketing === 0) msg = 'No marketing budget yet, so only word of mouth brings customers. Set one under Company.';
  if (!msg) return null;
  return (
    <section className="note">
      <p>{msg}</p>
      {btn && <button className="primary" disabled={ctl.busy} onClick={() => ctl.act(btn!.a)}>{btn.label}</button>}
      {(f.offers.length > 0 || f.acq) && <button className="link" onClick={() => ctl.go('money')}>Open Money</button>}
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
        <button className="primary next" disabled={ctl.busy} onClick={() => ctl.act({ type: 'month' })}><Icon n="play" size={22} />Play the next month</button>
      ) : (
        <button className="next wait" disabled><Ring left={Math.max(0, m.inMs - (ctl.now - ctl.at))} />Next month in {waitText(m.inMs - (ctl.now - ctl.at))}</button>
      )}
      {!m.free && <p className="fine">{m.left >= 1 ? `${Math.floor(m.left)} month${m.left >= 2 ? 's' : ''} ready. ` : ''}A new month every three hours, up to {m.max} saved.</p>}
      {m.free && <p className="fine">Your first five months are free to play straight away.</p>}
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

export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
