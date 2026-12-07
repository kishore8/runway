import { useState } from 'react';
import type { Ctl } from './Game';
import { Icon } from './icons';
import { money, pct } from './format';
import { Campus } from './Campus';

export function Company({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, n = v.numbers;
  const [budget, setBudget] = useState(String(s.market.marketing));
  const [px, setPx] = useState(s.market.priceX);
  return (
    <>
      <Campus v={v} />
      <section>
        <h2><Icon n="product" size={22} />Product</h2>
        <Meter label="How good it is" value={v.product.quality} max={100} mark={v.product.mvp} markLabel="Good enough to launch" />
        {!s.launched && v.product.quality >= v.product.mvp && s.registered && <button className="primary" disabled={ctl.busy} onClick={() => ctl.act({ type: 'launch' })}>Launch</button>}
        {s.launched && (
          <dl className="facts">
            <div><dt>Load on the team</dt><dd className={n.load > 1 ? 'dr' : ''}>{pct(Math.min(n.load, 9))}{n.load > 1 ? ', overloaded' : ''}</dd></div>
            <div><dt>Support coverage</dt><dd className={n.support < 0.8 ? 'dr' : ''}>{pct(n.support)}</dd></div>
          </dl>
        )}
      </section>
      {s.launched && (
        <section>
          <h2><Icon n="cash" size={22} />Price</h2>
          <p className="body">{money(n.price)} a month per {v.sector.unit}. The usual price is {money(v.sector.price)}.</p>
          <label className="range">
            <input type="range" min={0.5} max={2} step={0.05} value={px} onChange={(e) => setPx(Number(e.target.value))} />
            <span>{money(Math.round(v.sector.price * px))}</span>
          </label>
          <button disabled={ctl.busy || px === s.market.priceX} onClick={() => ctl.act({ type: 'price', x: px })}>Set price</button>
          <p className="fine">Higher prices bring in more per {v.sector.unit} and fewer {v.sector.units}, and more of them leave.</p>
        </section>
      )}
      {s.launched && (
        <section>
          <h2><Icon n="revenue" size={22} />Marketing</h2>
          <p className="body">Spending {money(s.market.marketing)} a month. Buzz: {Math.round(s.market.hype)} of 100.</p>
          <form className="inline" onSubmit={(e) => { e.preventDefault(); ctl.act({ type: 'marketing', amount: Math.max(0, Math.round(Number(budget) || 0)) }); }}>
            <label>Monthly budget (₹)<input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ''))} /></label>
            <button disabled={ctl.busy}>Set budget</button>
          </form>
          <p className="fine">The cheapest customers come first. Doubling the budget less than doubles the customers.</p>
        </section>
      )}
    </>
  );
}

export function Meter({ label, value, max, mark, markLabel }: { label: string; value: number; max: number; mark?: number; markLabel?: string }) {
  return (
    <div className="meter">
      <div className="mtop"><span>{label}</span><b>{Math.round(value)}</b></div>
      <div className="track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
        {mark != null && <s style={{ left: `${(mark / max) * 100}%` }} title={markLabel} />}
      </div>
      {markLabel && mark != null && value < mark && <p className="fine">{markLabel} at {mark}.</p>}
    </div>
  );
}
