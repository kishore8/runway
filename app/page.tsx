import HomeExperience from './home-experience';

/* The title screen, with the founder set-up right below it. Play, its one option, scrolls down to the set-up. */
export default function Home() {
  return (
    <>
      <section className="rw-title" aria-labelledby="game-title">
        <div className="rw-drizzle" aria-hidden="true" />
        <div className="title-lockup">
          <h1 id="game-title" aria-label="Runway">
            <svg viewBox="0 0 425 96" aria-hidden="true" fill="currentColor">
              <g transform="translate(18 3) skewX(-10)" fillRule="evenodd">
                <path d="M0 90V0H43Q58 0 58 16V41Q58 52 47 55L61 90H38L26 58H22V90ZM22 18V41H33Q37 41 37 37V22Q37 18 33 18Z"/>
                <path d="M66 0H88V68Q88 73 93 73H98Q103 73 103 68V0H125V71Q125 90 107 90H84Q66 90 66 71Z"/>
                <path d="M134 90V0H155L176 48V0H196V90H175L154 42V90Z"/>
                <path d="M202 0H224L230 56L240 0H258L268 56L274 0H296L281 90H258L249 46L240 90H217Z"/>
                <path d="M288 90L308 0H337L357 90H334L332 75H312L310 90ZM315 57H329L322 19Z"/>
                <path d="M343 0H367L378 34L389 0H412L389 56V90H367V56Z"/>
              </g>
            </svg>
          </h1>
          <p>Every founder starts somewhere</p>
          <p className="title-what">A startup game set in India. Build a company from a rented garage to a stock market listing.</p>
          <nav aria-label="Game menu">
            <a className="title-play" href="#start">Play <span aria-hidden="true">↓</span></a>
          </nav>
        </div>
        <footer><span /><span>Bengaluru &nbsp; / &nbsp; Karnataka</span></footer>
      </section>
      <HomeExperience />
    </>
  );
}
