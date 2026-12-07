import { useEffect, useRef, useState } from 'react';
import type { Ctl } from './Game';
import { money, gameDate, runwayShort } from './format';
import { Icon } from './icons';
import { isMuted, setMuted, onMute } from './sfx';

/** A number that counts to its new value, the way game currencies do. */
export function useCount(target: number, ms = 650) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current, t0 = performance.now();
    if (start === target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { from.current = target; setV(target); return; }
    let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); setV(start + (target - start) * e); if (k < 1) raf = requestAnimationFrame(step); else from.current = target; };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = target; };
  }, [target, ms]);
  return v;
}

/** The HUD: the four numbers every founder checks first. */
export function Header({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, n = v.numbers;
  const cash = useCount(s.cash), rev = useCount(n.revenue), users = useCount(s.market.users);
  const low = n.runway < 6;
  return (
    <header className="hud">
      <div className="who">
        <h1>{s.founder.co}</h1>
        <span className="hr"><Mute /><span className="date"><Icon n="clock" size={14} />{gameDate(s.start, s.mi)}</span></span>
      </div>
      <div className="pills">
        <div className="pill cash"><i><Icon n="cash" size={17} /></i><div><b className={s.cash < 0 ? 'neg' : ''}>{money(cash, true)}</b><small>Cash</small></div></div>
        <div className={'pill runway' + (low ? ' warn' : '')}><i><Icon n="runway" size={17} /></i><div><b>{runwayShort(n.runway)}</b><small>Runway</small></div></div>
        {s.launched ? <>
          <div className="pill rev"><i><Icon n="revenue" size={17} /></i><div><b>{money(rev, true)}</b><small>A month</small></div></div>
          <div className="pill users"><i><Icon n="people" size={17} /></i><div><b>{Math.round(users).toLocaleString('en-IN')}</b><small>Customers</small></div></div>
        </> : <>
          <div className="pill rev"><i><Icon n="product" size={17} /></i><div><b>{v.product.quality}/{v.product.mvp}</b><small>Product</small></div></div>
          <div className="pill users"><i><Icon n="people" size={17} /></i><div><b>{v.numbers.headcount + 1 + (s.cofounder ? 1 : 0)}</b><small>Team</small></div></div>
        </>}
      </div>
    </header>
  );
}

function Mute() {
  const [m, setM] = useState(false);
  useEffect(() => { setM(isMuted()); return onMute(setM); }, []);
  return <button className="mute" aria-pressed={m} aria-label={m ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'} onClick={() => setMuted(!m)}><Icon n={m ? 'soundoff' : 'sound'} size={18} /></button>;
}
