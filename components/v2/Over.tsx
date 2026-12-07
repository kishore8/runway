import type { Ctl } from './Game';
import { money, gameDate } from './format';
import { Share, Board } from './Social';

const HEAD: Record<string, string> = { ipo: 'Listed', acq: 'Sold', broke: 'Out of cash', shutdown: 'Closed', long: 'Fifteen years' };

export function Over({ ctl, onAgain }: { ctl: Ctl; onAgain: () => void }) {
  const s = ctl.v.state, e = s.end, won = e.kind === 'ipo' || (e.kind === 'acq' && e.payout > 0);
  return (
    <section className={'over' + (won ? ' won' : '')}>
      <p className="stamp">{gameDate(s.start, s.mi)}</p>
      <h1>{HEAD[e.kind] ?? 'The end'}</h1>
      <p className="body">{e.why}</p>
      {e.payout > 0 && <p className="big">You take home {money(e.payout)}.</p>}
      <p className="body">{won ? 'About one founder in ten gets here.' : 'Most companies end this way. Most founders who try again do better the second time.'}</p>
      <div className="pair">
        <button className="primary" onClick={onAgain}>Start another company</button>
        <Share text={won ? `I ${e.kind === 'ipo' ? 'took' : 'sold'} ${s.founder.co} ${e.kind === 'ipo' ? 'public' : ''} on Runway after ${s.mi} months and took home ${money(e.payout)}. About one founder in ten gets here.`.replace('  ', ' ') : `${s.founder.co} lasted ${s.mi} months on Runway. ${e.why} Most companies end this way.`} />
      </div>
      <Board />
    </section>
  );
}
