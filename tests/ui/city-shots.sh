#!/bin/bash
# City shots in one command: builds the page with the real three.js, saves the games to photograph, serves the page,
# takes the pictures (tests/ui/city-shots.py) and stops the server. Pictures and sheet.jpg land in $1 (default /tmp/city).
#   tests/ui/city-shots.sh /tmp/city          ONLY=late-dusk,mumbai-dusk tests/ui/city-shots.sh    just those pictures
# Needs three.js installed (npm ci), esbuild (ESBUILD_JS, see esb.mjs), Playwright with Chrome, and Pillow.
set -e
OUT=${1:-/tmp/city}; PORT=${PORT:-8767}; cd "$(dirname "$0")/../.."
if [ ! -e node_modules/three/package.json ]; then echo "three.js is not installed here (run npm ci). Without it the page can only draw the stub, not the city."; exit 2; fi
REAL3D=1 tests/ui/build.sh "$OUT"
node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/ui/make-states.ts "$OUT"
node --experimental-strip-types --import ./tests/setup.ts --no-warnings tests/ui/make-city-states.ts "$OUT" Mumbai Hyderabad
(cd "$OUT" && exec python3 -m http.server "$PORT" >/dev/null 2>&1) &
SERVER=$!; trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
python3 tests/ui/city-shots.py "http://localhost:$PORT" "$OUT"
