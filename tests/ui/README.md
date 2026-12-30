# UI harness

The real game UI and engine in a plain page, with the server faked in the browser and three.js stubbed
out (layout, taps and styles, not the 3D city). Use it to check phone and desktop layouts without a
deployment.

    tests/ui/build.sh /tmp/ui                                   # bundle + css + page
    node --experimental-strip-types --import ./tests/setup.ts tests/ui/make-states.ts /tmp/ui   # saved games
    (cd /tmp/ui && python3 -m http.server 8765 &)
    python3 tests/ui/shot.py "http://localhost:8765/index.html?state=s_hq.json" /tmp/ui/hq.png 375 812 \
      '[{"click":"#tabbar [data-act=inbox]","shot":"inbox"}]'

Needs esbuild and Playwright with Chrome.

## A whole game, start to ending

`whole-game.py` plays one company in Chrome from the first screen to its ending (or carries a saved company on), at
a desktop or a phone size, and checks every screen it lands on. The browser's clock is stepped by hand, so ten years
of play take about twelve minutes.

    tests/ui/build.sh /tmp/ui && (cd /tmp/ui && python3 -m http.server 8765 &)
    python3 tests/ui/whole-game.py http://127.0.0.1:8765 /tmp/wg 390            # a new company on a phone
    node --experimental-strip-types --import ./tests/setup.ts tests/ui/make-e2e-states.ts /tmp/ui
    python3 tests/ui/whole-game.py http://127.0.0.1:8765 /tmp/wg 1280 7 120 careful e_hq_early.json

It reports page and console errors, broken text, sideways scrolling and text off the screen, and counts the cards the
game raised per month (the interruptions), apart from the screens the player opened. It writes `report.json`, the taps
it made (`trail.txt`) and a picture of each new screen. The server is the harness's fake one and the 3D city is a
stub: this checks the screens and the engine together, not the deployed site.

## City shots: the real 3D city

The harness above cannot see the city. `REAL3D=1` builds the same page with the real three.js, and
`city-shots.py` photographs it: the garage, an early and a grown campus in Day, Dusk and Night, two more
cities, a turned camera and two phone screens. It also puts every picture on one page.

    npm run shots                                   # everything, into /tmp/city (sheet.jpg is the one to open)
    ONLY=late-dusk,mumbai-dusk npm run shots        # just those pictures

It fails if the 3D city did not start, the page threw an error, a picture is blank, or Day is not brighter
than Dusk and Dusk than Night. It does not judge how the city looks; that is what the pictures are for.
To see it fail on purpose, run `city-shots.py` against the stubbed build above: every picture reports
"the 3D city did not start".

The page's clock is stepped by hand, so a machine with no graphics card (about a minute a picture) draws
the same frames as a fast one. Needs three.js installed (`npm ci`), esbuild, Playwright with Chrome, and
Pillow. CI runs it as the `city` check and keeps the pictures as the `city-shots` download.
