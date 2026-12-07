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
