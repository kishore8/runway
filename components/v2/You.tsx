import type { Ctl } from './Game';
import { Icon } from './icons';
import { Feed, Board, Share } from './Social';
import { Leagues, Modes } from './Extras';
import { money } from './format';

/** How the game reads you: habits it has learned from your choices, and what they change. */
export function You({ ctl }: { ctl: Ctl }) {
  const h = ctl.v.brain.habits;
  return (
    <>
      <section>
        <h2><Icon n="bulb" size={22} />How the game reads you</h2>
        <p className="body">Every choice you make moves these. The game uses them to decide what happens to you next, and investors hear about some of them.</p>
      </section>
      {h.length === 0 ? <p className="note">Make a few decisions and your habits will show up here.</p> : (
        <ul className="habits">
          {h.map((x) => (
            <li key={x.k} className={x.tone}>
              <div className="mtop"><b>{x.name}</b><span>{x.says ? x.says.charAt(0).toUpperCase() + x.says.slice(1) : 'Somewhere in the middle'}</span></div>
              <div className="track"><i style={{ width: `${x.v}%` }} /></div>
              <p className="fine">From {x.moves} choices.</p>
            </li>
          ))}
        </ul>
      )}
      <section>
        <h2><Icon n="share" size={22} />Tell people</h2>
        <p className="body">{shareLine(ctl)}</p>
        <Share text={shareLine(ctl)} />
      </section>
      <Modes slot={ctl.slot} onSlot={ctl.setSlot} />
      <Leagues />
      <Feed />
      <Board />
    </>
  );
}

export function shareLine(ctl: Ctl) {
  const s = ctl.v.state, n = ctl.v.numbers;
  if (!s.launched) return `I am building ${s.founder.co} on Runway: ${s.mi} months in, the first version is ${ctl.v.product.quality}% done.`;
  return `${s.founder.co} on Runway: ${s.market.users.toLocaleString('en-IN')} ${ctl.v.sector.units} and ${money(n.revenue)} a month after ${s.mi} months. About one founder in ten makes it.`;
}
