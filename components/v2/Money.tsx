import type { Ctl } from './Game';
import { Icon } from './icons';
import { money, pct, gameDate } from './format';
import { cap } from './Today';

export function Money({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state, f = v.funding, n = v.numbers;
  const rows = s.books.slice(-6).reverse();
  return (
    <>
      <section>
        <h2><Icon n="you" size={22} />Ownership</h2>
        <p className="body">You own {pct(f.stake, 1)}{f.esop ? `, the employee pool ${pct(f.esop, 0)}` : ''}{f.raised ? `, investors the rest. Raised so far: ${money(f.raised)}.` : '.'}</p>
        <p className="fine">Funding climate: {f.climate}.</p>
      </section>

      {f.acq && (
        <section className="offer">
          <h2><Icon n="rocket" size={22} />An offer to buy {s.founder.co}</h2>
          <p className="body">{cap(f.acq.who)} offers {money(f.acq.post)}. Investors get their {money(f.raised)} back first; you would take home about {money(Math.max(0, (f.acq.post - f.raised) * f.stake))}.</p>
          <div className="pair">
            <button className="primary" disabled={ctl.busy} onClick={() => ctl.act({ type: 'sell' })}>Sell the company</button>
            <button disabled={ctl.busy} onClick={() => ctl.act({ type: 'refuse' })}>Say no</button>
          </div>
        </section>
      )}

      <section>
        <h2><Icon n="rocket" size={22} />Raising money</h2>
        {f.raising ? <p className="body">You are pitching for a {f.raising.round.toLowerCase()}. {f.raising.waiting} investor{f.raising.waiting === 1 ? '' : 's'} still to reply; answers come month by month.</p>
          : f.next ? <>
            <p className="body">Next: {f.next.name}. Investors usually want {f.next.arr ? `about ${money(f.next.arr)} of yearly revenue, and growth` : 'a working product and a founder who knows the customer'}.</p>
            {f.next.floor > 0 && n.arr < f.next.floor ? <p className="fine">Investors will not take the meeting below about {money(f.next.floor)} of yearly revenue. You are at {money(n.arr)}.</p> : <button disabled={ctl.busy || !s.registered} onClick={() => ctl.act({ type: 'raise' })}>Start pitching</button>}
            <p className="fine">Raise with six or more months of cash left. Desperate founders get worse terms.</p>
          </> : <p className="body">No more private rounds. A listing is the next step.</p>}
        {f.offers.map((o) => (
          <div key={o.id} className="offer">
            <p className="body"><b>{cap(o.who)}</b> offers {money(o.amount)} at a {money(o.post)} valuation after the money. You would give up {pct(o.amount / o.post, 1)}.</p>
            <div className="pair">
              <button className="primary" disabled={ctl.busy} onClick={() => ctl.act({ type: 'accept', id: o.id })}>Sign</button>
              <button className="quiet" disabled={ctl.busy} onClick={() => ctl.act({ type: 'decline', id: o.id })}>Decline</button>
            </div>
            <p className="fine">Valid until {gameDate(s.start, o.until)}.</p>
          </div>
        ))}
      </section>

      <section>
        <h2><Icon n="revenue" size={22} />Listing on the stock exchange</h2>
        <p className="body">Needs {money(f.ipo.arr)} of yearly revenue and {f.ipo.profitMonths} profitable months in a row. You have {money(n.arr)} a year and {f.ipo.run} profitable month{f.ipo.run === 1 ? '' : 's'} in a row.</p>
        <button disabled={ctl.busy || n.arr < f.ipo.arr || f.ipo.run < f.ipo.profitMonths} onClick={() => ctl.act({ type: 'list' })}>Ask bankers to list the company</button>
      </section>

      <section>
        <h2><Icon n="money" size={22} />The books</h2>
        {rows.length === 0 ? <p className="body">Nothing yet. The books close at the end of each month.</p> : (
          <div className="scroll">
            <table className="books wide">
              <thead><tr><th>Month</th><th>In</th><th>Out</th><th>Net</th><th>Cash</th></tr></thead>
              <tbody>
                {rows.map((b: any) => (
                  <tr key={b.mi}>
                    <th>{gameDate(s.start, b.mi - 1)}</th>
                    <td className="cr">{money(b.revenue, true)}</td>
                    <td className="dr">{money(b.cogs + b.payroll + b.marketing + b.rent + b.tax + b.other, true)}</td>
                    <td className={b.net >= 0 ? 'cr' : 'dr'}>{money(b.net, true)}</td>
                    <td>{money(b.cash, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="facts">
          <div><dt>Kept from each sale</dt><dd>{pct(n.gm)}</dd></div>
          <div><dt>Payroll</dt><dd>{money(n.payroll)}</dd></div>
          <div><dt>Rent</dt><dd>{money(n.rent)}</dd></div>
          <div><dt>Marketing</dt><dd>{money(s.market.marketing)}</dd></div>
        </dl>
        <button className="quiet danger" disabled={ctl.busy} onClick={() => { if (window.confirm('Close the company for good? This ends the game.')) ctl.act({ type: 'shutdown' }); }}>Close the company</button>
      </section>
    </>
  );
}
