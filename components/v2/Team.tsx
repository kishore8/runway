import type { Ctl } from './Game';
import { money } from './format';
import { Icon } from './icons';

const RI: Record<string, string> = { eng: 'product', growth: 'revenue', support: 'call', ops: 'company', sec: 'warn' };

export function Team({ ctl }: { ctl: Ctl }) {
  const { v } = ctl, s = v.state;
  return (
    <>
      <section>
        <h2><Icon n="team" size={22} />Team</h2>
        <p className="body">{v.numbers.headcount === 0 ? (s.cofounder ? 'Just you and Ira.' : 'Just you.') : `${v.numbers.headcount} people${s.cofounder ? ', plus you and Ira' : ', plus you'}.`} Morale {Math.round(s.team.morale)} of 100. Payroll {money(v.numbers.payroll)} a month.</p>
        {!s.registered && <p className="note">Register the company before you hire.</p>}
      </section>
      <ul className="roles">
        {v.roles.map((r) => (
          <li key={r.id}>
            <div className="rh"><i><Icon n={RI[r.id]} size={22} /></i><div>
              <b>{r.name}{r.n > 0 && <span className="count">{r.n}</span>}</b>
              <p>{r.what}</p></div></div>
            <div>
              <p className="fine">{money(r.pay)} a month; hiring costs {money(r.hireFee)} once.</p>
            </div>
            <div className="pair">
              <button disabled={ctl.busy || !s.registered} onClick={() => ctl.act({ type: 'hire', role: r.id })}>Hire</button>
              <button className="quiet" disabled={ctl.busy || r.n === 0} onClick={() => ctl.act({ type: 'fire', role: r.id })}>Let one go</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
