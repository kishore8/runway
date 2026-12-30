#!/bin/bash
# Builds the UI harness into $1 (default /tmp/ui): the real game UI and engine, three.js stubbed out (tests/ui/esb.mjs).
set -e
OUT=${1:-/tmp/ui}; mkdir -p $OUT; cd "$(dirname "$0")/../.."
node tests/ui/esb.mjs $OUT
# same files and order as app/layout.tsx, plus the artwork the scenes load
cat app/globals.css app/theme-v4.css app/ui-system.css app/monsoon.css app/phone-hud.css app/decide.css app/turf.css app/fortnight.css > $OUT/app.css
mkdir -p $OUT/runway && cp public/runway/* $OUT/runway/ 2>/dev/null || true
printf '%s' '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="bundle.js"></script></body></html>' > $OUT/index.html
