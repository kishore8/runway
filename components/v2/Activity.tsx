import { useState } from 'react';
import type { Ctl } from './Game';
import { money } from './format';
import { Icon } from './icons';

function Head({ k, title }: { k: string; title: string }) { return <div className={'sh t-' + k}><i><Icon n={k} size={24} /></i><h2 id="act-h">{title}</h2></div>; }

/** The open activity, as a sheet over the page. */
export function Activity({ ctl }: { ctl: Ctl }) {
  const c = ctl.v.activities.cur as any;
  const quit = () => ctl.act({ type: 'play.quit' });
  return (
    <div className="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="act-h">
      <div className="sheet">
        {c.k === 'neg' && <Neg ctl={ctl} c={c} />}
        {c.k === 'sprint' && <Sprint ctl={ctl} c={c} />}
        {c.k === 'draft' && <Draft ctl={ctl} c={c} />}
        {c.k === 'explore' && <Explore ctl={ctl} c={c} />}
        {c.k === 'call' && <Call ctl={ctl} c={c} />}
        <button className="link" onClick={quit} disabled={ctl.busy}>Leave it for now</button>
      </div>
    </div>
  );
}

function Neg({ ctl, c }: { ctl: Ctl; c: any }) {
  const buyer = c.what !== 'customer';
  const [x, setX] = useState(String(c.counter));
  const title = c.what === 'vendor' ? `Renewal with ${c.who}` : c.what === 'salary' ? `Offer for ${c.who}` : `A deal with ${c.who}`;
  return (
    <>
      <Head k="neg" title={title} />
      <p className="body">{buyer ? 'They want' : 'They are offering'} {money(c.counter)}{c.what === 'salary' ? ' a year' : ''}. {buyer ? 'You pay less if you push, but push too hard and they walk.' : 'Ask for more and they may agree, or leave.'}</p>
      {c.offers.length > 0 && <ol className="moves">{c.offers.map((o: number, i: number) => <li key={i}>You offered {money(o)}</li>)}</ol>}
      <p className="fine">Round {c.round + 1} of 4.</p>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); ctl.act({ type: 'play.move', offer: Math.round(Number(x) || 0) }); }}>
        <label>Your number (₹)<input inputMode="numeric" value={x} onChange={(e) => setX(e.target.value.replace(/[^\d]/g, ''))} /></label>
        <button className="primary" disabled={ctl.busy}>Make the offer</button>
      </form>
      <p className="fine">That is {money(Number(x) || 0)}{c.what === 'salary' ? ' a year' : ''}.</p>
    </>
  );
}

function Sprint({ ctl, c }: { ctl: Ctl; c: any }) {
  const [pick, setPick] = useState<number[]>([]);
  const used = pick.reduce((t, i) => t + c.items[i].effort, 0);
  const tog = (i: number) => setPick(pick.includes(i) ? pick.filter((x) => x !== i) : [...pick, i]);
  return (
    <>
      <Head k="sprint" title="Plan the sprint" />
      <p className="body">Your team can do {c.cap} points of work in two weeks. What matters most?</p>
      <ul className="picks">
        {c.items.map((it: any, i: number) => (
          <li key={i}>
            <label className={pick.includes(i) ? 'on' : ''}>
              <input type="checkbox" checked={pick.includes(i)} onChange={() => tog(i)} disabled={!pick.includes(i) && used + it.effort > c.cap} />
              <span>{it.n}</span><em>{it.effort} pt</em>
            </label>
          </li>
        ))}
      </ul>
      <div className="capbar" aria-hidden="true"><i style={{ width: `${(used / c.cap) * 100}%` }} /></div>
      <p className="fine">{used} of {c.cap} points used.</p>
      <button className="primary" disabled={ctl.busy || pick.length === 0} onClick={() => ctl.act({ type: 'play.move', pick })}>Lock the plan</button>
    </>
  );
}

const ROLE: Record<string, string> = { eng: 'Engineer', support: 'Support', growth: 'Growth' };
function Draft({ ctl, c }: { ctl: Ctl; c: any }) {
  const [pick, setPick] = useState<number[]>([]);
  const tog = (i: number) => setPick(pick.includes(i) ? pick.filter((x) => x !== i) : pick.length < c.pick ? [...pick, i] : pick);
  return (
    <>
      <Head k="draft" title="Shortlist two" />
      <p className="body">Five applicants. Pick the two you would put through final rounds.</p>
      <ul className="picks cands">
        {c.cands.map((x: any, i: number) => (
          <li key={i}>
            <label className={pick.includes(i) ? 'on' : ''}>
              <input type="checkbox" checked={pick.includes(i)} onChange={() => tog(i)} />
              <span><b>{x.n}</b>, {ROLE[x.role]}. Skill {x.skill}, team fit {x.fit}. Asks {money(x.ask)} a month.<br /><i>{x.note}.</i></span>
            </label>
          </li>
        ))}
      </ul>
      <button className="primary" disabled={ctl.busy || pick.length !== c.pick} onClick={() => ctl.act({ type: 'play.move', pick })}>Send to final rounds</button>
    </>
  );
}

function Explore({ ctl, c }: { ctl: Ctl; c: any }) {
  return (
    <>
      <Head k="explore" title="Where will you spend the morning?" />
      <ul className="choices">
        {c.places.map((p: any, i: number) => (
          <li key={i}><button disabled={ctl.busy} onClick={() => ctl.act({ type: 'play.move', i })}><span><b>{p.n}</b><br />{p.line}</span></button></li>
        ))}
      </ul>
    </>
  );
}

function Call({ ctl, c }: { ctl: Ctl; c: any }) {
  const q = c.qs[c.ans.length];
  const prev = c.ans.length ? c.qs[c.ans.length - 1] : null;
  return (
    <>
      <Head k="call" title={c.who} />
      {prev && prev.why && <p className="fine">{c.ans[c.ans.length - 1] === prev.best ? 'Good answer. ' : 'Not quite. '}{prev.why}</p>}
      <p className="body"><q>{q.q}</q></p>
      <ul className="choices">
        {q.a.map((a: string, i: number) => <li key={i}><button disabled={ctl.busy} onClick={() => ctl.act({ type: 'play.move', ans: i })}><span>{a}</span></button></li>)}
      </ul>
    </>
  );
}
